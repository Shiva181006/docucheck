import axios from 'axios';

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatically attach the stored JWT token and avoid forcing JSON Content-Type
// on FormData uploads or bodyless requests
api.interceptors.request.use(
  (config) => {
    if (typeof localStorage !== 'undefined') {
      const token = localStorage.getItem('docucheck_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    if (
      (typeof FormData !== 'undefined' && config.data instanceof FormData) ||
      config.data === undefined
    ) {
      if (typeof config.headers?.delete === 'function') {
        config.headers.delete('Content-Type');
      } else if (config.headers) {
        delete config.headers['Content-Type'];
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
