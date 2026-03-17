import { checkSession } from "../auth.js";
import { db, storage } from "../Services/FirebaseConfig.js";
import { collection, addDoc, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-storage.js";

await checkSession();

const addMachineBtn         = document.getElementById("addMachineBtn");
const photoInput            = document.getElementById("photoInput");
const photoPreviewContainer = document.getElementById("photoPreviewContainer");
const uploadProgress        = document.getElementById("uploadProgress");
const successMsg            = document.getElementById("successMsg");
const errorMsg              = document.getElementById("errorMsg");

// ── Photo preview before upload ──
photoInput.addEventListener("change", function () {

  // Clear previous previews — user might change their selection
  photoPreviewContainer.innerHTML = "";

  // photoInput.files is a FileList — looks like an array but is not a real one.
  // It doesn't have forEach, map, or any array methods built in.
  // Array.from() converts it into a proper array so we can use those methods.
  const files = Array.from(photoInput.files);

  files.forEach(function (file) {
    const img = document.createElement("img");

    // URL.createObjectURL creates a temporary local URL pointing to the file
    // on the device. No upload happens here — it's instant because the file
    // never leaves the device. It just lets us show a preview immediately.
    // When the page closes this temporary URL is automatically destroyed.
    img.src   = URL.createObjectURL(file);
    img.width = 150;
    photoPreviewContainer.appendChild(img);
  });
});

addMachineBtn.addEventListener("click", addMachine);

async function addMachine() {

  const vin         = document.getElementById("vinInput").value.trim().toUpperCase();
  const description = document.getElementById("descriptionInput").value.trim().toUpperCase();
  const plateNumber = document.getElementById("plateNumberInput").value.trim().toUpperCase();
  const location    = document.getElementById("locationInput").value.trim().toUpperCase();
  const files       = Array.from(photoInput.files);

  if (!vin || !description || !plateNumber || !location) {
    showError("Please fill in all fields.");
    return;
  }

  addMachineBtn.disabled = true;
  addMachineBtn.textContent = "Adding...";

  try {

    // ── Check if VIN already exists ──
    const existing = await getDocs(query(collection(db, "machines"), where("vin", "==", vin)));
    if (!existing.empty) {
      showError("A machine with that VIN already exists.");
      resetButton();
      return;
    }

    // ── Check if plate number already exists ──
    const existingPlate = await getDocs(query(collection(db, "machines"), where("plateNumber", "==", plateNumber)));
    if (!existingPlate.empty) {
      showError("A machine with that plate number already exists.");
      resetButton();
      return;
    }

    // ── Upload all photos and collect their URLs ──
    // We always use an array even for one photo — WHY:
    // If you store one photo as a string and multiple as an array, every
    // page that displays photos has to check the type first and handle
    // two different cases. Always using an array means display code is
    // always the same simple loop regardless of how many photos exist.
    // One photo → ["url1"]   Three photos → ["url1", "url2", "url3"]
    const photoURLs = [];

    if (files.length > 0) {

      uploadProgress.textContent   = `Uploading ${files.length} photo(s)...`;
      uploadProgress.style.display = "block";

      // ── What is ref(storage, path)? ──
      // ref() creates a pointer to a specific location in Firebase Storage.
      // The path uses a template literal `machines/${vin}/${file.name}` which
      // is just a cleaner way of writing "machines/" + vin + "/" + file.name.
      // The ${} syntax drops the variable value directly into the string.
      // We use the VIN as a folder name so all photos for one machine are
      // grouped together in Storage:
      //   machines/
      //     SS13/
      //       front.jpg
      //       damage.jpg
      //     ABC123/
      //       photo.jpg
      // This makes it easy to find or delete all photos for a machine later.

      // ── What is a Promise? ──
      // uploadBytes() doesn't finish instantly — it sends a file over the
      // internet to Firebase. Instead of returning the result directly it
      // returns a Promise — a guarantee that a value will arrive in the future.
      // Think of it like a restaurant ticket: you don't have the food yet
      // but you have a guarantee it's being prepared.

      // ── What does .map() do here? ──
      // .map() loops through every file and transforms it into an upload Promise.
      // So uploadPromises ends up as an array of Promises — one per file —
      // each representing an upload that is in progress.
      const uploadPromises = files.map(function (file) {
        const storageRef = ref(storage, `machines/${vin}/${file.name}`);

        // ── uploadBytes(storageRef, file) ──
        // Sends the file to Firebase Storage.
        // Returns a Promise that resolves to a snapshot (a receipt confirming
        // the upload worked). The snapshot itself is NOT a URL — it contains
        // a .ref property pointing to where the file now lives in Storage.

        // ── .then(function(snapshot) { ... }) ──
        // .then() says "when the upload Promise finishes, run this function
        // with the result." It chains what happens AFTER the upload completes.
        // snapshot.ref is the reference to the uploaded file in Storage.

        // ── getDownloadURL(snapshot.ref) ──
        // snapshot.ref is a reference, not a URL you can put in an <img> tag.
        // getDownloadURL asks Firebase for the actual public https:// URL.
        // It also returns a Promise because it needs to talk to Firebase.
        // It resolves to a string like:
        // "https://firebasestorage.googleapis.com/v0/b/your-app/o/machines%2FSS13%2Ffront.jpg"

        // The full chain per file:
        // upload file → when done → get the URL → return the URL
        return uploadBytes(storageRef, file).then(function (snapshot) {
          return getDownloadURL(snapshot.ref);
        });
      });

      // ── Promise.all — parallel vs sequential ──
      // If you uploaded files one by one with await, you'd wait for file 1
      // to finish, then file 2, then file 3 — slow and sequential.
      // Promise.all launches ALL uploads simultaneously and waits for
      // ALL of them to finish together — much faster, especially on mobile.
      // If any single upload fails, Promise.all fails immediately —
      // which is what we want. We don't want a machine saved with only
      // 2 out of 4 photos uploaded.
      // When all Promises resolve, urls is an array of all URL strings:
      // urls = ["https://.../front.jpg", "https://.../side.jpg", ...]
      const urls = await Promise.all(uploadPromises);

      // ── push(...urls) — the spread operator ──
      // push() adds items to an array. But without ... it would push the
      // entire urls array as one nested item:
      //   photoURLs.push(urls)   → [["url1", "url2"]]  ← WRONG, nested
      // The spread operator ... unpacks the array into individual items:
      //   photoURLs.push(...urls) → ["url1", "url2"]   ← CORRECT, flat
      photoURLs.push(...urls);

      uploadProgress.style.display = "none";
    }

    // ── Save to Firestore ──
    // photoURLs is always an array:
    //   No photos selected  → photoURLs = []
    //   One photo selected  → photoURLs = ["url1"]
    //   Three photos        → photoURLs = ["url1", "url2", "url3"]
    // Consistent structure means display code never has to check the type —
    // it always just loops through the array.
    await addDoc(collection(db, "machines"), {
      vin:         vin,
      description: description,
      plateNumber: plateNumber,
      location:    location,
      photoURLs:   photoURLs
    });

    // Clear all fields after successful save
    document.getElementById("vinInput").value         = "";
    document.getElementById("descriptionInput").value = "";
    document.getElementById("plateNumberInput").value = "";
    document.getElementById("locationInput").value    = "";
    photoInput.value                                  = "";
    photoPreviewContainer.innerHTML                   = "";

    successMsg.style.display = "block";
    errorMsg.style.display   = "none";
    resetButton();

  } catch (error) {
    console.error(error);
    uploadProgress.style.display = "none";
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
  addMachineBtn.disabled = false;
  addMachineBtn.textContent = "Add Machine";
}