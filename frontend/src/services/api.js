import axios from 'axios';

// const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV
    ? 'http://localhost:5000/api'
    : 'https://lexorabackend.onrender.com/api');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('lexora_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (!['/login', '/register', '/'].includes(currentPath)) {
        localStorage.removeItem('lexora_token');
        window.dispatchEvent(new CustomEvent('lexora:unauthorized'));
      }
    }
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected network error occurred.';
    return Promise.reject(new Error(message));
  }
);

export const healthAPI = {
  check: () => api.get('/health').then((r) => r.data),
};

export const authAPI = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (payload) => api.put('/auth/profile', payload).then((r) => r.data),
};

export const documentAPI = {
  upload: (formData, onUploadProgress) =>
    api
      .post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress,
      })
      .then((r) => r.data),
  list: (params = {}) => api.get('/documents', { params }).then((r) => r.data),
  getById: (id) => api.get(`/documents/${id}`).then((r) => r.data),
  remove: (id) => api.delete(`/documents/${id}`).then((r) => r.data),
  summarize: (id, regenerate = false) =>
    api.post(`/documents/${id}/summarize`, { regenerate }).then((r) => r.data),
};

export const chatAPI = {
  send: (payload) => api.post('/chat', payload).then((r) => r.data),
  history: () => api.get('/chat/history').then((r) => r.data),
  getById: (id) => api.get(`/chat/${id}`).then((r) => r.data),
  remove: (id) => api.delete(`/chat/${id}`).then((r) => r.data),
};

export default api;
