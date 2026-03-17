import { checkSession } from "../auth.js";
import { db } from "../Services/FirebaseConfig.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

await checkSession();

const PAGE_SIZE    = 10;

const weekPicker   = document.getElementById("weekPicker");
const loadBtn      = document.getElementById("loadBtn");
const weekLabel    = document.getElementById("weekLabel");
const errorMsg     = document.getElementById("errorMsg");
const tableSection = document.getElementById("tableSection");
const tableBody    = document.getElementById("cardsTableBody");
const prevBtn      = document.getElementById("prevBtn");
const nextBtn      = document.getElementById("nextBtn");

let allCards    = [];  // [{ id, data }, ...]
let currentPage = 0;

weekPicker.value = toISODate(new Date());

// ── Restore state if the user navigated back from the view page ──
const savedWeek  = sessionStorage.getItem("tcWeekISO");
const savedCards = sessionStorage.getItem("tcAllCards");
const savedPage  = sessionStorage.getItem("tcCurrentPage");

if (savedWeek && savedCards) {
  allCards    = JSON.parse(savedCards);
  currentPage = savedPage ? parseInt(savedPage, 10) : 0;
  weekPicker.value = savedWeek;

  const monday    = mondayOfWeek(new Date(savedWeek + "T00:00:00"));
  const sundayISO = toISODate(new Date(monday.getTime() + 6 * 24 * 60 * 60 * 1000));
  weekLabel.textContent = `Week: ${savedWeek} to ${sundayISO}`;

  renderPage();
  tableSection.classList.remove("hidden");
}

loadBtn.addEventListener("click", loadWeek);
prevBtn.addEventListener("click", function () { currentPage--; savePage(); renderPage(); });
nextBtn.addEventListener("click", function () { currentPage++; savePage(); renderPage(); });

async function loadWeek() {
  if (!weekPicker.value) { showError("Please select a date."); return; }

  // WHY T00:00:00: Without it, "2026-02-16" is parsed as UTC midnight.
  // In timezones behind UTC (e.g. UTC-5), that becomes Feb 15 at 7PM locally.
  // mondayOfWeek() then runs on Feb 15 (Sunday) and calculates back to Feb 9 — wrong week.
  // Adding T00:00:00 tells JavaScript to treat it as local midnight, not UTC midnight.
  const monday    = mondayOfWeek(new Date(weekPicker.value + "T00:00:00"));
  const mondayISO = toISODate(monday);
  const sundayISO = toISODate(new Date(monday.getTime() + 6 * 24 * 60 * 60 * 1000));

  weekLabel.textContent = `Week: ${mondayISO} to ${sundayISO}`;

  hideError();
  tableSection.classList.add("hidden");
  loadBtn.disabled    = true;
  loadBtn.textContent = "Loading...";

  try {
    const snapshot = await getDocs(collection(db, "timeCards", mondayISO, "cards"));

    if (snapshot.empty) {
      showError("No time cards found for this week.");
      loadBtn.disabled    = false;
      loadBtn.textContent = "Load Week";
      return;
    }

    // Sort alphabetically by employee name
    allCards = snapshot.docs
      .map(doc => ({ id: doc.id, data: doc.data() }))
      .sort((a, b) => (a.data.employeeName || "").localeCompare(b.data.employeeName || ""));

    currentPage = 0;

    // Persist to sessionStorage so back-navigation restores the list
    sessionStorage.setItem("tcWeekISO",     mondayISO);
    sessionStorage.setItem("tcAllCards",    JSON.stringify(allCards));
    sessionStorage.setItem("tcCurrentPage", "0");

    renderPage();
    tableSection.classList.remove("hidden");

  } catch (error) {
    console.error(error);
    showError("Something went wrong. Please try again.");
  }

  loadBtn.disabled    = false;
  loadBtn.textContent = "Load Week";
}

function renderPage() {
  tableBody.innerHTML = "";

  const start = currentPage * PAGE_SIZE;
  const page  = allCards.slice(start, start + PAGE_SIZE);

  page.forEach(function (entry) {
    const displayName = entry.data.employeeName || entry.id;

    const tr = document.createElement("tr");
    tr.className = "hover:bg-gray-50 transition-colors";

    tr.innerHTML = `
      <td class="px-4 py-3 text-gray-700">${displayName}</td>
      <td class="px-4 py-3 text-center">
        <button class="view-btn bg-red-600 hover:bg-red-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors">
          View
        </button>
      </td>
    `;

    tr.querySelector(".view-btn").addEventListener("click", function () {
      // Card data is already in sessionStorage (tcAllCards), just store which user to display
      sessionStorage.setItem("viewCardUserId", entry.id);
      window.location.href = "TimecardsView.html";
    });

    tableBody.appendChild(tr);
  });

  prevBtn.disabled = currentPage === 0;
  nextBtn.disabled = start + PAGE_SIZE >= allCards.length;
}

function savePage() {
  sessionStorage.setItem("tcCurrentPage", String(currentPage));
}

// ── Date helpers ──
function mondayOfWeek(date) {
  const d   = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1) - day);
  d.setHours(0, 0, 0, 0);
  return d;
}

function toISODate(d) {
  const pad = n => n < 10 ? `0${n}` : `${n}`;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.classList.remove("hidden");
}

function hideError() {
  errorMsg.textContent = "";
  errorMsg.classList.add("hidden");
}