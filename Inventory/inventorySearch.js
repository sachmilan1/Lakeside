import { checkSession } from "../auth.js";
import { db } from "../Services/FirebaseConfig.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

await checkSession();

// ── Search by Name (uses tags array) ──
const nameSearchBtn = document.getElementById("nameSearchBtn");
const nameInput     = document.getElementById("nameInput");
const nameError     = document.getElementById("nameError");

if (nameSearchBtn) {
  nameSearchBtn.addEventListener("click", searchByName);
  nameInput.addEventListener("keydown", e => { if (e.key === "Enter") searchByName(); });
}

async function searchByName() {
  const name = nameInput.value.trim().toLowerCase();

  // WHY toLowerCase: Your tags are stored as lowercase ("case", "switch").
  // If the user types "Case" or "CASE" it won't match. Converting to lowercase
  // ensures the search always matches what's stored in Firestore.
  if (!name) { showError(nameError, "Please enter a name to search."); return; }

  nameSearchBtn.disabled = true;
  nameSearchBtn.textContent = "Searching...";

  try {

    // WHY array-contains instead of == :
    // tags is an ARRAY field ["case", "switch"], not a plain string.
    // The == operator checks if the whole field equals a value.
    // array-contains checks if a single value exists INSIDE the array.
    // So array-contains "case" will find ["case", "switch"] ✅
    // But == "case" would not, because the field is an array, not the string "case" ❌
    const q        = query(collection(db, "inventory"), where("tags", "array-contains", name));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      showError(nameError, "No items found for that name.");
      resetButton(nameSearchBtn, "Search");
      return;
    }

    const results = snapshot.docs.map(doc => doc.data());
    sessionStorage.setItem("inventoryResults", JSON.stringify(results));
    window.location.href = "inventoryResults.html";

  } catch (error) {
    console.error(error);
    showError(nameError, "Something went wrong. Please try again.");
    resetButton(nameSearchBtn, "Search");
  }
}

// ── Search by Part Number ──
const partNumberSearchBtn = document.getElementById("partNumberSearchBtn");
const partNumberInput     = document.getElementById("partNumberInput");
const partNumberError     = document.getElementById("partNumberError");

if (partNumberSearchBtn) {
  partNumberSearchBtn.addEventListener("click", searchByPartNumber);
  partNumberInput.addEventListener("keydown", e => { if (e.key === "Enter") searchByPartNumber(); });
}

async function searchByPartNumber() {
  const partNumber = partNumberInput.value.trim().toUpperCase();

  // WHY toUpperCase: Looking at your data, part numbers like "123aa", "W123"
  // appear to be mixed case. Storing and searching in uppercase keeps it consistent.
  // Make sure your Firestore data is also uppercase for this to match correctly.
  if (!partNumber) { showError(partNumberError, "Please enter a part number to search."); return; }

  partNumberSearchBtn.disabled = true;
  partNumberSearchBtn.textContent = "Searching...";

  try {

    const q        = query(collection(db, "inventory"), where("partNumber", "==", partNumber));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      showError(partNumberError, "No items found for that part number.");
      resetButton(partNumberSearchBtn, "Search");
      return;
    }

    const results = snapshot.docs.map(doc => doc.data());
    sessionStorage.setItem("inventoryResults", JSON.stringify(results));
    window.location.href = "inventoryResults.html";

  } catch (error) {
    console.error(error);
    showError(partNumberError, "Something went wrong. Please try again.");
    resetButton(partNumberSearchBtn, "Search");
  }
}

// ── Helpers ──
function showError(element, message) {
  element.textContent = message;
  element.classList.remove("hidden");
}

function resetButton(btn, label) {
  btn.disabled = false;
  btn.textContent = label;
}