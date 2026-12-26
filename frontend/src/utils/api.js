const TOKEN_KEY = "atheer_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const logout = () => localStorage.removeItem(TOKEN_KEY);

async function api(path, { method = "GET", body } = {}) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Impossible de joindre le serveur.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.message || "Une erreur est survenue.");
    error.status = res.status;
    throw error;
  }
  return data;
}

export async function login(loginValue, password) {
  if (loginValue.includes("@")) {
    return adminLogin(loginValue.trim().toLowerCase(), password);
  }

  const data = await api("/auth/login", {
    method: "POST",
    body: { login: loginValue, password },
  });
  localStorage.setItem(TOKEN_KEY, data.token);
  return data.user;
}

export async function adminLogin(email, password) {
  const data = await api("/admin/login", {
    method: "POST",
    body: { email, password },
  });
  localStorage.setItem(TOKEN_KEY, data.token);
  return data.user;
}

export async function register(payload) {
  // payload: { login, password, nom, clientType, email?, telephone?, ... }
  const data = await api("/auth/register", { method: "POST", body: payload });
  localStorage.setItem(TOKEN_KEY, data.token);
  return data.user;
}

export const getMe = () => api("/auth/me");
export const getAdminStatus = () => api("/admin/ping");
export const getCategories = () => api("/categories");
export const getServices = (categorie = "") =>
  api(`/services${categorie ? `?categorie=${encodeURIComponent(categorie)}` : ""}`);
export const getAdminServices = () => api("/admin/services");
export const createAdminService = (payload) =>
  api("/admin/services", { method: "POST", body: payload });
export const updateAdminService = (id, payload) =>
  api(`/admin/services/${encodeURIComponent(id)}`, { method: "PUT", body: payload });
export const deleteAdminService = (id) =>
  api(`/admin/services/${encodeURIComponent(id)}`, { method: "DELETE" });
export const updateAdminCategory = (slug, nom) =>
  api(`/admin/categories/${encodeURIComponent(slug)}`, { method: "PUT", body: { nom } });
