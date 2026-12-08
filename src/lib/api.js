const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const TOKEN_KEY = 'drp:token';

export function getToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignora errores de almacenamiento
  }
}

export async function apiRequest(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const error = new Error(data?.error || `Error ${res.status}`);
    error.status = res.status;
    throw error;
  }

  return data;
}

export const api = {
  login: (userId, password) =>
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ userId, password }),
    }),
  me: () => apiRequest('/auth/me'),

  getState: () => apiRequest('/state'),

  createClaim: (data) =>
    apiRequest('/claims', { method: 'POST', body: JSON.stringify(data) }),
  updateClaimFields: (id, updates) =>
    apiRequest(`/claims/${id}`, { method: 'PATCH', body: JSON.stringify(updates) }),
  assignClaim: (id, technicianId, order) =>
    apiRequest(`/claims/${id}/assign`, {
      method: 'POST',
      body: JSON.stringify({ technicianId, order }),
    }),
  transitClaim: (id) => apiRequest(`/claims/${id}/transit`, { method: 'POST' }),
  arriveClaim: (id) => apiRequest(`/claims/${id}/arrive`, { method: 'POST' }),
  releaseClaim: (id) => apiRequest(`/claims/${id}/release`, { method: 'POST' }),
  scheduleClaim: (id) => apiRequest(`/claims/${id}/schedule`, { method: 'POST' }),
  completeClaim: (id, report) =>
    apiRequest(`/claims/${id}/complete`, {
      method: 'POST',
      body: JSON.stringify({ report }),
    }),
  billClaim: (id, amount) =>
    apiRequest(`/claims/${id}/bill`, { method: 'POST', body: JSON.stringify({ amount }) }),
  setQuote: (id, quoteId, quote) =>
    apiRequest(`/claims/${id}/quote`, {
      method: 'POST',
      body: JSON.stringify({ quoteId, quote }),
    }),

  addProblem: (problem) =>
    apiRequest('/problems', { method: 'POST', body: JSON.stringify(problem) }),
  addInspection: (record) =>
    apiRequest('/inspections', { method: 'POST', body: JSON.stringify(record) }),
  moveTool: (id, type, locationId, user) =>
    apiRequest(`/tools/${id}/move`, {
      method: 'POST',
      body: JSON.stringify({ type, locationId, user }),
    }),
};
