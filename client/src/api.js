// Same origin in production (frontend and API deployed together on Vercel);
// set VITE_API_URL only when the API lives on another host (e.g. Render).
const BASE = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '')).replace(/\/$/, '');

const store = {
  get(k) {
    try { return localStorage.getItem(k); } catch { return null; }
  },
  set(k, v) {
    try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* storage unavailable */ }
  },
};

export const auth = {
  token: () => store.get('br_token'),
  user: () => {
    try { return JSON.parse(store.get('br_user') || 'null'); } catch { return null; }
  },
  save(token, user) {
    store.set('br_token', token);
    store.set('br_user', JSON.stringify(user));
  },
  clear() {
    store.set('br_token', null);
    store.set('br_user', null);
  },
};

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = auth.token();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Cannot reach the server. If it was idle, it may take ~30s to wake up - please try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) {
    auth.clear();
    window.location.href = '/login';
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
