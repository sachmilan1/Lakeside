import { checkSession } from "../auth.js";
import { db } from "../Services/FirebaseConfig.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

await checkSession();

// ── Search by VIN ──
const vinSearchBtn = document.getElementById("vinSearchBtn");
const vinInput     = document.getElementById("vinInput");
const vinError     = document.getElementById("vinError");

if (vinSearchBtn) {
  vinSearchBtn.addEventListener("click", searchByVin);
  vinInput.addEventListener("keydown", e => { if (e.key === "Enter") searchByVin(); });
}

async function searchByVin() {
  const vin = vinInput.value.trim().toUpperCase();

  if (!vin) { showError(vinError, "Please enter a VIN."); return; }

  vinSearchBtn.disabled = true;
  vinSearchBtn.textContent = "Searching...";

  try {
    const q        = query(collection(db, "workOrders"), where("vin", "==", vin));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      showError(vinError, "No work orders found for that VIN.");
      resetButton(vinSearchBtn, "Search");
      return;
    }

    const results = snapshot.docs.map(doc => doc.data());
    sessionStorage.setItem("workOrderResults", JSON.stringify(results));
    window.location.href = "workOrderResults.html";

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

  if (!plate) { showError(plateError, "Please enter a plate number."); return; }

  plateSearchBtn.disabled = true;
  plateSearchBtn.textContent = "Searching...";

  try {
    const q        = query(collection(db, "workOrders"), where("plateNumber", "==", plate));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      showError(plateError, "No work orders found for that plate number.");
      resetButton(plateSearchBtn, "Search");
      return;
    }

    const results = snapshot.docs.map(doc => doc.data());
    sessionStorage.setItem("workOrderResults", JSON.stringify(results));
    window.location.href = "workOrderResults.html";

  } catch (error) {
    console.error(error);
    showError(plateError, "Something went wrong. Please try again.");
    resetButton(plateSearchBtn, "Search");
  }
}

// ── Helpers ──
function showError(element, message) {
  element.textContent = message;
  element.style.display = "block";
}

function resetButton(btn, label) {
  btn.disabled = false;
  btn.textContent = label;
}