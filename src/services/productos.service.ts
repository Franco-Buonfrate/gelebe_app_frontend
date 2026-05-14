import api from './api';
import type { Producto, ProductoBusqueda, ProductoCreateDto, ProductoUpdateDto, ActualizacionMasivaPreciosDto } from '@/types';

export const productosService = {
  async getAll(): Promise<Producto[]> {
    const { data } = await api.get<Producto[]>('/productos');
    return data;
  },

  async getById(id: number): Promise<Producto> {
    const { data } = await api.get<Producto>(`/productos/${id}`);
    return data;
  },

  async search(query: string): Promise<ProductoBusqueda[]> {
    const { data } = await api.get<ProductoBusqueda[]>('/productos/buscar', {
      params: { q: query },
    });
    return data;
  },

  async create(producto: ProductoCreateDto): Promise<Producto> {
    const { data } = await api.post<Producto>('/productos', producto);
    return data;
  },

  async update(id: number, producto: ProductoUpdateDto): Promise<Producto> {
    const { data } = await api.put<Producto>(`/productos/${id}`, producto);
    return data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/productos/${id}`);
  },

  async updatePreciosMasivo(dto: ActualizacionMasivaPreciosDto): Promise<{ productosActualizados: number }> {
    const { data } = await api.post<{ productosActualizados: number }>('/productos/actualizar-precios', dto);
    return data;
  },
};
