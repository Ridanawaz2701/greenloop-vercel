/** Error thrown for any non-2xx answer. `errors` holds the per-field messages from the server. */
export class ApiError extends Error {
  constructor(status, body = {}) {
    super(body.message || 'Something went wrong. Please try again.');
    this.status = status;
    this.code = body.code;
    this.errors = body.errors || {};
  }
}

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

/** Thin fetch wrapper: JSON in/out, cookies included, 204 handled, network failures turned into ApiError(0). */
export async function api(path, { method = 'GET', body, signal } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError(0, { message: 'Cannot reach the server. Check your connection and try again.' });
  }
  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON answer */ }
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) onUnauthorized();   // session expired
    throw new ApiError(res.status, data || { message: `The server answered with an error (${res.status}).` });
  }
  return data;
}

const qs = (params = {}) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== '' && v !== undefined && v !== null && v !== false) p.set(k, v === true ? '1' : v); });
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const endpoints = {
  me: (signal) => api('/auth/me', { signal }),
  login: (body) => api('/auth/login', { method: 'POST', body }),
  register: (body) => api('/auth/register', { method: 'POST', body }),
  logout: () => api('/auth/logout', { method: 'POST' }),
  meta: (signal) => api('/meta', { signal }),
  publicStats: (signal) => api('/stats/public', { signal }),
  myStats: (signal) => api('/stats/me', { signal }),
  summary: (signal) => api('/stats/summary', { signal }),
  slots: (params, signal) => api(`/slots${qs(params)}`, { signal }),
  createSlot: (body) => api('/slots', { method: 'POST', body }),
  updateSlot: (id, body) => api(`/slots/${id}`, { method: 'PUT', body }),
  deleteSlot: (id) => api(`/slots/${id}`, { method: 'DELETE' }),
  requests: (params, signal) => api(`/requests${qs(params)}`, { signal }),
  request: (id, signal) => api(`/requests/${id}`, { signal }),
  createRequest: (body) => api('/requests', { method: 'POST', body }),
  updateRequest: (id, body) => api(`/requests/${id}`, { method: 'PUT', body }),
  deleteRequest: (id) => api(`/requests/${id}`, { method: 'DELETE' }),
  setStatus: (id, body) => api(`/requests/${id}/status`, { method: 'PATCH', body }),
};
