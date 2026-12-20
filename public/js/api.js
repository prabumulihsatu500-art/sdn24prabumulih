async function request(path, options = {}) {
  const { headers, ...rest } = options;
  let response;
  try {
    response = await fetch(path, {
      credentials: "same-origin",
      ...rest,
      headers: { "Content-Type": "application/json", ...(headers || {}) },
    });
  } catch {
    const error = new Error("Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.");
    error.network = true;
    throw error;
  }
  let body = null;
  try {
    body = await response.json();
  } catch {}
  return { ok: response.ok, status: response.status, body };
}

const json = (body) => JSON.stringify(body);

export const api = {
  me: () => request("/api/me", { cache: "no-store" }),
  login: (email, password) => request("/api/login", { method: "POST", body: json({ email, password }) }),
  register: (name, email, password) =>
    request("/api/register", { method: "POST", body: json({ name, email, password }) }),
  logout: () => request("/api/logout", { method: "POST", body: "{}" }),
  recovery: (body) => request("/api/password", { method: "POST", body: json(body) }),
  changePassword: (current, next) =>
    request("/api/password", { method: "POST", body: json({ current, next }) }),
  getPlanner: () => request("/api/planner", { cache: "no-store" }),
  savePlanner: (data, baseRevision) =>
    request("/api/planner", { method: "PUT", body: json({ data, baseRevision }) }),
};
