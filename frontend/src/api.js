import { useSyncExternalStore } from "react";

const BASE = import.meta.env.VITE_API_URL || "";
const KEY = "outreachai.session";

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

// ---- session store (token + user), persisted in localStorage ----
let session = null;
try { session = JSON.parse(localStorage.getItem(KEY)); } catch { session = null; }
const listeners = new Set();

export function setSession(next) {
  session = next;
  if (next) localStorage.setItem(KEY, JSON.stringify(next)); else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

export function useSession() {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => session);
}

/** body = JSON object; form = FormData. Throws ApiError with the backend's {error, fields}. */
export async function api(path, { method = "GET", body, form } = {}) {
  const headers = {};
  if (session?.token) headers.Authorization = `Bearer ${session.token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers["Content-Type"] = "application/json"; payload = JSON.stringify(body); }

  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: payload });
  } catch {
    throw new ApiError("Can't reach the server. Is the backend running?", 0);
  }
  if (res.status === 401 && !path.startsWith("/api/auth")) {
    setSession(null);
    throw new ApiError("Your session expired. Please sign in again.", 401);
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!res.ok) throw new ApiError(data?.error || `Request failed (${res.status})`, res.status, data?.fields);
  return data;
}
