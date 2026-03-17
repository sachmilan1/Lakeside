import { checkSession } from "../auth.js";
import { db } from "../Services/FirebaseConfig.js";
import { collection, addDoc, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

await checkSession();

const addUserBtn  = document.getElementById("addUserBtn");
const successMsg  = document.getElementById("successMsg");
const errorMsg    = document.getElementById("errorMsg");

addUserBtn.addEventListener("click", addUser);

async function addUser() {

  // WHY toUpperCase on name here:
  // We convert at the point of reading the input, before saving to Firestore.
  // This guarantees every name in the database is uppercase regardless of
  // how the user typed it. "john", "John", "JOHN" all become "JOHN".
  const name        = document.getElementById("nameInput").value.trim().toUpperCase();
  const userId      = document.getElementById("userIdInput").value.trim();
  const phoneNumber = document.getElementById("phoneNumberInput").value.trim();
  const occupation  = document.getElementById("occupationInput").value.trim().toUpperCase();
  const webAccess   = document.getElementById("webAccessSelect").value;
  const canEdit     = document.getElementById("canEditSelect").value;
  const canSee      = document.getElementById("canSeeSelect").value;

  if (!name || !userId || !phoneNumber || !occupation || !webAccess || !canEdit || !canSee) {
    showError("Please fill in all fields.");
    return;
  }

  addUserBtn.disabled = true;
  addUserBtn.textContent = "Adding...";

  try {

    const existing = await getDocs(query(collection(db, "users"), where("UserId", "==", userId)));

    if (!existing.empty) {
      showError("A user with that PIN already exists. Please use a different PIN.");
      resetButton();
      return;
    }

    await addDoc(collection(db, "users"), {
      name:        name,
      UserId:      userId,
      phoneNumber: phoneNumber,
      occupation:  occupation,
      webAccess:   webAccess,
      canEdit:     canEdit,
      canSee:      canSee
    });

    document.getElementById("nameInput").value        = "";
    document.getElementById("userIdInput").value      = "";
    document.getElementById("phoneNumberInput").value = "";
    document.getElementById("occupationInput").value  = "";
    document.getElementById("webAccessSelect").value  = "";
    document.getElementById("canEditSelect").value    = "";
    document.getElementById("canSeeSelect").value     = "";

    successMsg.style.display = "block";
    errorMsg.style.display   = "none";
    resetButton();

  } catch (error) {
    console.error(error);
    showError("Something went wrong. Please try again.");
    resetButton();
  }
}

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.style.display = "block";
  successMsg.style.display = "none";
}

function resetButton() {
  addUserBtn.disabled = false;
  addUserBtn.textContent = "Add User";
}