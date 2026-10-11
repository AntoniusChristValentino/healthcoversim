// Thin fetch wrapper. Throws an Error with .status and .fieldErrors when the API rejects a request.
async function request(path, options = {}) {
  let res;
  try {
    res = await fetch('/api' + path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running on port 3001?');
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const err = new Error((data && data.error) || `Request failed (${res.status})`);
    err.status = res.status;
    err.fieldErrors = (data && data.errors) || {};
    throw err;
  }
  return data;
}

export const api = {
  list: () => request('/quotes'),
  get: (id) => request(`/quotes/${id}`),
  create: (body) => request('/quotes', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => request(`/quotes/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (id) => request(`/quotes/${id}`, { method: 'DELETE' }),
};
