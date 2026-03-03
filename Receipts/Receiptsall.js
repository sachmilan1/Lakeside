import { db } from "../Services/FirebaseConfig.js";
import { collection, getDocs, orderBy, query } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const weekPicker            = document.getElementById("weekPicker");
const loadBtn               = document.getElementById("loadBtn");
const batchButtonsContainer = document.getElementById("batchButtonsContainer");
const receiptsContainer     = document.getElementById("receiptsContainer");
const weekLabel             = document.getElementById("weekLabel");
const errorMsg              = document.getElementById("errorMsg");

// Default to today
weekPicker.value = toISODate(new Date());

loadBtn.addEventListener("click", loadWeek);

async function loadWeek() {

  if (!weekPicker.value) { showError("Please select a date."); return; }

  // T00:00:00 forces local timezone — without it date strings are parsed as
  // UTC midnight which shifts the date back one day in timezones behind UTC
  const selectedDate = new Date(weekPicker.value + "T00:00:00");
  const monday       = mondayOfWeek(selectedDate);
  const sunday       = new Date(monday.getTime() + 6 * 24 * 60 * 60 * 1000);
  const mondayISO    = toISODate(monday);
  const sundayISO    = toISODate(sunday);

  weekLabel.textContent           = `Week: ${mondayISO} to ${sundayISO}`;
  batchButtonsContainer.innerHTML = "";
  receiptsContainer.innerHTML     = "";
  receiptsContainer.style.display = "none";
  errorMsg.style.display          = "none";
  loadBtn.disabled                = true;
  loadBtn.textContent             = "Loading...";

  try {

    // ── Fetch all batches for this week ──
    // WHY this is simple now: The new structure stores batches under
    // receipts/{mondayISO}/batches/ — exactly like timeCards/{mondayISO}/cards/
    // No timestamp range query, no composite index needed.
    // One collection read gets everything for the week.
    const batchesRef = collection(db, "receipts", mondayISO, "batches");
    const q          = query(batchesRef, orderBy("uploadedAt", "asc"));
    const snapshot   = await getDocs(q);

    if (snapshot.empty) {
      showError("No receipts found for this week.");
      resetButton();
      return;
    }

    // Build one button per batch
    snapshot.docs.forEach(function (docSnap) {
      const batch      = docSnap.data();
      const photoCount = batch.photoCount || (batch.photoURLs || []).length;

      const btn       = document.createElement("button");
      btn.type        = "button";
      btn.textContent = `${batch.poNumber} — ${batch.userName} (${photoCount} photo${photoCount > 1 ? "s" : ""})`;

      btn.addEventListener("click", function () {
        // Highlight active button
        document.querySelectorAll("#batchButtonsContainer button")
          .forEach(b => b.style.fontWeight = "normal");
        btn.style.fontWeight = "bold";
        showBatch(batch, docSnap.id);
      });

      batchButtonsContainer.appendChild(btn);
      batchButtonsContainer.appendChild(document.createElement("br"));
    });

    resetButton();

  } catch (error) {
    console.error(error);
    showError("Something went wrong. Please try again.");
    resetButton();
  }
}

function showBatch(batch, batchId) {

  const photoURLs  = batch.photoURLs || [];

  if (photoURLs.length === 0) {
    receiptsContainer.innerHTML     = "<p>No photos found for this batch.</p>";
    receiptsContainer.style.display = "block";
    return;
  }

  // Each photo is clickable to open full size in new tab
  // WHY target="_blank": receipt amounts need to be readable — full size helps
  const photosHTML = photoURLs.map(function (url, index) {
    return `
      <div style="margin:8px; text-align:center;">
        <a href="${url}" target="_blank">
          <img src="${url}" width="200" alt="Receipt photo"
               style="border-radius:6px; border:1px solid #ccc;" />
        </a>
        <p style="font-size:12px; margin:4px 0;">Photo ${index + 1} — click to enlarge</p>
      </div>
    `;
  }).join("");

  receiptsContainer.innerHTML = `
    <hr />
    <p><strong>PO Number:</strong>  ${batch.poNumber}</p>
    <p><strong>User Name:</strong>  ${batch.userName}</p>
    <p><strong>Week Start:</strong> ${batch.weekStart}</p>
    <p><strong>Photos (${photoURLs.length}):</strong></p>
    <div style="display:flex; flex-wrap:wrap;">
      ${photosHTML}
    </div>
  `;

  receiptsContainer.style.display = "block";
  receiptsContainer.scrollIntoView({ behavior: "smooth" });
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