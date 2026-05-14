// ── Entidades principales ──

export interface Cliente {
  id: number;
  nombre: string;
  telefono?: string;
  email?: string;
  direccion?: string;
  activo: boolean;
}

export interface Proveedor {
  id: number;
  nombre: string;
  contacto?: string;
  activo: boolean;
}

export interface Categoria {
  id: number;
  nombre: string;
}

export interface Producto {
  id: number;
  descripcion: string;
  codigo?: string;
  precioUnitario: number;
  unidadVenta: string;
  cantidadPorEnvase: number;
  activo: boolean;
  proveedorId: number;
  proveedorNombre: string;
  categoriaId: number;
  categoriaNombre: string;
}

export interface ProductoBusqueda {
  id: number;
  descripcion: string;
  precioUnitario: number;
  unidadVenta: string;
  cantidadPorEnvase: number;
  proveedorNombre: string;
}

export type EstadoPedido = 'Pendiente' | 'EnArmado' | 'Armado' | 'Facturado';

export interface ItemPedido {
  id: number;
  cantidad: number;
  precioUnitario: number;
  productoId: number;
  productoDescripcion: string;
}

export interface Pedido {
  id: number;
  fecha: string;
  estado: EstadoPedido;
  notas?: string;
  clienteId: number;
  clienteNombre: string;
  items: ItemPedido[];
}

export interface PedidoResumen {
  id: number;
  fecha: string;
  estado: EstadoPedido;
  clienteId: number;
  clienteNombre: string;
  cantidadItems: number;
  total: number;
}

// ── DTOs ──

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  expiration: string;
}

export interface CreatePedidoDto {
  clienteId: number;
  fecha?: string;
  notas?: string;
  items: CreateItemPedidoDto[];
}

export interface CreateItemPedidoDto {
  productoId: number;
  cantidad: number;
  precioUnitario?: number;
}

export interface UpdateEstadoDto {
  estado: EstadoPedido;
}

export interface ProductoCreateDto {
  descripcion: string;
  codigo?: string;
  precioUnitario: number;
  unidadVenta: string;
  cantidadPorEnvase: number;
  proveedorId: number;
  categoriaId: number;
}

export interface ProductoUpdateDto extends ProductoCreateDto {
  activo: boolean;
}

export interface ActualizacionMasivaPreciosDto {
  porcentaje: number;
  proveedorId?: number;
  categoriaId?: number;
}
