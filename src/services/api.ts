import axios from 'axios';
import type { LoginResponse } from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
});

// Interceptor: adjuntar token JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gelebe_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor: manejar 401 y refresh token
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // No interceptar 401 en rutas de auth (login/refresh)
    const url = originalRequest.url || '';
    const isAuthRoute = url.includes('/auth/');

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthRoute) {
      originalRequest._retry = true;

      const refreshToken = localStorage.getItem('gelebe_refresh_token');
      if (!refreshToken) {
        localStorage.removeItem('gelebe_token');
        localStorage.removeItem('gelebe_refresh_token');
        window.location.href = '/login';
        return Promise.reject(error);
      }

      try {
        const { data } = await axios.post<LoginResponse>(
          `${API_BASE_URL}/api/auth/refresh`,
          { refreshToken }
        );

        localStorage.setItem('gelebe_token', data.token);
        localStorage.setItem('gelebe_refresh_token', data.refreshToken);
        originalRequest.headers.Authorization = `Bearer ${data.token}`;
        return api(originalRequest);
      } catch {
        localStorage.removeItem('gelebe_token');
        localStorage.removeItem('gelebe_refresh_token');
        window.location.href = '/login';
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
