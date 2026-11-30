// Who is signed in: { user, student_profile }.
// Kept in sessionStorage so a page reload doesn't sign the user out; it ends
// when the browser tab closes.
const KEY = "course-planner.session";

export function loadSession() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) ?? null;
  } catch {
    return null;
  }
}

export function saveSession({ user, student_profile }) {
  sessionStorage.setItem(KEY, JSON.stringify({ user, student_profile }));
}

export function clearSession() {
  sessionStorage.removeItem(KEY);
}
