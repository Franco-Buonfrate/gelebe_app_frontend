import api from './api';
import type { Cliente } from '@/types';

export const clientesService = {
  async getAll(): Promise<Cliente[]> {
    const { data } = await api.get<Cliente[]>('/clientes');
    return data;
  },

  async getById(id: number): Promise<Cliente> {
    const { data } = await api.get<Cliente>(`/clientes/${id}`);
    return data;
  },

  async create(cliente: Omit<Cliente, 'id'>): Promise<Cliente> {
    const { data } = await api.post<Cliente>('/clientes', cliente);
    return data;
  },

  async update(id: number, cliente: Partial<Cliente>): Promise<Cliente> {
    const { data } = await api.put<Cliente>(`/clientes/${id}`, cliente);
    return data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/clientes/${id}`);
  },
};
