/**
 * API Service
 * Centralized Axios instance + all API calls
 */

import axios from 'axios';
import toast from 'react-hot-toast';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Response interceptor for global error handling
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const msg = err.response?.data?.message || err.message || 'Network error';
    console.error('API Error:', msg);
    return Promise.reject(err);
  }
);

// ─── Class APIs ───────────────────────────────────────────────────────────────

export const classAPI = {
  getAll:   (params = {}) => api.get('/classes', { params }),
  getById:  (id)          => api.get(`/classes/${id}`),
  create:   (data)        => api.post('/classes', data),
  update:   (id, data)    => api.put(`/classes/${id}`, data),
  delete:   (id)          => api.delete(`/classes/${id}`),
  deleteAll:(params = {}) => api.delete('/classes', { params }),
  bulkCreate:(classes)    => api.post('/classes/bulk', { classes }),
};

// ─── Clash APIs ───────────────────────────────────────────────────────────────

export const clashAPI = {
  detect:    (params = {}) => api.get('/clashes/detect', { params }),
  freeSlots: (params = {}) => api.get('/clashes/free-slots', { params }),
};

// ─── Graph APIs ───────────────────────────────────────────────────────────────

export const graphAPI = {
  getGraph: (params = {}) => api.get('/graph', { params }),
};

// ─── PDF APIs ─────────────────────────────────────────────────────────────────

export const pdfAPI = {
  uploadAndParse: (file) => {
    const formData = new FormData();
    formData.append('pdf', file);
    return api.post('/pdf/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  generateAnnotated: (params = {}) =>
    api.get('/pdf/generate', { params, responseType: 'blob' }),
  generateFromData: (classes) =>
    api.post('/pdf/generate-from-data', { classes }, { responseType: 'blob' }),
};

// ─── Health ───────────────────────────────────────────────────────────────────

export const healthAPI = {
  check: () => api.get('/health'),
};

// ─── Utility: open PDF blob in a new browser tab ─────────────────────────────

export const downloadBlob = (blob, filename = 'timetable.pdf') => {
  const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
  const newTab = window.open(url, '_blank');
  if (!newTab) {
    // Fallback: force download if popup is blocked
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
  }
  // Delay revoke so the tab has time to load the PDF
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

export default api;
