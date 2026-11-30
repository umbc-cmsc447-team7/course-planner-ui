import { clearSession, isExpired, readStoredSession } from "../auth/session";

const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

// Token rejected or expired: end the session and go to the login page.
function signOutAndRedirect() {
  clearSession();
  window.location.assign("/login");
}

async function request(method, path, { params = {}, body } = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value != null && value !== "")
  ).toString();

  const stored = readStoredSession();
  if (stored && isExpired(stored)) {
    signOutAndRedirect();
    throw new Error("Your session has expired. Please sign in again.");
  }

  const headers = {};
  if (stored?.access_token) {
    headers.Authorization = `Bearer ${stored.access_token}`;
  }
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(`${API_URL}${path}${query ? `?${query}` : ""}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Unable to reach the course planner API.");
  }

  const data = await response.json().catch(() => null);

  if (response.status === 401 && headers.Authorization) {
    signOutAndRedirect();
  }

  if (!response.ok) {
    const error = new Error(
      typeof data?.detail === "string"
        ? data.detail
        : `Request failed with status ${response.status}.`
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

export function apiGet(path, params = {}) {
  return request("GET", path, { params });
}

export function apiPost(path, body) {
  return request("POST", path, { body });
}

export function apiPut(path, body) {
  return request("PUT", path, { body });
}

export function apiDelete(path) {
  return request("DELETE", path);
}
