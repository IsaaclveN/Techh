
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
  },
});

export const getCsrfCookie = () => api.get(
  new URL('/sanctum/csrf-cookie', api.defaults.baseURL).toString(),
);

export default api;
