import axios from 'axios';

// ─── Authenticated API instance ───────────────────────────────────────────────
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api',
  timeout: 10000, // ✅ FIX: 10s timeout — prevents silent hanging on slow/no network
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── Attach JWT token to every request ───────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Handle 401 — clear stale token and redirect to login ────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid — clear storage and reload to login
      localStorage.removeItem('access');
      localStorage.removeItem('refresh');
      // Only redirect if not already on the login page
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;