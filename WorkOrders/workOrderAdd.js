import { db } from "../Services/FirebaseConfig.js";
import { collection, addDoc } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const submitBtn       = document.getElementById("submitBtn");
const successMsg      = document.getElementById("successMsg");
const errorMsg        = document.getElementById("errorMsg");

const dateInput        = document.getElementById("dateInput");
const vinInput         = document.getElementById("vinInput");
const plateNumberInput = document.getElementById("plateNumberInput");
const kmsorHoursInput  = document.getElementById("kmsorHoursInput");
const completedByInput = document.getElementById("completedByInput");
const locationInput    = document.getElementById("locationInput");
const descriptionInput = document.getElementById("descriptionInput");
const problemInput     = document.getElementById("problemInput");
const repairInput      = document.getElementById("repairInput");

submitBtn.addEventListener("click", async function () {
  hideMessages();

  const date        = dateInput.value.trim();
  const vin         = vinInput.value.trim().toUpperCase();
  const plateNumber = plateNumberInput.value.trim().toUpperCase();
  const kmsorHours  = kmsorHoursInput.value.trim();
  const completedBy = completedByInput.value.trim();
  const location    = locationInput.value.trim();
  const description = descriptionInput.value.trim();
  const problem     = problemInput.value.trim();
  const repair      = repairInput.value.trim();

  if (!date || !vin || !plateNumber || !kmsorHours || !completedBy || !location || !description || !problem || !repair) {
    showError("Please fill in all fields.");
    return;
  }

  submitBtn.disabled    = true;
  submitBtn.textContent = "Submitting...";

  try {
    await addDoc(collection(db, "workOrders"), {
      date,
      vin,
      plateNumber,
      kmsorHours,
      completedBy,
      location,
      description,
      problem,
      repair
    });

    successMsg.classList.remove("hidden");
    resetForm();

  } catch (error) {
    console.error(error);
    showError("Something went wrong. Please try again.");
  } finally {
    submitBtn.disabled    = false;
    submitBtn.textContent = "Submit Work Order";
  }
});

function resetForm() {
  dateInput.value        = "";
  vinInput.value         = "";
  plateNumberInput.value = "";
  kmsorHoursInput.value  = "";
  completedByInput.value = "";
  locationInput.value    = "";
  descriptionInput.value = "";
  problemInput.value     = "";
  repairInput.value      = "";
}

function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.classList.remove("hidden");
}

function hideMessages() {
  successMsg.classList.add("hidden");
  errorMsg.classList.add("hidden");
}