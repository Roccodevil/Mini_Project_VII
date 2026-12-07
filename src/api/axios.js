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

const apiWithRetry = {
  post: async (url, data, config) => {
    let lastErr;
    for (let i = 0; i < 2; i++) {
      try {
        return await api.post(url, data, config);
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
  },
  get: async (url, config) => {
    let lastErr;
    for (let i = 0; i < 2; i++) {
      try {
        return await api.get(url, config);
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
  },
};

export default apiWithRetry;
