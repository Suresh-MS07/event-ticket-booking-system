// Thin API client: attaches the JWT and turns errors into readable messages.
const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const auth = {
  save: (token, role) => { localStorage.setItem("token", token); localStorage.setItem("role", role); },
  clear: () => { localStorage.removeItem("token"); localStorage.removeItem("role"); },
  token: () => localStorage.getItem("token"),
  role: () => localStorage.getItem("role"),
};

export async function api(path, { method = "GET", body, params } = {}) {
  const query = params ? "?" + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null)) : "";
  const res = await fetch(BASE + path + query, {
    method,
    headers: { "Content-Type": "application/json", ...(auth.token() && { Authorization: `Bearer ${auth.token()}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const d = data.detail;
    throw new Error(Array.isArray(d) ? d.map((e) => e.msg).join(", ") : d || "Something went wrong");
  }
  return data;
}
