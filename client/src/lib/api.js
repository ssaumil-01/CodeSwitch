// One axios instance for the whole app. Every request automatically carries the login token.
import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turn any axios error into one readable sentence for the UI.
export function errorMessage(err) {
  const data = err?.response?.data;
  if (data?.details?.length) return data.details.map((d) => d.message).join('. ');
  if (data?.error) return data.error;
  if (err?.request && !err?.response) return 'Cannot reach the server. Please check that it is running.';
  return err?.message || 'Something went wrong';
}
