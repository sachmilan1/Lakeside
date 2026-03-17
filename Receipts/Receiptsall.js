import { checkSession } from "../auth.js";
import { db } from "../Services/FirebaseConfig.js";
import {
  collectionGroup, getDocs
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

await checkSession();

const PAGE_SIZE  = 10;
const tableBody  = document.getElementById("receiptsTableBody");
const errorMsg   = document.getElementById("errorMsg");
const prevBtn    = document.getElementById("prevBtn");
const nextBtn    = document.getElementById("nextBtn");

let allDocs      = [];  // all batches sorted by uploadedAt desc
let currentPage  = 0;   // 0-based page index

async function init() {
  try {
    // WHY no orderBy: collectionGroup + orderBy requires a composite index.
    // Instead, fetch everything and sort in JavaScript — no index needed.
    const snapshot = await getDocs(collectionGroup(db, "batches"));

    if (snapshot.empty) {
      errorMsg.classList.remove("hidden");
      prevBtn.disabled = true;
      nextBtn.disabled = true;
      return;
    }

    // Sort newest first by uploadedAt timestamp
    allDocs = snapshot.docs.slice().sort(function (a, b) {
      return (b.data().uploadedAt?.seconds || 0) - (a.data().uploadedAt?.seconds || 0);
    });

    renderPage();

  } catch (error) {
    console.error(error);
    errorMsg.textContent = "Something went wrong. Please try again.";
    errorMsg.classList.remove("hidden");
  }
}

function renderPage() {
  tableBody.innerHTML = "";
  errorMsg.classList.add("hidden");

  const start = currentPage * PAGE_SIZE;
  const page  = allDocs.slice(start, start + PAGE_SIZE);

  page.forEach(function (doc) {
    const batch = doc.data();

    let dateStr = "—";
    if (batch.uploadedAt) {
      const d = batch.uploadedAt.toDate ? batch.uploadedAt.toDate() : new Date(batch.uploadedAt.seconds * 1000);
      dateStr = d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
    }

    const tr = document.createElement("tr");
    tr.className = "hover:bg-gray-50 transition-colors";

    tr.innerHTML = `
      <td class="px-4 py-3 text-gray-700">${batch.poNumber || "—"}</td>
      <td class="px-4 py-3 text-gray-700">${batch.userName || "—"}</td>
      <td class="px-4 py-3 text-gray-700">${dateStr}</td>
      <td class="px-4 py-3 text-center">
        <button
          class="view-btn bg-red-600 hover:bg-red-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
          data-id="${doc.id}"
          data-batch='${JSON.stringify(batch)}'>
          View
        </button>
      </td>
    `;

    tableBody.appendChild(tr);
  });

  // ── View buttons ──
  tableBody.querySelectorAll(".view-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      sessionStorage.setItem("viewReceiptId",   btn.dataset.id);
      sessionStorage.setItem("viewReceiptData", btn.dataset.batch);
      window.location.href = "receiptsView.html";
    });
  });

  prevBtn.disabled = currentPage === 0;
  nextBtn.disabled = start + PAGE_SIZE >= allDocs.length;
}

prevBtn.addEventListener("click", function () {
  currentPage--;
  renderPage();
});

nextBtn.addEventListener("click", function () {
  currentPage++;
  renderPage();
});

init();
