import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.message) {
    return err.response.data.message;
  }
  if (err?.response?.status >= 500) {
    return 'Unable to reach the Sweety server. Please ensure the backend API is running and try again.';
  }
  if (err?.code === 'ERR_NETWORK') {
    return 'Network error. Please check your connection and ensure the backend server is running.';
  }
  return err?.message || fallback;
}

export default api;
