import { checkSession } from "../auth.js";
import { db } from "../Services/FirebaseConfig.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

await checkSession();

const userIdInput  = document.getElementById("userIdInput");
const weekPicker   = document.getElementById("weekPicker");
const searchBtn    = document.getElementById("searchBtn");
const cardContainer = document.getElementById("cardContainer");
const weekLabel    = document.getElementById("weekLabel");
const errorMsg     = document.getElementById("errorMsg");

// Default date picker to today
weekPicker.value = toISODate(new Date());

searchBtn.addEventListener("click", searchCard);
userIdInput.addEventListener("keydown", e => { if (e.key === "Enter") searchCard(); });

async function searchCard() {

  const userId = userIdInput.value.trim();

  if (!userId) { showError("Please enter a User ID."); return; }
  if (!weekPicker.value) { showError("Please select a week."); return; }

  // Same timezone fix — T00:00:00 forces local time parsing
  const monday    = mondayOfWeek(new Date(weekPicker.value + "T00:00:00"));
  const mondayISO = toISODate(monday);
  const sundayISO = toISODate(new Date(monday.getTime() + 6 * 24 * 60 * 60 * 1000));

  weekLabel.textContent = `Showing week: ${mondayISO} to ${sundayISO}`;

  cardContainer.innerHTML  = "";
  errorMsg.style.display   = "none";
  searchBtn.disabled       = true;
  searchBtn.textContent    = "Searching...";

  try {

    // ── Single document fetch ──
    // WHY getDoc instead of getDocs:
    // We know exactly which document we want —
    // timeCards/{mondayISO}/cards/{userId}
    // getDoc fetches one specific document directly.
    // getDocs queries a collection. One known path = getDoc, always cheaper.
    const cardRef  = doc(db, "timeCards", mondayISO, "cards", userId);
    const snapshot = await getDoc(cardRef);

    if (!snapshot.exists()) {
      showError(`No time card found for User ID "${userId}" this week.`);
      resetButton();
      return;
    }

    renderCard(snapshot.data(), userId);
    resetButton();

  } catch (error) {
    console.error(error);
    showError("Something went wrong. Please try again.");
    resetButton();
  }
}

function renderCard(card, userId) {

  const daysHTML = (card.days || []).map(function (day) {
    return `
      <tr>
        <td>${day.label}</td>
        <td>${day.date}</td>
        <td>${day.clockIn  || "--"}</td>
        <td>${day.clockOut || "--"}</td>
        <td>${day.breakMinutes || 0} min</td>
        <td>${day.floatHours  || 0} h</td>
        <td>${day.jobNumber   || "--"}</td>
        <td>${day.totalHours  || 0} h</td>
      </tr>
    `;
  }).join("");

  cardContainer.innerHTML = `
    <hr />
    <p><strong>User ID:</strong> ${userId}</p>
    <p><strong>Employee Name:</strong> ${card.employeeName || "N/A"}</p>
    <p><strong>Week Start:</strong> ${card.weekStart}</p>
    <p><strong>Weekly Total:</strong> ${card.weeklyTotal || 0} hours</p>
    <p><strong>Union Dues:</strong> $${card.unionDues || 0}</p>
    <p><strong>Notes:</strong> ${card.notes || "None"}</p>
    <table border="1" cellpadding="6">
      <thead>
        <tr>
          <th>Day</th><th>Date</th><th>Clock In</th><th>Clock Out</th>
          <th>Break</th><th>Float</th><th>Job #</th><th>Total</th>
        </tr>
      </thead>
      <tbody>${daysHTML}</tbody>
    </table>
  `;
}

function mondayOfWeek(date) {
  const d   = new Date(date);
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function toISODate(d) {
  const pad = n => n < 10 ? `0${n}` : `${n}`;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function showError(message) {
  errorMsg.textContent   = message;
  errorMsg.style.display = "block";
}

function resetButton() {
  searchBtn.disabled    = false;
  searchBtn.textContent = "Search";
}