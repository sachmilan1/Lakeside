import { checkSession } from "../auth.js";
import { db } from "../Services/FirebaseConfig.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

await checkSession();

// ── Search by VIN / Serial Number ──
const vinSearchBtn = document.getElementById("vinSearchBtn");
const vinInput     = document.getElementById("vinInput");
const vinError     = document.getElementById("vinError");

if (vinSearchBtn) {
  vinSearchBtn.addEventListener("click", searchByVin);
  vinInput.addEventListener("keydown", e => { if (e.key === "Enter") searchByVin(); });
}

async function searchByVin() {
  const vin = vinInput.value.trim().toUpperCase();

  if (!vin) { showError(vinError, "Please enter a VIN or Serial Number."); return; }

  vinSearchBtn.disabled = true;
  vinSearchBtn.textContent = "Searching...";

  try {
    const q        = query(collection(db, "machines"), where("vin", "==", vin));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      showError(vinError, "No machine found with that VIN.");
      resetButton(vinSearchBtn, "Search");
      return;
    }

    // Save doc ID and data — view page reads from here, no extra Firestore reads
    sessionStorage.setItem("viewMachineId",   snapshot.docs[0].id);
    sessionStorage.setItem("viewMachineData", JSON.stringify(snapshot.docs[0].data()));
    window.location.href = "machinesView.html";

  } catch (error) {
    console.error(error);
    showError(vinError, "Something went wrong. Please try again.");
    resetButton(vinSearchBtn, "Search");
  }
}

// ── Search by Plate Number ──
const plateSearchBtn = document.getElementById("plateSearchBtn");
const plateInput     = document.getElementById("plateInput");
const plateError     = document.getElementById("plateError");

if (plateSearchBtn) {
  plateSearchBtn.addEventListener("click", searchByPlate);
  plateInput.addEventListener("keydown", e => { if (e.key === "Enter") searchByPlate(); });
}

async function searchByPlate() {
  const plate = plateInput.value.trim().toUpperCase();

  if (!plate) { showError(plateError, "Please enter a Plate Number."); return; }

  plateSearchBtn.disabled = true;
  plateSearchBtn.textContent = "Searching...";

  try {
    const q        = query(collection(db, "machines"), where("plateNumber", "==", plate));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      showError(plateError, "No machine found with that plate number.");
      resetButton(plateSearchBtn, "Search");
      return;
    }

    sessionStorage.setItem("viewMachineId",   snapshot.docs[0].id);
    sessionStorage.setItem("viewMachineData", JSON.stringify(snapshot.docs[0].data()));
    window.location.href = "Machinesview.html";

  } catch (error) {
    console.error(error);
    showError(plateError, "Something went wrong. Please try again.");
    resetButton(plateSearchBtn, "Search");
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