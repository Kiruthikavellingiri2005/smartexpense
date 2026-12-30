import axios from 'axios';

const DEFAULT_PROD_API_URL = 'https://smartexpense-4yla.onrender.com/api';

function resolveApiBaseUrl() {
  const raw = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!raw) {
    if (import.meta.env.PROD) {
      return DEFAULT_PROD_API_URL;
    }
    return '/api';
  }
  if (raw === '/api' || raw.endsWith('/api')) return raw;
  return `${raw}/api`;
}

const API_BASE_URL = resolveApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('smart_expense_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const isAuthRoute =
      error?.config?.url?.includes('/auth/login') ||
      error?.config?.url?.includes('/auth/signup');

    if (status === 401 && !isAuthRoute) {
      localStorage.removeItem('smart_expense_token');
      localStorage.removeItem('smart_expense_user');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/signup') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') =>
  error?.response?.data?.message || error?.message || fallback;

export default api;
