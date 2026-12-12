const TOKEN_KEY = "guidely.adminToken";
const BACKEND_DOWN = "Can't reach the backend. Check that uvicorn is running on port 8000.";

export const LOGGED_OUT_EVENT = "guidely:logged-out";

export class AuthError extends Error {}

export function getToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function setToken(token) {
  try {
    sessionStorage.setItem(TOKEN_KEY, token);
  } catch {
    return;
  }
}

export function clearToken() {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    return;
  }
}

export function authHeaders(extra = {}) {
  const token = getToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
}

export function sessionEnded() {
  clearToken();
  window.dispatchEvent(new Event(LOGGED_OUT_EVENT));
}

export async function login(password) {
  let resp;
  try {
    resp = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
  } catch {
    throw new AuthError(BACKEND_DOWN);
  }
  const result = await resp.json().catch(() => null);
  if (!resp.ok) {
    if (typeof result?.detail === "string") throw new AuthError(result.detail);
    if ([502, 503, 504].includes(resp.status)) throw new AuthError(BACKEND_DOWN);
    throw new AuthError(`The server answered with an error (${resp.status}).`);
  }
  setToken(result.token);
  return result;
}

export async function checkSession() {
  if (!getToken()) return false;
  let resp;
  try {
    resp = await fetch("/api/auth/check", { headers: authHeaders() });
  } catch {
    throw new AuthError(BACKEND_DOWN);
  }
  if (resp.status === 401) {
    clearToken();
    return false;
  }
  if (!resp.ok) throw new AuthError(BACKEND_DOWN);
  return true;
}

export async function logout() {
  try {
    await fetch("/api/auth/logout", { method: "POST", headers: authHeaders() });
  } catch {
    return clearToken();
  }
  clearToken();
}
