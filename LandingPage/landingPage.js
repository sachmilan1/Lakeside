import { db } from "../Services/FirebaseConfig.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const btn       = document.getElementById("getStartedBtn");
const pinInput  = document.getElementById("pinInput");
const errorMsg  = document.getElementById("errorMsg");

btn.addEventListener("click", handleLogin);

pinInput.addEventListener("keydown", function (e) {
  if (e.key === "Enter") handleLogin();
});

async function handleLogin() {

  const pin = pinInput.value.trim();

  // --- Basic validation before even hitting the database ---
  if (!pin) {
    showError("Please enter your PIN.");
    return;
  }

  // Disable button while we check — prevents user from clicking multiple times
  // WHY: If 150 users are all clicking rapidly, without this you could fire
  // dozens of duplicate database reads per second. Small thing, big impact at scale.
  btn.disabled = true;
  btn.textContent = "Checking...";

  try {

    // Query the "users" collection where UserId matches the entered PIN
    // WHY a query instead of direct doc fetch: We don't know the Firestore
    // document ID (the random string like "84pgsB6vs..."), we only know the
    // UserId the user typed. So we search by field value instead.
    const usersRef  = collection(db, "users");
    const q         = query(usersRef, where("UserId", "==", pin));
    const snapshot  = await getDocs(q);

    if (snapshot.empty) {
      // No user found with that PIN
      showError("Incorrect PIN, please try again.");
      resetButton();
      return;
    }

    // User exists — grab their data
    const userDoc  = snapshot.docs[0];
    const userData = userDoc.data();

    // Store user info in sessionStorage so mainPage.html knows who is logged in
    // WHY sessionStorage and not localStorage:
    // sessionStorage clears automatically when the browser tab is closed.
    // localStorage persists forever. For a management suite, you don't want
    // someone to close the laptop, walk away, and have the next person open it
    // already logged in as someone else. sessionStorage is safer for this use case.
    sessionStorage.setItem("userId",      userData.UserId);
    sessionStorage.setItem("userName",    userData.name);
    sessionStorage.setItem("canEdit",     userData.canEdit);
    sessionStorage.setItem("canSee",      userData.canSee);

    // Redirect to main page
    window.location.href = "mainPage.html";

  } catch (error) {
    // Something went wrong with the database call (network issue, rules, etc.)
    console.error("Login error:", error);
    showError("Something went wrong. Please try again.");
    resetButton();
  }
}

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.classList.remove('hidden');
  console.log("errorMsg classes:", errorMsg.className); // ADD THIS
  console.log("errorMsg display:", window.getComputedStyle(errorMsg).display); // ADD THIS
}

function resetButton() {
  btn.disabled = false;
  btn.textContent = "Get Started";
  pinInput.value = '';        // clear the PIN field after wrong attempt
  pinInput.focus();           // put cursor back in input
  errorMsg.classList.add('hidden');
}