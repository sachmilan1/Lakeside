import { checkSession } from "../auth.js";
import { db } from "../Services/FirebaseConfig.js";
import { doc, updateDoc, deleteDoc, query, collection, where, getDocs } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

await checkSession();

const docId    = sessionStorage.getItem("editUserId");
const userData = JSON.parse(sessionStorage.getItem("editUserData"));

sessionStorage.removeItem("editUserId");
sessionStorage.removeItem("editUserData");

if (!docId || !userData) {
  window.location.href = "usersMain.html";
}

document.getElementById("nameInput").value        = userData.name        || "";
document.getElementById("userIdInput").value      = userData.UserId      || "";
document.getElementById("phoneNumberInput").value = userData.phoneNumber || "";
document.getElementById("occupationInput").value  = userData.occupation  || "";
document.getElementById("webAccessSelect").value  = userData.webAccess   || "";
document.getElementById("canEditSelect").value    = userData.canEdit     || "";
document.getElementById("canSeeSelect").value     = userData.canSee      || "";

const saveBtn    = document.getElementById("saveBtn");
const deleteBtn  = document.getElementById("deleteBtn");
const successMsg = document.getElementById("successMsg");
const errorMsg   = document.getElementById("errorMsg");

saveBtn.addEventListener("click", async function () {

  // Convert name and occupation to uppercase on save as well
  // WHY here too: The manager might edit an existing user whose name
  // was added before we had this rule. This ensures it gets corrected
  // in Firestore the next time the record is saved.
  const newName        = document.getElementById("nameInput").value.trim().toUpperCase();
  const newUserId      = document.getElementById("userIdInput").value.trim();
  const newPhoneNumber = document.getElementById("phoneNumberInput").value.trim();
  const newOccupation  = document.getElementById("occupationInput").value.trim().toUpperCase();
  const newWebAccess   = document.getElementById("webAccessSelect").value;
  const newCanEdit     = document.getElementById("canEditSelect").value;
  const newCanSee      = document.getElementById("canSeeSelect").value;

  if (!newName || !newUserId || !newPhoneNumber || !newOccupation || !newWebAccess || !newCanEdit || !newCanSee) {
    showError("Please fill in all fields.");
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = "Saving...";

  try {

    if (newUserId !== userData.UserId) {
      const existing = await getDocs(query(collection(db, "users"), where("UserId", "==", newUserId)));
      if (!existing.empty) {
        showError("That PIN is already in use by another user.");
        resetSaveBtn();
        return;
      }
    }

    await updateDoc(doc(db, "users", docId), {
      name:        newName,
      UserId:      newUserId,
      phoneNumber: newPhoneNumber,
      occupation:  newOccupation,
      webAccess:   newWebAccess,
      canEdit:     newCanEdit,
      canSee:      newCanSee
    });

    successMsg.style.display = "block";
    errorMsg.style.display   = "none";
    resetSaveBtn();

  } catch (error) {
    console.error(error);
    showError("Something went wrong. Please try again.");
    resetSaveBtn();
  }
});

deleteBtn.addEventListener("click", async function () {

  const confirmed = window.confirm(`Are you sure you want to delete ${userData.name}? This cannot be undone.`);
  if (!confirmed) return;

  deleteBtn.disabled = true;
  deleteBtn.textContent = "Deleting...";

  try {
    await deleteDoc(doc(db, "users", docId));
    window.location.href = "usersAll.html";
  } catch (error) {
    console.error(error);
    showError("Something went wrong. Could not delete user.");
    deleteBtn.disabled = false;
    deleteBtn.textContent = "Delete User";
  }
});

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.style.display = "block";
  successMsg.style.display = "none";
}

function resetSaveBtn() {
  saveBtn.disabled = false;
  saveBtn.textContent = "Save Changes";
}