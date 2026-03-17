import { db } from "../Services/FirebaseConfig.js";
import {
  collection, query, where, getDocs,
  doc, updateDoc, Timestamp
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";
import { saveSession } from "../auth.js";

const btn      = document.getElementById("getStartedBtn");
const pinInput = document.getElementById("pinInput");
const errorMsg = document.getElementById("errorMsg");

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const LOCK_MS      = LOCK_MINUTES * 60 * 1000;

btn.addEventListener("click", handleLogin);
pinInput.addEventListener("keydown", (e) => { if (e.key === "Enter") handleLogin(); });

async function handleLogin() {

  const pin = pinInput.value.trim();
  if (!pin) { showError("Please enter your PIN."); return; }

  // Disable button while the Firestore query runs — prevents the user from
  // firing duplicate requests by clicking rapidly.
  btn.disabled    = true;
  btn.textContent = "Checking...";

  try {

    // Query by the PIN field, not by document ID.
    // WHY a query instead of a direct doc read: the Firestore document IDs in
    // the users collection are auto-generated strings. We only know the PIN,
    // so we search by the UserId field value instead.
    const q        = query(collection(db, "users"), where("UserId", "==", pin));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      // ── Unknown PIN — no matching user document ──
      // WHY we cannot track this per-user: rate-limiting requires finding the
      // user's document so we can increment failedAttempts on it. A wrong PIN
      // returns no document, so there is nothing to write to. We show a generic
      // error instead of "X attempts remaining" to avoid leaking whether a PIN
      // is close to a real one.
      showError("Invalid PIN. Please try again.");
      resetButton();
      return;
    }

    const userDoc  = snapshot.docs[0];
    const userData = userDoc.data();
    const userRef  = doc(db, "users", userDoc.id);

    // ── Server-side lock check ──
    // WHY we check this even on a correct PIN: an admin can lock an account by
    // writing a future timestamp to lockedUntil in Firestore (e.g. for a
    // terminated employee or a security incident). This code respects that lock.
    //
    // This field ALSO supports a future login model (e.g. employee name + PIN)
    // where a wrong PIN for a known user would increment failedAttempts until
    // the account is locked automatically after MAX_ATTEMPTS.
    const lockedUntil = userData.lockedUntil?.toDate?.() ?? null;
    if (lockedUntil && lockedUntil > new Date()) {
      const minsLeft = Math.ceil((lockedUntil - new Date()) / 60000);
      showError(
        `Account locked. Try again in ${minsLeft} minute${minsLeft !== 1 ? "s" : ""}.`
      );
      resetButton();
      return;
    }

    // ── Successful login — clean up any stale lock state ──
    // WHY we reset even on success: if lockedUntil expired naturally and the user
    // is now logging in again, clear the stale values so the document stays tidy
    // and a future manual lock starts from a clean slate.
    await updateDoc(userRef, {
      failedAttempts: 0,
      lockedUntil:    null,
    });

    // Persist the session and redirect to the main dashboard.
    // saveSession() also writes verifiedAt so protected pages can skip
    // Firestore reads for the next 8 hours.
    saveSession(userData.UserId, userData.name, userData.canEdit, userData.canSee);
    window.location.href = "LandingPage/mainPage.html";

  } catch (error) {
    console.error("Login error:", error);
    showError("Something went wrong. Please try again.");
    resetButton();
  }
}

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.classList.remove("hidden");
}

function resetButton() {
  btn.disabled    = false;
  btn.textContent = "Get Started";
  pinInput.value  = "";
  pinInput.focus();
  errorMsg.classList.add("hidden");
}
