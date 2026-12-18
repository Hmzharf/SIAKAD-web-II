/**
 * SIAKAD - Fetch helper module. Wraps the backend REST API.
 */

const ROLE_HOME = {
  admin: "pages/dashboard.html",
  guru: "pages/dashboard.html",
  siswa: "pages/laporan.html",
  orangtua: "pages/portal-ortu.html"
};

async function apiRequest(method, path, body) {
  const opts = { method, credentials: "same-origin", headers: {} };
  if (body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(path, opts);
  let data = {};
  try {
    data = await res.json();
  } catch (e) {
    data = {};
  }
  if (!res.ok) {
    throw new Error(data.error || `Permintaan gagal (${res.status})`);
  }
  return data;
}

function apiGet(path) {
  return apiRequest("GET", path);
}

function apiPost(path, body) {
  return apiRequest("POST", path, body === undefined ? {} : body);
}

function apiPut(path, body) {
  return apiRequest("PUT", path, body === undefined ? {} : body);
}

function apiDelete(path) {
  return apiRequest("DELETE", path);
}

async function getCurrentUser() {
  try {
    const data = await apiGet("/api/auth/me");
    return data.user;
  } catch (e) {
    return null;
  }
}
