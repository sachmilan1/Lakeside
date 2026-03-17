if (!sessionStorage.getItem("userId")) { window.location.replace("/index.html"); }

const results = JSON.parse(sessionStorage.getItem("workOrderResults"));

// If no results, send back
if (!results || results.length === 0) {
  window.location.href = "workOrderMain.html";
}

// ── Pagination state ──
const ROWS_PER_PAGE = 10;
let currentPage = 1;
const totalPages = Math.ceil(results.length / ROWS_PER_PAGE);

// ── Elements ──
const tableBody    = document.getElementById("tableBody");
const prevBtn      = document.getElementById("prevBtn");
const nextBtn      = document.getElementById("nextBtn");
const pageLabel    = document.getElementById("pageLabel");
const tableSection = document.getElementById("tableSection");
const detailSection = document.getElementById("detailSection");
const backBtn      = document.getElementById("backBtn");

// ── Render table for current page ──
function renderTable() {

  // Figure out which slice of results to show
  // Page 1 = index 0-9, Page 2 = index 10-19, etc.
  const start = (currentPage - 1) * ROWS_PER_PAGE;
  const end   = start + ROWS_PER_PAGE;
  const pageResults = results.slice(start, end);

  // Clear existing rows
  tableBody.innerHTML = "";

  // Build one row per result
  pageResults.forEach(function(order) {
    const row = document.createElement("tr");
    row.className = "text-base border-t border-white/10 hover:bg-white/5 transition cursor-pointer";

    row.innerHTML = `
      <td class="px-6 py-4">${order.date || "—"}</td>
      <td class="px-6 py-4">${order.kmsorHours || "—"}</td>
      <td class="px-6 py-4">${order.completedBy || "—"}</td>
      <td class="px-6 py-4">
        <button type="button" 
                class="text-blue-300 hover:text-blue-200 hover:underline transition view-btn">
          View
        </button>
      </td>
    `;

    // Attach click to the View button only
    row.querySelector(".view-btn").addEventListener("click", function() {
      showDetails(order);
    });

    tableBody.appendChild(row);
  });

  // Update pagination controls
  pageLabel.textContent = `Page ${currentPage} of ${totalPages}`;
  prevBtn.disabled = currentPage === 1;
  nextBtn.disabled = currentPage === totalPages;
}

// ── Pagination button handlers ──
prevBtn.addEventListener("click", function() {
  if (currentPage > 1) {
    currentPage--;
    renderTable();
  }
});

nextBtn.addEventListener("click", function() {
  if (currentPage < totalPages) {
    currentPage++;
    renderTable();
  }
});

// ── Show detail view ──
function showDetails(order) {
  document.getElementById("detailDate").textContent        = order.date        || "—";
  document.getElementById("detailKmsorHours").textContent  = order.kmsorHours  || "—";
  document.getElementById("detailCompletedBy").textContent = order.completedBy || "—";
  document.getElementById("detailLocation").textContent    = order.location    || "—";
  document.getElementById("detailVin").textContent         = order.vin         || "—";
  document.getElementById("detailPlateNumber").textContent = order.plateNumber || "—";
  document.getElementById("detailDescription").textContent = order.description || "—";
  document.getElementById("detailProblem").textContent     = order.problem     || "—";
  document.getElementById("detailRepair").textContent      = order.repair      || "—";

  // Hide table, show details
  tableSection.classList.add("hidden");
  detailSection.classList.remove("hidden");

  // Scroll to top of detail section
  detailSection.scrollIntoView({ behavior: "smooth" });
}

// ── Back button — return to table ──
backBtn.addEventListener("click", function() {
  detailSection.classList.add("hidden");
  tableSection.classList.remove("hidden");
});

// ── Initial render ──
renderTable();
