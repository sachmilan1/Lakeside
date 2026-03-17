import { checkSession } from "../auth.js";
import { db } from "../Services/FirebaseConfig.js";
import {
  collection, query, orderBy, limit, startAfter, getDocs
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

await checkSession();

const PAGE_SIZE  = 10;
const tableBody  = document.getElementById("machinesTableBody");
const errorMsg   = document.getElementById("errorMsg");
const prevBtn    = document.getElementById("prevBtn");
const nextBtn    = document.getElementById("nextBtn");

// Stack of the first doc on each page visited.
// cursorStack[0] = undefined  → page 1 (no startAfter)
// cursorStack[1] = doc        → page 2 starts after cursorStack[1]
// Going back pops the stack; going forward pushes the last doc of the current page.
const cursorStack = [undefined];

async function loadPage() {
  tableBody.innerHTML = "";
  errorMsg.classList.add("hidden");

  try {
    const cursor = cursorStack[cursorStack.length - 1];

    const q = cursor
      ? query(collection(db, "machines"), orderBy("description"), startAfter(cursor), limit(PAGE_SIZE))
      : query(collection(db, "machines"), orderBy("description"), limit(PAGE_SIZE));

    const snapshot = await getDocs(q);

    if (snapshot.empty && cursorStack.length === 1) {
      errorMsg.classList.remove("hidden");
      prevBtn.disabled = true;
      nextBtn.disabled = true;
      return;
    }

    snapshot.docs.forEach(function (doc) {
      const machine = doc.data();

      const tr = document.createElement("tr");
      tr.className = "hover:bg-gray-50 transition-colors";

      tr.innerHTML = `
        <td class="px-4 py-3 text-gray-700">${machine.plateNumber || "—"}</td>
        <td class="px-4 py-3 text-gray-700">${machine.vin || "—"}</td>
        <td class="px-4 py-3 text-gray-700">${machine.description || "—"}</td>
        <td class="px-4 py-3 text-gray-700">${machine.location || "—"}</td>
        <td class="px-4 py-3 text-center">
          <button
            class="view-btn bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
            data-id="${doc.id}"
            data-machine='${JSON.stringify(machine)}'>
            View
          </button>
        </td>
        <td class="px-4 py-3 text-center">
          <button
            class="edit-btn bg-red-600 hover:bg-red-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
            data-id="${doc.id}"
            data-machine='${JSON.stringify(machine)}'>
            Edit
          </button>
        </td>
      `;

      tableBody.appendChild(tr);
    });

    // ── View buttons ──
    tableBody.querySelectorAll(".view-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        sessionStorage.setItem("viewMachineId",   btn.dataset.id);
        sessionStorage.setItem("viewMachineData", btn.dataset.machine);
        window.location.href = "Machinesview.html";
      });
    });

    // ── Edit buttons ──
    tableBody.querySelectorAll(".edit-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        sessionStorage.setItem("editMachineId",   btn.dataset.id);
        sessionStorage.setItem("editMachineData", btn.dataset.machine);
        window.location.href = "Machinesedit.html";
      });
    });

    // Previous is available whenever we're past page 1
    prevBtn.disabled = cursorStack.length <= 1;

    // Next is available only if a full page was returned
    const lastDoc = snapshot.docs[snapshot.docs.length - 1];
    nextBtn.disabled = snapshot.docs.length < PAGE_SIZE;

    // Store the last doc so Next can use it as a startAfter cursor
    nextBtn.onclick = function () {
      cursorStack.push(lastDoc);
      loadPage();
    };

  } catch (error) {
    console.error(error);
    errorMsg.textContent = "Something went wrong. Please try again.";
    errorMsg.classList.remove("hidden");
  }
}

prevBtn.addEventListener("click", function () {
  // Pop the cursor we used to reach this page, go back to the previous one
  cursorStack.pop();
  loadPage();
});

loadPage();
