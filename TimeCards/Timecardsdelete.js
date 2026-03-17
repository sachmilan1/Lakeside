import { checkSession } from "../auth.js";
import { db } from "../Services/FirebaseConfig.js";
import { collection, getDocs, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

await checkSession();

const cutoffPicker    = document.getElementById("cutoffPicker");
const previewBtn      = document.getElementById("previewBtn");
const deleteBtn       = document.getElementById("deleteBtn");
const previewContainer = document.getElementById("previewContainer");
const successMsg      = document.getElementById("successMsg");
const errorMsg        = document.getElementById("errorMsg");

// Weeks that will be deleted — populated during preview, used during confirm
let weeksToDelete = [];

previewBtn.addEventListener("click", previewDelete);
deleteBtn.addEventListener("click", confirmDelete);

async function previewDelete() {

  if (!cutoffPicker.value) { showError("Please select a cutoff date."); return; }

  const cutoffDate = new Date(cutoffPicker.value);

  previewContainer.innerHTML = "";
  errorMsg.style.display     = "none";
  successMsg.style.display   = "none";
  deleteBtn.style.display    = "none";
  weeksToDelete              = [];

  previewBtn.disabled    = true;
  previewBtn.textContent = "Loading...";

  try {

    // ── Fetch all week documents from the timeCards collection ──
    // Each document in timeCards is a week (e.g. "2025-08-04")
    // We fetch them all and filter by date on the client side.
    // WHY client-side filter: Firestore can't compare document IDs as dates.
    // The document IDs ARE the dates (e.g. "2025-08-04") but Firestore
    // doesn't know that — they're just strings to it. So we fetch all
    // week documents (there won't be many — max ~52 per year) and
    // filter in JS. This is safe and cheap.
    const weeksRef  = collection(db, "timeCards");
    const snapshot  = await getDocs(weeksRef);
    console.log(snapshot);

    console.log("here");
    snapshot.docs.forEach(function (weekDoc) {
      const weekDate = new Date(weekDoc.id);

      console.log(`week date->${weekDate}`);
      console.log(`cut off date->${cutoffDate}`);

      // If the week started before the cutoff date, mark it for deletion
      if (weekDate < cutoffDate) {
        weeksToDelete.push(weekDoc.id);
      }
    });

    if (weeksToDelete.length === 0) {
      console.log("In week to delete if statement");
      previewContainer.innerHTML = "<p>No records found before that date.</p>";
      resetPreviewBtn();
      return;
    }

    // Show the manager exactly what will be deleted before they commit
    previewContainer.innerHTML = `
      <p><strong>${weeksToDelete.length} week(s) will be deleted:</strong></p>
      <ul>
        ${weeksToDelete.map(w => `<li>Week of ${w}</li>`).join("")}
      </ul>
    `;

    // Only show the confirm button after the manager has seen the preview
    deleteBtn.style.display = "block";
    resetPreviewBtn();

  } catch (error) {
    console.error(error);
    showError("Something went wrong loading records.");
    resetPreviewBtn();
  }
}

async function confirmDelete() {

  const confirmed = window.confirm(
    `You are about to permanently delete ${weeksToDelete.length} week(s) of time cards. This cannot be undone. Are you sure?`
  );
  if (!confirmed) return;

  deleteBtn.disabled    = true;
  deleteBtn.textContent = "Deleting...";

  try {

    // ── Delete each week and all its cards ──
    // For each week we first fetch all the cards inside it,
    // delete each card document, then delete the week document itself.
    // WHY delete cards first: Firestore does NOT automatically delete
    // subcollections when you delete a parent document. If you only
    // delete the week document, all the cards inside it become orphans
    // — invisible, unreachable, but still costing storage and reads.
    for (const weekId of weeksToDelete) {

      const cardsRef      = collection(db, "timeCards", weekId, "cards");
      const cardsSnapshot = await getDocs(cardsRef);

      // Delete all card documents inside this week
      const cardDeletePromises = cardsSnapshot.docs.map(function (cardDoc) {
        return deleteDoc(doc(db, "timeCards", weekId, "cards", cardDoc.id));
      });
      await Promise.all(cardDeletePromises);

      // Now delete the week document itself
      await deleteDoc(doc(db, "timeCards", weekId));
    }

    previewContainer.innerHTML  = "";
    deleteBtn.style.display     = "none";
    weeksToDelete               = [];
    successMsg.textContent      = "Old time cards deleted successfully.";
    successMsg.style.display    = "block";

  } catch (error) {
    console.error(error);
    showError("Something went wrong during deletion.");
    deleteBtn.disabled    = false;
    deleteBtn.textContent = "Confirm Delete";
  }
}

function showError(message) {
  errorMsg.textContent   = message;
  errorMsg.style.display = "block";
}

function resetPreviewBtn() {
  previewBtn.disabled    = false;
  previewBtn.textContent = "Delete";
}