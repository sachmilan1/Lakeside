import { checkSession } from "../auth.js";
import { db, storage } from "../Services/FirebaseConfig.js";
import { collection, getDocs, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";
import { ref, deleteObject } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-storage.js";

await checkSession();

const cutoffPicker     = document.getElementById("cutoffPicker");
const previewBtn       = document.getElementById("previewBtn");
const deleteBtn        = document.getElementById("deleteBtn");
const previewContainer = document.getElementById("previewContainer");
const successMsg       = document.getElementById("successMsg");
const errorMsg         = document.getElementById("errorMsg");

// Populated during preview, used during confirm
// Each item: { weekId, batchId, poNumber, userName, photoPaths, photoCount }
let weeksToDelete = [];

previewBtn.addEventListener("click", previewDelete);
deleteBtn.addEventListener("click",  confirmDelete);

async function previewDelete() {

  if (!cutoffPicker.value) { showError("Please select a cutoff date."); return; }

  // T00:00:00 forces local timezone
  const cutoffDate = new Date(cutoffPicker.value + "T00:00:00");

  previewContainer.innerHTML = "";
  errorMsg.style.display     = "none";
  successMsg.style.display   = "none";
  deleteBtn.style.display    = "none";
  weeksToDelete              = [];

  previewBtn.disabled    = true;
  previewBtn.textContent = "Loading...";

  try {

    // ── Fetch all week documents from receipts collection ──
    // Same approach as timeCardsDelete — each doc ID is a Monday date string.
    // We fetch all week documents (max ~52 per year, very cheap)
    // and filter in JS by comparing the date string to the cutoff.
    const weeksRef  = collection(db, "receipts");
    const snapshot  = await getDocs(weeksRef);

    if (snapshot.empty) {
        console.log(`snapshot size${snapshot.size}`)
      previewContainer.innerHTML = "<p>No receipt records found.</p>";
      resetPreviewBtn();
      return;
    }

    // Filter weeks that are before the cutoff date.
    // WHY the date format check: the receipts collection may contain leftover
    // documents from the old flat structure with random auto-generated IDs
    // like "0ZIaz1SNjvH1GHmkrvI2". These are not week documents.
    // We check that the document ID matches YYYY-MM-DD format before
    // trying to parse it as a date — otherwise new Date() returns
    // "Invalid Date" and the comparison silently fails or behaves unpredictably.
    const dateFormatRegex = /^\d{4}-\d{2}-\d{2}$/;
    const weeksBefore = snapshot.docs.filter(function (weekDoc) {
      if (!dateFormatRegex.test(weekDoc.id)) return false;   // skip junk documents
      const weekDate = new Date(weekDoc.id + "T00:00:00");
      console.log(weekDate);
      return weekDate < cutoffDate;
    });

    if (weeksBefore.length === 0) {
      previewContainer.innerHTML = "<p>No receipts found before that date.</p>";
      resetPreviewBtn();
      return;
    }

    // ── For each old week, fetch all its batches ──
    // We need the batch data to show a meaningful preview AND to get
    // photoPaths for deleting files from Firebase Storage later.
    let totalPhotos  = 0;
    let totalBatches = 0;
    const weekLines  = [];

    for (const weekDoc of weeksBefore) {
      const weekId       = weekDoc.id;
      const batchesRef   = collection(db, "receipts", weekId, "batches");
      const batchSnap    = await getDocs(batchesRef);

      const batchData = batchSnap.docs.map(function (batchDoc) {
        const data = batchDoc.data();
        return {
          weekId,
          batchId:    batchDoc.id,
          poNumber:   data.poNumber   || "N/A",
          userName:   data.userName   || "N/A",
          photoPaths: data.photoPaths || [],
          photoCount: data.photoCount || (data.photoURLs || []).length
        };
      });

      weeksToDelete.push(...batchData);

      const weekPhotoCount  = batchData.reduce((sum, b) => sum + b.photoCount, 0);
      totalPhotos          += weekPhotoCount;
      totalBatches         += batchData.length;

      weekLines.push(`<li>Week of ${weekId} — ${batchData.length} batch(es), ${weekPhotoCount} photo(s)</li>`);
    }

    previewContainer.innerHTML = `
      <p><strong>${weeksBefore.length} week(s) — ${totalBatches} batch(es) — ${totalPhotos} photo(s) will be permanently deleted:</strong></p>
      <ul>${weekLines.join("")}</ul>
      <p style="color:#dc2626;">
        <strong>⚠️ This is permanent and cannot be undone. All photos will also be removed from Firebase Storage.</strong>
      </p>
    `;

    deleteBtn.style.display = "block";
    resetPreviewBtn();

  } catch (error) {
    console.error(error);
    showError("Something went wrong loading receipts.");
    resetPreviewBtn();
  }
}

async function confirmDelete() {

  const totalPhotos  = weeksToDelete.reduce((sum, b) => sum + b.photoCount, 0);
  const uniqueWeeks  = [...new Set(weeksToDelete.map(b => b.weekId))];

  const confirmed = window.confirm(
    `You are about to permanently delete:\n\n` +
    `• ${uniqueWeeks.length} week(s) of receipts\n` +
    `• ${weeksToDelete.length} batch(es)\n` +
    `• ${totalPhotos} photo(s) from Firebase Storage\n\n` +
    `This CANNOT be undone.\n\nAre you absolutely sure?`
  );
  if (!confirmed) return;

  deleteBtn.disabled    = true;
  deleteBtn.textContent = "Deleting...";

  try {

    // ── For each batch: delete Storage photos first, then Firestore docs ──
    // WHY Storage first: same reason as always — if Firestore deletion
    // succeeds but Storage deletion fails, photos become orphaned files
    // that cost money forever with no way to clean them up.
    const deletePromises = weeksToDelete.map(async function (batch) {
      try {
        // Delete each photo from Storage
        const photoDeletePromises = (batch.photoPaths || []).map(async function (path) {
          try {
            await deleteObject(ref(storage, path));
          } catch (err) {
            console.warn("Could not delete photo from storage:", path, err);
          }
        });
        await Promise.all(photoDeletePromises);

        // Delete the batch Firestore document
        await deleteDoc(doc(db, "receipts", batch.weekId, "batches", batch.batchId));

      } catch (err) {
        console.warn("Could not fully delete batch:", batch.batchId, err);
      }
    });

    await Promise.all(deletePromises);

    // ── Delete the now-empty week documents ──
    // After all batches inside a week are deleted, delete the week document itself.
    // WHY: Same reason as timeCards — Firestore does not cascade delete.
    // Empty week documents sitting around waste nothing but are cleaner to remove.
    const uniqueWeeks = [...new Set(weeksToDelete.map(b => b.weekId))];
    await Promise.all(
      uniqueWeeks.map(weekId => deleteDoc(doc(db, "receipts", weekId)))
    );

    previewContainer.innerHTML = "";
    deleteBtn.style.display    = "none";
    weeksToDelete              = [];
    successMsg.textContent     = "Old receipts deleted successfully.";
    successMsg.style.display   = "block";

  } catch (error) {
    console.error(error);
    showError("Something went wrong during deletion.");
    deleteBtn.disabled    = false;
    deleteBtn.textContent = "Confirm Delete";
  }
}

function showError(msg)    { errorMsg.textContent = msg; errorMsg.style.display = "block"; }
function resetPreviewBtn() { previewBtn.disabled = false; previewBtn.textContent = "Preview What Will Be Deleted"; }