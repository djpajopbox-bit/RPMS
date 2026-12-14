
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3000') + '/api';

async function request(path, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      [data.error, ...(data.errors || [])].filter(Boolean).join(': ') || 'Request failed'
    );
  }

  return data;
}

export const api = {
  // Vital readings
  list: (q = '') => request(`/vital-readings?q=${encodeURIComponent(q)}`),
  detail: id => request(`/vital-readings/${id}`),
  create: body => request('/vital-readings', {
    method: 'POST',
    body: JSON.stringify(body)
  }),
  update: (id, body) => request(`/vital-readings/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body)
  }),
  remove: id => request(`/vital-readings/${id}`, {
    method: 'DELETE'
  }),

  // Patient CRUD
  patients: () => request('/patients'),
  patientDetail: id => request(`/patients/${id}`),
  createPatient: body => request('/patients', {
    method: 'POST',
    body: JSON.stringify(body)
  }),
  updatePatient: (id, body) => request(`/patients/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body)
  }),
  deletePatient: id => request(`/patients/${id}`, {
    method: 'DELETE'
  }),

  // Devices
  devices: () => request('/devices')
};
