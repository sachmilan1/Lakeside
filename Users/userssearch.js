import { checkSession } from "../auth.js";
import { db } from "../Services/FirebaseConfig.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

await checkSession();

// ── Search by Name ──
const nameSearchBtn = document.getElementById("nameSearchBtn");
const nameInput     = document.getElementById("nameInput");
const nameError     = document.getElementById("nameError");

if (nameSearchBtn) {
  nameSearchBtn.addEventListener("click", searchByName);
  nameInput.addEventListener("keydown", e => { if (e.key === "Enter") searchByName(); });
}

async function searchByName() {

  // Convert to uppercase before querying — matches how names are stored
  const name = nameInput.value.trim().toUpperCase();

  if (!name) { showError(nameError, "Please enter a name."); return; }

  nameSearchBtn.disabled = true;
  nameSearchBtn.textContent = "Searching...";

  try {
    const q        = query(collection(db, "users"), where("name", "==", name));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      showError(nameError, "No user found with that name.");
      resetButton(nameSearchBtn, "Search");
      return;
    }

    sessionStorage.setItem("editUserId",   snapshot.docs[0].id);
    sessionStorage.setItem("editUserData", JSON.stringify(snapshot.docs[0].data()));
    window.location.href = "usersEdit.html";

  } catch (error) {
    console.error(error);
    showError(nameError, "Something went wrong. Please try again.");
    resetButton(nameSearchBtn, "Search");
  }
}

// ── Search by PIN ──
const pinSearchBtn = document.getElementById("pinSearchBtn");
const pinInput     = document.getElementById("pinInput");
const pinError     = document.getElementById("pinError");

if (pinSearchBtn) {
  pinSearchBtn.addEventListener("click", searchByPin);
  pinInput.addEventListener("keydown", e => { if (e.key === "Enter") searchByPin(); });
}

async function searchByPin() {
  const pin = pinInput.value.trim();

  if (!pin) { showError(pinError, "Please enter a PIN."); return; }

  pinSearchBtn.disabled = true;
  pinSearchBtn.textContent = "Searching...";

  try {
    const q        = query(collection(db, "users"), where("UserId", "==", pin));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      showError(pinError, "No user found with that PIN.");
      resetButton(pinSearchBtn, "Search");
      return;
    }

    sessionStorage.setItem("editUserId",   snapshot.docs[0].id);
    sessionStorage.setItem("editUserData", JSON.stringify(snapshot.docs[0].data()));
    window.location.href = "usersEdit.html";

  } catch (error) {
    console.error(error);
    showError(pinError, "Something went wrong. Please try again.");
    resetButton(pinSearchBtn, "Search");
  }
}

function showError(element, message) {
  element.textContent = message;
  element.style.display = "block";
}

function resetButton(btn, label) {
  btn.disabled = false;
  btn.textContent = label;
}