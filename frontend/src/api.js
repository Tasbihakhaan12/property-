const rawApi = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const configuredApi = rawApi && !rawApi.endsWith('/api') ? `${rawApi}/api` : rawApi;
export const API = configuredApi || (import.meta.env.DEV ? 'http://localhost:5000/api' : '');
const API_ORIGIN = API.replace(/\/api\/?$/, '');

function requireApiUrl() {
  if (!API) throw new Error('Backend is not configured. Set VITE_API_URL to your deployed backend URL.');
}

export async function api(path, { method = 'GET', body } = {}) {
  requireApiUrl();
  const token = localStorage.getItem('token');
  let res;
  try {
    res = await fetch(API + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty */ }
  if (!res.ok) {
    const err = new Error(data?.message || 'Something went wrong');
    err.status = res.status;
    throw err;
  }
  return data;
}

export const imgUrl = (u) => {
  if (!u) return '/images/placeholder.png';
  return u.startsWith('/api/') ? `${API_ORIGIN}${u}` : u;
};
export const money = (n) => `Rs. ${Number(n || 0).toLocaleString('en-PK')}`;
export const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export async function uploadImage(file) {
  requireApiUrl();
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error('Only JPG, PNG, WEBP or GIF images are allowed');
  if (file.size > 4 * 1024 * 1024) throw new Error('Image must be 4MB or smaller');
  const token = localStorage.getItem('token');
  if (!token) throw new Error('Please login to upload images');
  const form = new FormData();
  form.append('file', file);
  let response;
  try {
    response = await fetch(`${API}/upload/images`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Image upload failed');
  return data;
}
