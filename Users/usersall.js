import { checkSession } from "../auth.js";
import { db } from "../Services/FirebaseConfig.js";
import {
  collection, query, orderBy, limit, startAfter, getDocs
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

await checkSession();

const PAGE_SIZE   = 10;
const tableBody   = document.getElementById("usersTableBody");
const errorMsg    = document.getElementById("errorMsg");
const prevBtn     = document.getElementById("prevBtn");
const nextBtn     = document.getElementById("nextBtn");

// cursorStack[0] = undefined → page 1 (no startAfter)
// Each Next push appends the last doc of the current page
// Each Prev pop goes back to the previous cursor
const cursorStack = [undefined];

async function loadPage() {
  tableBody.innerHTML = "";
  errorMsg.classList.add("hidden");

  try {
    const cursor = cursorStack[cursorStack.length - 1];

    const q = cursor
      ? query(collection(db, "users"), orderBy("name"), startAfter(cursor), limit(PAGE_SIZE))
      : query(collection(db, "users"), orderBy("name"), limit(PAGE_SIZE));

    const snapshot = await getDocs(q);

    if (snapshot.empty && cursorStack.length === 1) {
      errorMsg.classList.remove("hidden");
      prevBtn.disabled = true;
      nextBtn.disabled = true;
      return;
    }

    snapshot.docs.forEach(function (doc) {
      const user = doc.data();

      const tr = document.createElement("tr");
      tr.className = "hover:bg-gray-50 transition-colors";

      tr.innerHTML = `
        <td class="px-4 py-3 text-gray-700">${user.name || "—"}</td>
        <td class="px-4 py-3 text-gray-700">${user.occupation || "—"}</td>
        <td class="px-4 py-3 text-gray-700">${user.webAccess || "—"}</td>
        <td class="px-4 py-3 text-center">
          <button
            class="edit-btn bg-red-600 hover:bg-red-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
            data-id="${doc.id}"
            data-user='${JSON.stringify(user)}'>
            Edit
          </button>
        </td>
      `;

      tableBody.appendChild(tr);
    });

    // ── Edit buttons ──
    tableBody.querySelectorAll(".edit-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        sessionStorage.setItem("editUserId",   btn.dataset.id);
        sessionStorage.setItem("editUserData", btn.dataset.user);
        window.location.href = "usersedit.html";
      });
    });

    prevBtn.disabled = cursorStack.length <= 1;

    const lastDoc = snapshot.docs[snapshot.docs.length - 1];
    nextBtn.disabled = snapshot.docs.length < PAGE_SIZE;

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
  cursorStack.pop();
  loadPage();
});

loadPage();
