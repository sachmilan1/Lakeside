import { checkSession } from "../auth.js";
import { db } from "../Services/FirebaseConfig.js";
import { collectionGroup, query, where, orderBy, getDocs } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

await checkSession();

const resultsContainer = document.getElementById("resultsContainer");

// ── Search by User Name ──
const userNameInput = document.getElementById("userNameInput");
const userNameBtn   = document.getElementById("userNameBtn");
const userNameError = document.getElementById("userNameError");

userNameBtn.addEventListener("click", () => searchBy("userName", userNameInput, userNameError, userNameBtn));
userNameInput.addEventListener("keydown", e => { if (e.key === "Enter") searchBy("userName", userNameInput, userNameError, userNameBtn); });

// ── Search by PO Number ──
const poNumberInput = document.getElementById("poNumberInput");
const poNumberBtn   = document.getElementById("poNumberBtn");
const poNumberError = document.getElementById("poNumberError");

poNumberBtn.addEventListener("click", () => searchBy("poNumber", poNumberInput, poNumberError, poNumberBtn));
poNumberInput.addEventListener("keydown", e => { if (e.key === "Enter") searchBy("poNumber", poNumberInput, poNumberError, poNumberBtn); });

// ── One function handles both searches ──
async function searchBy(field, inputEl, errorEl, btn) {

  const value = inputEl.value.trim().toUpperCase();

  if (!value) { showFieldError(errorEl, "Please enter a value."); return; }

  clearFieldError(errorEl);
  resultsContainer.style.display = "none";
  resultsContainer.innerHTML     = "";
  btn.disabled                   = true;
  btn.textContent                = "Searching...";

  try {

    // ── collectionGroup query ──
    // WHY collectionGroup instead of collection:
    // Our batches are stored under receipts/{weekId}/batches/
    // We don't know which week the receipt belongs to when searching by name or PO.
    // collectionGroup("batches") searches across ALL batches subcollections
    // under every week document simultaneously — one query finds all matching
    // batches regardless of which week they're in.
    // This is the correct tool when you need to search across subcollections.
    // NOTE: collectionGroup requires a Firestore index — first time you run
    // this, check the browser console for the index creation link.
    const q = query(
      collectionGroup(db, "batches"),
      where(field, "==", value),
      orderBy("uploadedAt", "desc")
    );
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      showFieldError(errorEl, `No receipts found for that ${field === "userName" ? "user name" : "PO number"}.`);
      resetBtn(btn);
      return;
    }

    const batchesHTML = snapshot.docs.map(function (docSnap) {
      const batch      = docSnap.data();
      const photoURLs  = batch.photoURLs || [];

      const photosHTML = photoURLs.map(function (url, index) {
        return `
          <div style="margin:8px; text-align:center;">
            <a href="${url}" target="_blank">
              <img src="${url}" width="180" alt="Receipt"
                   style="border-radius:6px; border:1px solid #ccc;" />
            </a>
            <p style="font-size:12px; margin:4px 0;">Photo ${index + 1} — click to enlarge</p>
          </div>
        `;
      }).join("");

      return `
        <div style="border:1px solid #ccc; border-radius:8px; padding:12px; margin-bottom:12px;">
          <p><strong>PO Number:</strong>  ${batch.poNumber}</p>
          <p><strong>User Name:</strong>  ${batch.userName}</p>
          <p><strong>Week Start:</strong> ${batch.weekStart}</p>
          <p><strong>Photos (${photoURLs.length}):</strong></p>
          <div style="display:flex; flex-wrap:wrap;">${photosHTML}</div>
        </div>
      `;
    }).join("");

    resultsContainer.innerHTML     = `<p><strong>${snapshot.docs.length} receipt batch(es) found:</strong></p>${batchesHTML}`;
    resultsContainer.style.display = "block";
    resultsContainer.scrollIntoView({ behavior: "smooth" });
    resetBtn(btn);

  } catch (error) {
    console.error(error);
    showFieldError(errorEl, "Something went wrong. Please try again.");
    resetBtn(btn);
  }
}

function showFieldError(el, msg) { el.textContent = msg; el.style.display = "block"; }
function clearFieldError(el)     { el.style.display = "none"; }
function resetBtn(btn)           { btn.disabled = false; btn.textContent = "Search"; }