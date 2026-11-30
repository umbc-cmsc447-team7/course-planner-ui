// The signed-in session: { access_token, user, student_profile }.
// Kept in sessionStorage so it ends when the browser tab closes.
const KEY = "course-planner.session";

// Seconds since epoch when the Supabase access token expires, or null if the
// token can't be read (then we rely on the API answering 401).
function tokenExpiry(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return typeof exp === "number" ? exp : null;
  } catch {
    return null;
  }
}

export function isExpired(session, now = Date.now()) {
  const token = session?.access_token;
  // Sessions from the old demo login ("mock.<id>") are no longer valid.
  if (!token || token.startsWith("mock.")) return true;
  const exp = tokenExpiry(token);
  return exp != null && exp * 1000 <= now;
}

// The stored session as is, even if its token has expired.
export function readStoredSession() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) ?? null;
  } catch {
    return null;
  }
}

// The stored session, or null (and cleared) if its token has expired.
export function loadSession() {
  const session = readStoredSession();
  if (session && isExpired(session)) {
    clearSession();
    return null;
  }
  return session;
}

export function saveSession(session) {
  sessionStorage.setItem(KEY, JSON.stringify(session));
}

export function clearSession() {
  sessionStorage.removeItem(KEY);
}
