import { db } from "../Services/FirebaseConfig.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const weekPicker          = document.getElementById("weekPicker");
const loadBtn             = document.getElementById("loadBtn");
const userButtonsContainer = document.getElementById("userButtonsContainer");
const cardContainer       = document.getElementById("cardContainer");
const weekLabel           = document.getElementById("weekLabel");
const errorMsg            = document.getElementById("errorMsg");

// Default date picker to today
weekPicker.value = toISODate(new Date());

loadBtn.addEventListener("click", loadWeek);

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

  // Clear everything from previous load
  userButtonsContainer.innerHTML = "";
  cardContainer.innerHTML        = "";
  cardContainer.style.display    = "none";
  errorMsg.style.display         = "none";

  loadBtn.disabled    = true;
  loadBtn.textContent = "Loading...";

  try {

    const cardsRef = collection(db, "timeCards", mondayISO, "cards");
    const snapshot = await getDocs(cardsRef);

    if (snapshot.empty) {
      showError("No time cards found for this week.");
      resetButton();
      return;
    }

    // ── Build one button per user ──
    // Each button shows the employee name and userId as its label.
    // When clicked it calls showCard() passing that user's full data.
    // This is the same pattern as the work order date buttons —
    // show a list first, reveal details on click.
    snapshot.docs.forEach(function (doc) {
      const card = doc.data();

      const btn = document.createElement("button");
      btn.type = "button";

      // Show name if available, fall back to userId if name not filled in yet
      const displayName = card.employeeName
        ? `${card.employeeName} (${doc.id})`
        : `User ID: ${doc.id}`;

      btn.textContent = displayName;

      btn.addEventListener("click", function () {
        showCard(card, doc.id);
      });

      userButtonsContainer.appendChild(btn);
    });

    resetButton();

  } catch (error) {
    console.error(error);
    showError("Something went wrong. Please try again.");
    resetButton();
  }
}

function showCard(card, userId) {

  // Build the days rows
  const daysHTML = (card.days || []).map(function (day) {
    return `
      <tr>
        <td>${day.label}</td>
        <td>${day.date}</td>
        <td>${day.clockIn       || "--"}</td>
        <td>${day.clockOut      || "--"}</td>
        <td>${day.breakMinutes  || 0} min</td>
        <td>${day.floatHours    || 0} h</td>
        <td>${day.jobNumber     || "--"}</td>
        <td>${day.totalHours    || 0} h</td>
      </tr>
    `;
  }).join("");

  // Populate the card container with this user's data
  cardContainer.innerHTML = `
    <hr />
    <p><strong>User ID:</strong> ${userId}</p>
    <p><strong>Employee Name:</strong> ${card.employeeName  || "N/A"}</p>
    <p><strong>Week Start:</strong>    ${card.weekStart}</p>
    <p><strong>Weekly Total:</strong>  ${card.weeklyTotal   || 0} hours</p>
    <p><strong>Union Dues:</strong>    $${card.unionDues    || 0}</p>
    <p><strong>Notes:</strong>         ${card.notes         || "None"}</p>
    <table border="1" cellpadding="6">
      <thead>
        <tr>
          <th>Day</th>
          <th>Date</th>
          <th>Clock In</th>
          <th>Clock Out</th>
          <th>Break</th>
          <th>Float</th>
          <th>Job #</th>
          <th>Total</th>
        </tr>
      </thead>
      <tbody>
        ${daysHTML}
      </tbody>
    </table>
  `;

  // Reveal the card section
  cardContainer.style.display = "block";

  // Scroll down to the card so the user doesn't have to manually scroll
  cardContainer.scrollIntoView({ behavior: "smooth" });
}

// ── Date helpers ──
function mondayOfWeek(date) {
  const d    = new Date(date);
  const day  = d.getDay();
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
  loadBtn.disabled    = false;
  loadBtn.textContent = "Load Week";
}