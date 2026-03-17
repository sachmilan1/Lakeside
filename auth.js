// auth.js — shared session guard for every protected page
// Usage at the top of any page JS file:
//   import { checkSession } from "../auth.js";
//   const session = await checkSession();
//   if (!session) return;

import { db } from "./Services/FirebaseConfig.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// 8 hours — balances security with a normal workday. An employee who opens
// the app at shift start won't hit Firestore on every page click, but a
// session can't live forever without us confirming the user still exists.
const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;

// ─────────────────────────────────────────────
// saveSession — called once on successful login
// ─────────────────────────────────────────────
// WHY we save verifiedAt: every protected page calls checkSession(), which
// decides whether to trust cached data or hit Firestore. Without a timestamp
// we'd have to query Firestore on every single page load — expensive and slow.
// With it, we only recheck Firestore when the session is older than 8 hours.
export function saveSession(userId, userName, canEdit, canSee) {
  sessionStorage.setItem("userId",     userId);
  sessionStorage.setItem("userName",   userName);
  sessionStorage.setItem("canEdit",    canEdit);
  sessionStorage.setItem("canSee",     canSee);
  sessionStorage.setItem("verifiedAt", Date.now().toString());
}

// ─────────────────────────────────────────────
// checkSession — call at the top of every protected page
// Returns { userId, userName, canEdit, canSee } or null (and redirects).
// ─────────────────────────────────────────────
// Three-tier strategy — designed to minimise Firestore reads:
//   Tier 1 — No session data at all         → redirect immediately  (0 reads)
//   Tier 2 — Session exists and is < 8 hrs  → return cache          (0 reads)
//   Tier 3 — Session exists but is stale    → one Firestore read    (1 read)
export async function checkSession() {

  const userId = sessionStorage.getItem("userId");

  // ── Tier 1 ──────────────────────────────────────────────────────────────
  // No userId means the user never logged in or the tab was reopened after
  // the session was cleared. Send them back to login immediately.
  if (!userId) {
    window.location.replace("/index.html");
    return null;
  }

  const verifiedAt = parseInt(sessionStorage.getItem("verifiedAt") || "0", 10);
  const age        = Date.now() - verifiedAt;

  // ── Tier 2 ──────────────────────────────────────────────────────────────
  // Session is fresh. Trust the cached data — no Firestore call needed.
  if (age < SESSION_MAX_AGE_MS) {
    return buildSessionObject();
  }

  // ── Tier 3 ──────────────────────────────────────────────────────────────
  // Session is stale (> 8 hours old). Do exactly one Firestore read to confirm
  // the user hasn't been deleted (e.g. terminated employee).
  try {
    const q        = query(collection(db, "users"), where("UserId", "==", userId));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      // User was removed from Firestore — clear everything and send to login.
      // WHY we don't just rely on sessionStorage: a terminated employee's tab
      // could stay open for days without this check.
      clearSession();
      return null;
    }

    // User confirmed still exists — reset the clock so the next 8 hours are free.
    sessionStorage.setItem("verifiedAt", Date.now().toString());
    return buildSessionObject();

  } catch (error) {
    // Firestore unreachable (network outage, rules issue, etc.)
    // WHY we let them through: punishing a valid employee for a network blip
    // is worse than the small risk of letting a recently-deleted account
    // through one more time. Session was valid when they logged in.
    console.warn("Session revalidation failed — using cached session:", error);
    return buildSessionObject();
  }
}

// ─────────────────────────────────────────────
// clearSession — call on logout
// ─────────────────────────────────────────────
export function clearSession() {
  sessionStorage.clear();
  window.location.replace("/index.html");
}

// ─────────────────────────────────────────────
// buildSessionObject — private helper
// ─────────────────────────────────────────────
// WHY we use === "true" for booleans:
// sessionStorage stores everything as strings. The boolean true becomes "true",
// and false becomes "false" — but "false" is truthy in JS! Without === "true",
// canEdit and canSee would both appear true regardless of their actual value.
function buildSessionObject() {
  return {
    userId:   sessionStorage.getItem("userId"),
    userName: sessionStorage.getItem("userName"),
    canEdit:  sessionStorage.getItem("canEdit") === "true",
    canSee:   sessionStorage.getItem("canSee")  === "true",
  };
}
