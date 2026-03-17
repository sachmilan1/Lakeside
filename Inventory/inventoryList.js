import { checkSession } from "../auth.js";
import { db } from "../Services/FirebaseConfig.js";
import { collection, query, where, orderBy, limit, startAfter, getDocs } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

await checkSession();

const container  = document.getElementById("inventoryContainer");
const heading    = document.getElementById("categoryHeading");
const errorMsg   = document.getElementById("errorMsg");
const prevBtn    = document.getElementById("prevBtn");
const nextBtn    = document.getElementById("nextBtn");
const pageInfo   = document.getElementById("pageInfo");

const ITEMS_PER_PAGE = 20;

// ── Read category from URL ──
const params = new URLSearchParams(window.location.search);
const type   = params.get("type");

if (!type) {
  window.location.href = "inventoryMain.html";
}

heading.textContent = type.replace(/([A-Z])/g, ' $1').trim();

// ── Pagination state ──
// WHY we track these:
// Firestore pagination works like bookmarks — we need to remember
// the last document of the current page to know where the next page starts,
// and a stack of first documents of each page to know where to go back to.
let currentPage    = 1;
let lastDoc        = null;  // last document on current page → used for Next
let pageStartDocs  = [null]; // stack of first docs per page → used for Previous
                             // index 0 = null means "start from beginning" (page 1)

// ── First load ──
loadPage(null);

// ── Next button ──
nextBtn.addEventListener("click", function () {
  pageStartDocs.push(lastDoc); // save current page's last doc before moving forward
  currentPage++;
  loadPage(lastDoc);
});

// ── Previous button ──
prevBtn.addEventListener("click", function () {
  pageStartDocs.pop();         // remove current page's entry
  currentPage--;
  const startDoc = pageStartDocs[pageStartDocs.length - 1]; // peek at previous page's start
  loadPage(startDoc);
});

async function loadPage(startDoc) {

  // Clear previous results before loading new ones
  container.innerHTML = "";
errorMsg.classList.add("hidden");
  try {

    // Build the query — startDoc is null on page 1 which means start from beginning
    let q;
    if (startDoc === null) {
      q = query(
        collection(db, "inventory"),
        where("type", "==", type),
        orderBy("name"),
        limit(ITEMS_PER_PAGE)
      );
    } else {
      q = query(
        collection(db, "inventory"),
        where("type", "==", type),
        orderBy("name"),
        startAfter(startDoc),
        limit(ITEMS_PER_PAGE)
      );
    }

    const snapshot = await getDocs(q);

    if (snapshot.empty && currentPage === 1) {
      errorMsg.classList.remove("hidden");
      prevBtn.disabled = true;
      nextBtn.disabled = true;
      return;
    }

    // Save the last document — needed to build the next page query
    lastDoc = snapshot.docs[snapshot.docs.length - 1];

    // Build a div for each item
    snapshot.docs.forEach(function (doc) {
  const item = doc.data();

  const row = document.createElement("tr");
  row.className = "text-base border-t border-white/10 hover:bg-white/5 transition";

  row.innerHTML = `
    <td class="px-6 py-4">${item.name     || "—"}</td>
    <td class="px-6 py-4">${item.partNumber || "—"}</td>
    <td class="px-6 py-4">${item.inStock  || "—"}</td>
    <td class="px-6 py-4">${item.location || "—"}</td>
  `;

  container.appendChild(row);
});

    // Update page number display
    pageInfo.textContent = `Page ${currentPage}`;

    // ── Button state logic ──
    // Previous: disabled on page 1, enabled on all others
    prevBtn.disabled = currentPage === 1;

    // Next: disabled when Firestore returns fewer items than the limit
    // WHY: If we asked for 20 and got 15 back, there's no page after this
    nextBtn.disabled = snapshot.docs.length < ITEMS_PER_PAGE;

    // Scroll to top of list when page changes
    container.scrollIntoView({ behavior: "smooth" });

  } catch (error) {
    console.error("Error loading inventory:", error);
    errorMsg.textContent = "Something went wrong. Please try again.";
    errorMsg.classList.remove("hidden");
  }
}