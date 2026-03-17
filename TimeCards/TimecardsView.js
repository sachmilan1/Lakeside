import { checkSession } from "../auth.js";

await checkSession();

const userId    = sessionStorage.getItem("viewCardUserId");
const allCards  = sessionStorage.getItem("tcAllCards");

// If no data in session, redirect back
if (!userId || !allCards) {
  window.location.href = "Timecardsall.html";
}

const cards = JSON.parse(allCards);
const entry = cards.find(c => c.id === userId);

if (!entry) {
  window.location.href = "Timecardsall.html";
}

const card      = entry.data;
const mondayISO = sessionStorage.getItem("tcWeekISO") || "";

document.getElementById("metaName").textContent        = card.employeeName  || "N/A";
document.getElementById("metaUserId").textContent      = userId             || "N/A";
document.getElementById("metaWeekStart").textContent   = card.weekStart     || mondayISO || "N/A";
document.getElementById("metaWeeklyTotal").textContent = `${card.weeklyTotal || 0} hours`;
document.getElementById("metaUnionDues").textContent   = `$${card.unionDues  || 0}`;
document.getElementById("metaNotes").textContent       = card.notes          || "None";

const tableBody = document.getElementById("daysTableBody");

(card.days || []).forEach(function (day) {
  const tr = document.createElement("tr");
  tr.className = "hover:bg-gray-50 transition-colors";

  tr.innerHTML = `
    <td class="px-4 py-3 text-gray-700">${day.label        || "—"}</td>
    <td class="px-4 py-3 text-gray-700">${day.date         || "—"}</td>
    <td class="px-4 py-3 text-gray-700">${day.clockIn      || "—"}</td>
    <td class="px-4 py-3 text-gray-700">${day.clockOut     || "—"}</td>
    <td class="px-4 py-3 text-gray-700">${day.breakMinutes || 0} min</td>
    <td class="px-4 py-3 text-gray-700">${day.floatHours   || 0} h</td>
    <td class="px-4 py-3 text-gray-700">${day.jobNumber    || "—"}</td>
    <td class="px-4 py-3 text-gray-700">${day.totalHours   || 0} h</td>
  `;

  tableBody.appendChild(tr);
});