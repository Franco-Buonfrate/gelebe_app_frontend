import Dexie, { type Table } from 'dexie';
import type { Cliente, Producto, Proveedor, Categoria } from '@/types';

// Operaciones pendientes de sync
export interface PendingOperation {
  id?: number;
  timestamp: number;
  type: 'create' | 'update' | 'delete';
  entity: 'pedidos' | 'clientes' | 'productos' | 'proveedores' | 'categorias';
  payload: unknown;
  synced: boolean;
}

export class GelebeDatabase extends Dexie {
  productos!: Table<Producto, number>;
  clientes!: Table<Cliente, number>;
  proveedores!: Table<Proveedor, number>;
  categorias!: Table<Categoria, number>;
  pendingOps!: Table<PendingOperation, number>;

  constructor() {
    super('GelebeDB');

    this.version(1).stores({
      productos: 'id, descripcion, proveedorId, categoriaId, activo',
      clientes: 'id, nombre, activo',
      proveedores: 'id, nombre, activo',
      categorias: 'id, nombre',
      pendingOps: '++id, timestamp, entity, synced',
    });
  }
}

export const db = new GelebeDatabase();
