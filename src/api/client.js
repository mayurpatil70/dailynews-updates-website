// Thin fetch wrapper for the Soar Samachar API.
const TOKEN_KEY = 'soar-admin-token';

export const getToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || '';
  } catch (e) {
    return '';
  }
};
export const setToken = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
    }
  } catch (e) {}
};

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function api(path, { method = 'GET', body, admin = false, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (admin) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  let res;
  try {
    res = await fetch(path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError(0, 'Network error — please check your connection');
  }
  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch (e) {
      data = { error: text.slice(0, 200) };
    }
  }
  if (!res.ok) {
    if (res.status === 401 && admin) {
      setToken('');
      window.dispatchEvent(new Event('soar-admin-logout'));
    }
    throw new ApiError(res.status, (data && data.error) || `Request failed (${res.status})`, data && data.details);
  }
  // Admin saved / deleted something: tell the public site (this tab and every other open tab) to refresh now.
  if (admin && method !== 'GET' && typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent('soar-content-saved', { detail: { path, method } }));
    } catch (e) {}
  }
  return data;
}

export const adminApi = {
  list: (res, params = {}) => api(`/api/admin/${res}${toQuery(params)}`, { admin: true }),
  get: (res, id) => api(`/api/admin/${res}/${encodeURIComponent(id)}`, { admin: true }),
  create: (res, body) => api(`/api/admin/${res}`, { method: 'POST', body, admin: true }),
  update: (res, id, body) => api(`/api/admin/${res}/${encodeURIComponent(id)}`, { method: 'PUT', body, admin: true }),
  remove: (res, id) => api(`/api/admin/${res}/${encodeURIComponent(id)}`, { method: 'DELETE', admin: true }),
};

export function toQuery(params) {
  const q = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}
