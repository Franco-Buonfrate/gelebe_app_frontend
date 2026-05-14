import api from './api';
import type { Categoria } from '@/types';

export const categoriasService = {
  async getAll(): Promise<Categoria[]> {
    const { data } = await api.get<Categoria[]>('/categorias');
    return data;
  },

  async getById(id: number): Promise<Categoria> {
    const { data } = await api.get<Categoria>(`/categorias/${id}`);
    return data;
  },

  async create(categoria: Omit<Categoria, 'id'>): Promise<Categoria> {
    const { data } = await api.post<Categoria>('/categorias', categoria);
    return data;
  },

  async update(id: number, categoria: Partial<Categoria>): Promise<Categoria> {
    const { data } = await api.put<Categoria>(`/categorias/${id}`, categoria);
    return data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/categorias/${id}`);
  },
};
