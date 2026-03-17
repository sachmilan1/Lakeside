import { checkSession } from "../auth.js";
import { db, storage } from "../Services/FirebaseConfig.js";
import { doc, updateDoc, deleteDoc, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-storage.js";

await checkSession();

// ── Read from sessionStorage and clean up immediately ──
const docId      = sessionStorage.getItem("editMachineId");
const machineData = JSON.parse(sessionStorage.getItem("editMachineData"));

sessionStorage.removeItem("editMachineId");
sessionStorage.removeItem("editMachineData");

if (!docId || !machineData) {
  window.location.href = "machines.html";
}

// ── Pre-fill fields with existing data ──
document.getElementById("vinInput").value         = machineData.vin         || "";
document.getElementById("descriptionInput").value = machineData.description || "";
document.getElementById("plateNumberInput").value = machineData.plateNumber || "";
document.getElementById("locationInput").value    = machineData.location    || "";

// ── Track current photo URLs in memory ──
// WHY a separate array: We need to track which photos the user wants to keep.
// When they click delete on a photo we remove it from this array.
// On save we write this array back to Firestore.
let currentPhotoURLs = machineData.photoURLs ? [...machineData.photoURLs] : [];

// ── Display existing photos with a delete button each ──
const existingPhotosContainer = document.getElementById("existingPhotos");

function renderExistingPhotos() {

  existingPhotosContainer.innerHTML = "";

  if (currentPhotoURLs.length === 0) {
    existingPhotosContainer.innerHTML = "<p>No photos.</p>";
    return;
  }

  currentPhotoURLs.forEach(function (url, index) {
    const wrapper = document.createElement("div");

    const img = document.createElement("img");
    img.src   = url;
    img.width = 150;

    const deletePhotoBtn = document.createElement("button");
    deletePhotoBtn.type        = "button";
    deletePhotoBtn.textContent = "Delete Photo";

    // When delete photo is clicked, remove this URL from our tracking array
    // and re-render the photos section to reflect the change.
    // WHY we don't delete from Storage immediately:
    // The user might change their mind. We only delete from Storage
    // when they click Save Changes — not before.
    deletePhotoBtn.addEventListener("click", function () {
      currentPhotoURLs.splice(index, 1);
      renderExistingPhotos();
    });

    wrapper.appendChild(img);
    wrapper.appendChild(deletePhotoBtn);
    existingPhotosContainer.appendChild(wrapper);
  });
}

renderExistingPhotos();

// ── Preview newly selected photos ──
const photoInput            = document.getElementById("photoInput");
const photoPreviewContainer = document.getElementById("photoPreviewContainer");

photoInput.addEventListener("change", function () {
  photoPreviewContainer.innerHTML = "";
  Array.from(photoInput.files).forEach(function (file) {
    const img = document.createElement("img");
    img.src   = URL.createObjectURL(file);
    img.width = 150;
    photoPreviewContainer.appendChild(img);
  });
});

const saveBtn      = document.getElementById("saveBtn");
const deleteBtn    = document.getElementById("deleteBtn");
const uploadProgress = document.getElementById("uploadProgress");
const successMsg   = document.getElementById("successMsg");
const errorMsg     = document.getElementById("errorMsg");

// ── Save Changes ──
saveBtn.addEventListener("click", async function () {

  const newVin         = document.getElementById("vinInput").value.trim().toUpperCase();
  const newDescription = document.getElementById("descriptionInput").value.trim().toUpperCase();
  const newPlateNumber = document.getElementById("plateNumberInput").value.trim().toUpperCase();
  const newLocation    = document.getElementById("locationInput").value.trim().toUpperCase();
  const newFiles       = Array.from(photoInput.files);

  if (!newVin || !newDescription || !newPlateNumber || !newLocation) {
    showError("Please fill in all fields.");
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = "Saving...";

  try {

    // ── Check if VIN is taken by a different machine ──
    if (newVin !== machineData.vin) {
      const existing = await getDocs(query(collection(db, "machines"), where("vin", "==", newVin)));
      if (!existing.empty) {
        showError("A machine with that VIN already exists.");
        resetSaveBtn();
        return;
      }
    }

    // ── Check if plate number is taken by a different machine ──
    if (newPlateNumber !== machineData.plateNumber) {
      const existingPlate = await getDocs(query(collection(db, "machines"), where("plateNumber", "==", newPlateNumber)));
      if (!existingPlate.empty) {
        showError("A machine with that plate number already exists.");
        resetSaveBtn();
        return;
      }
    }

    // ── Delete removed photos from Firebase Storage ──
    // Find which URLs were in the original data but are no longer in currentPhotoURLs
    // WHY delete from Storage too: If we only remove the URL from Firestore but leave
    // the file in Storage, it becomes an orphan — taking up storage space and costing
    // money forever with no way to find or clean it up later.
    const removedURLs = (machineData.photoURLs || []).filter(function (url) {
      return !currentPhotoURLs.includes(url);
    });

    // Delete each removed photo from Storage
    // We don't await these individually — fire and forget is fine here
    // since the user doesn't need to wait for storage cleanup
    removedURLs.forEach(async function (url) {
      try {
        const photoRef = ref(storage, url);
        await deleteObject(photoRef);
      } catch (err) {
        // If delete fails (file already gone etc.) we just log and continue
        console.warn("Could not delete photo from storage:", err);
      }
    });

    // ── Upload any new photos and add their URLs ──
    if (newFiles.length > 0) {
      uploadProgress.textContent   = `Uploading ${newFiles.length} new photo(s)...`;
      uploadProgress.style.display = "block";

      const uploadPromises = newFiles.map(function (file) {
        const storageRef = ref(storage, `machines/${newVin}/${file.name}`);
        return uploadBytes(storageRef, file).then(function (snapshot) {
          return getDownloadURL(snapshot.ref);
        });
      });

      const newURLs = await Promise.all(uploadPromises);
      currentPhotoURLs.push(...newURLs);
      uploadProgress.style.display = "none";
    }

    // ── Update Firestore document ──
    await updateDoc(doc(db, "machines", docId), {
      vin:         newVin,
      description: newDescription,
      plateNumber: newPlateNumber,
      location:    newLocation,
      photoURLs:   currentPhotoURLs
    });

    successMsg.style.display = "block";
    errorMsg.style.display   = "none";
    resetSaveBtn();

  } catch (error) {
    console.error(error);
    uploadProgress.style.display = "none";
    showError("Something went wrong. Please try again.");
    resetSaveBtn();
  }
});

// ── Delete Machine ──
deleteBtn.addEventListener("click", async function () {

  const confirmed = window.confirm(`Are you sure you want to delete ${machineData.description}? This cannot be undone.`);
  if (!confirmed) return;

  deleteBtn.disabled = true;
  deleteBtn.textContent = "Deleting...";

  try {

    // Delete all photos from Storage before deleting the Firestore document
    // WHY delete Storage files first: If we delete the Firestore doc first and
    // then Storage deletion fails halfway, we have orphaned files in Storage
    // with no document pointing to them — impossible to clean up later.
    const deletePhotoPromises = (machineData.photoURLs || []).map(async function (url) {
      try {
        await deleteObject(ref(storage, url));
      } catch (err) {
        console.warn("Could not delete photo:", err);
      }
    });

    await Promise.all(deletePhotoPromises);

    // Now delete the Firestore document
    await deleteDoc(doc(db, "machines", docId));

    window.location.href = "machinesAll.html";

  } catch (error) {
    console.error(error);
    showError("Something went wrong. Could not delete machine.");
    deleteBtn.disabled = false;
    deleteBtn.textContent = "Delete Machine";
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