import { checkSession } from "../auth.js";
import { db, storage } from "../Services/FirebaseConfig.js";
import { doc, deleteDoc } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";
import { ref, deleteObject } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-storage.js";

await checkSession();

// ── Read from sessionStorage ──
// We do NOT clean up here yet — if the user clicks Edit we pass the same
// data forward to the edit page. We clean up after that decision is made.
const docId       = sessionStorage.getItem("viewMachineId");
const machineData = JSON.parse(sessionStorage.getItem("viewMachineData"));

if (!docId || !machineData) {
  window.location.href = "machinesSearch.html";
}

// ── Populate machine info ──
document.getElementById("detailDescription").textContent = machineData.description  || "N/A";
document.getElementById("detailVin").textContent         = machineData.vin          || "N/A";
document.getElementById("detailPlateNumber").textContent = machineData.plateNumber  || "N/A";
document.getElementById("detailLocation").textContent    = machineData.location     || "N/A";

// ── Display all photos ──
const photosContainer = document.getElementById("photosContainer");

if (machineData.photoURLs && machineData.photoURLs.length > 0) {

  machineData.photoURLs.forEach(function (url) {
    const img   = document.createElement("img");
    img.src     = url;
    img.width   = 200;
    img.alt     = "Machine photo";
    img.style.margin = "5px";
    photosContainer.appendChild(img);
  });

} else {
  photosContainer.innerHTML = "<p>No photos available.</p>";
}

// ── Edit button ──
// Rename the sessionStorage keys to the edit page's expected keys
// then navigate. No new Firestore read needed — we already have the data.
document.getElementById("editBtn").addEventListener("click", function () {
  sessionStorage.setItem("editMachineId",   docId);
  sessionStorage.setItem("editMachineData", JSON.stringify(machineData));

  // Clean up the view keys now that we've transferred the data to edit keys
  sessionStorage.removeItem("viewMachineId");
  sessionStorage.removeItem("viewMachineData");

  window.location.href = "machinesEdit.html";
});

// ── Delete button ──
document.getElementById("deleteBtn").addEventListener("click", async function () {

  const confirmed = window.confirm(`Are you sure you want to delete ${machineData.description}? This cannot be undone.`);
  if (!confirmed) return;

  const deleteBtn = document.getElementById("deleteBtn");
  deleteBtn.disabled = true;
  deleteBtn.textContent = "Deleting...";

  try {

    // Delete all photos from Storage first, then the Firestore document
    // WHY Storage first: If Firestore deletion succeeds but Storage fails,
    // photos become orphaned files with no document pointing to them —
    // impossible to find or clean up, costing money forever.
    const deletePhotoPromises = (machineData.photoURLs || []).map(async function (url) {
      try {
        await deleteObject(ref(storage, url));
      } catch (err) {
        console.warn("Could not delete photo:", err);
      }
    });

    await Promise.all(deletePhotoPromises);
    await deleteDoc(doc(db, "machines", docId));

    // Clean up sessionStorage after successful delete
    sessionStorage.removeItem("viewMachineId");
    sessionStorage.removeItem("viewMachineData");

    window.location.href = "machinesAll.html";

  } catch (error) {
    console.error(error);
    document.getElementById("errorMsg").textContent = "Something went wrong. Could not delete machine.";
    document.getElementById("errorMsg").style.display = "block";
    deleteBtn.disabled = false;
    deleteBtn.textContent = "Delete";
  }
});