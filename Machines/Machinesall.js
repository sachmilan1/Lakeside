import { db } from "../Services/FirebaseConfig.js";
import { collection, query, orderBy, getDocs } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const container = document.getElementById("machinesContainer");
const errorMsg  = document.getElementById("errorMsg");

async function loadMachines() {
  try {

    const q        = query(collection(db, "machines"), orderBy("description"));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      errorMsg.style.display = "block";
      return;
    }

    snapshot.docs.forEach(function (doc) {
      const machine = doc.data();

      const div = document.createElement("div");

      // Show first photo as thumbnail if any exist
      // WHY check length > 0: photoURLs is always an array but could be empty
      // if no photos were uploaded when the machine was added.
      const photoHTML = machine.photoURLs && machine.photoURLs.length > 0
        ? `<img src="${machine.photoURLs[0]}" width="100" alt="Machine photo" />`
        : `<p>No photo</p>`;

      div.innerHTML = `
        ${photoHTML}
        <p><strong>Description:</strong> ${machine.description}</p>
        <p><strong>VIN / Serial:</strong> ${machine.vin}</p>
        <p><strong>Plate Number:</strong> ${machine.plateNumber}</p>
        <p><strong>Location:</strong> ${machine.location}</p>
      `;

      // Save doc ID and full data to sessionStorage then go to edit page
      div.addEventListener("click", function () {
        sessionStorage.setItem("viewMachineId",   doc.id);
        sessionStorage.setItem("viewMachineData", JSON.stringify(machine));
        window.location.href = "machinesView.html";
      });

      container.appendChild(div);
    });

  } catch (error) {
    console.error(error);
    errorMsg.textContent = "Something went wrong. Please try again.";
    errorMsg.style.display = "block";
  }
}

loadMachines();