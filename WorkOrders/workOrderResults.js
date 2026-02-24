const results   = JSON.parse(sessionStorage.getItem("workOrderResults"));
const container = document.getElementById("dateButtonsContainer");
const details   = document.getElementById("workOrderDetails");

// If someone lands here directly with no results, send them back
if (!results || results.length === 0) {
  window.location.href = "workOrderMain.html";
}

// ── Dynamically create one button per work order using the date as label ──
// WHY dynamically: We don't know at build time how many work orders exist
// for a given search. Could be 1, could be 20. JS builds exactly as many
// buttons as there are results — no more, no less.
results.forEach(function (order, index) {

  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = order.date;

  // When clicked, show the details for this specific work order
  btn.addEventListener("click", function () {
    showDetails(order);
  });

  container.appendChild(btn);
});

function showDetails(order) {

  // Populate each span with the work order's data
  document.getElementById("detailDescription").textContent  = order.description;
  document.getElementById("detailVin").textContent          = order.vin;
  document.getElementById("detailPlateNumber").textContent  = order.plateNumber;
  document.getElementById("detailDate").textContent         = order.date;
  document.getElementById("detailLocation").textContent     = order.location;
  document.getElementById("detailKmsorHours").textContent   = order.kmsorHours;
  document.getElementById("detailProblem").textContent      = order.problem;
  document.getElementById("detailRepair").textContent       = order.repair;
  document.getElementById("detailCompletedBy").textContent  = order.completedBy;

  // Now reveal the details section
  // WHY it starts hidden: We don't want an empty details section showing
  // on page load before the user has picked a date yet.
  details.style.display = "block";

  // Scroll down to the details so the user doesn't have to manually scroll
  details.scrollIntoView({ behavior: "smooth" });
}