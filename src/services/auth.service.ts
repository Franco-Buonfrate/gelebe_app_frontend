import api from './api';
import type { LoginRequest, LoginResponse } from '@/types';

export const authService = {
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>('/auth/login', credentials);
    localStorage.setItem('gelebe_token', data.token);
    localStorage.setItem('gelebe_refresh_token', data.refreshToken);
    return data;
  },

  logout(): void {
    localStorage.removeItem('gelebe_token');
    localStorage.removeItem('gelebe_refresh_token');
  },

  isAuthenticated(): boolean {
    const token = localStorage.getItem('gelebe_token');
    if (!token) return false;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  },

  getToken(): string | null {
    return localStorage.getItem('gelebe_token');
  },
};
