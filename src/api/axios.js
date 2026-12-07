import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const withRetry = async (fn) => {
  let lastErr;
  for (let i = 0; i < 2; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!err.response && i === 0) {
        await sleep(2500);
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
};

const apiWithRetry = {
  get:    (url, config) => withRetry(() => api.get(url, config)),
  post:   (url, data, config) => withRetry(() => api.post(url, data, config)),
  put:    (url, data, config) => withRetry(() => api.put(url, data, config)),
  patch:  (url, data, config) => withRetry(() => api.patch(url, data, config)),
  delete: (url, config) => withRetry(() => api.delete(url, config)),
};

export default apiWithRetry;
