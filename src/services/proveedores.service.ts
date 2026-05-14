import api from './api';
import type { Proveedor } from '@/types';

export const proveedoresService = {
  async getAll(): Promise<Proveedor[]> {
    const { data } = await api.get<Proveedor[]>('/proveedores');
    return data;
  },

  async getById(id: number): Promise<Proveedor> {
    const { data } = await api.get<Proveedor>(`/proveedores/${id}`);
    return data;
  },

  async create(proveedor: Omit<Proveedor, 'id'>): Promise<Proveedor> {
    const { data } = await api.post<Proveedor>('/proveedores', proveedor);
    return data;
  },

  async update(id: number, proveedor: Partial<Proveedor>): Promise<Proveedor> {
    const { data } = await api.put<Proveedor>(`/proveedores/${id}`, proveedor);
    return data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/proveedores/${id}`);
  },
};
