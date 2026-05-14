import api from './api';
import type { Pedido, PedidoResumen, CreatePedidoDto, UpdateEstadoDto } from '@/types';

export const pedidosService = {
  async getAll(params?: { fechaDesde?: string; fechaHasta?: string; clienteId?: number; estado?: string }): Promise<PedidoResumen[]> {
    const { data } = await api.get<PedidoResumen[]>('/pedidos', { params });
    return data;
  },

  async getById(id: number): Promise<Pedido> {
    const { data } = await api.get<Pedido>(`/pedidos/${id}`);
    return data;
  },

  async getPendientesArmado(): Promise<Pedido[]> {
    const { data } = await api.get<Pedido[]>('/pedidos/armado');
    return data;
  },

  async getByCliente(clienteId: number): Promise<PedidoResumen[]> {
    const { data } = await api.get<PedidoResumen[]>(`/pedidos/cliente/${clienteId}`);
    return data;
  },

  async create(pedido: CreatePedidoDto): Promise<Pedido> {
    const { data } = await api.post<Pedido>('/pedidos', pedido);
    return data;
  },

  async updateEstado(id: number, dto: UpdateEstadoDto): Promise<Pedido> {
    const { data } = await api.put<Pedido>(`/pedidos/${id}/estado`, dto);
    return data;
  },

  async update(id: number, pedido: { notas?: string; items?: { productoId: number; cantidad: number; precioUnitario?: number }[] }): Promise<Pedido> {
    const { data } = await api.put<Pedido>(`/pedidos/${id}`, pedido);
    return data;
  },
};
