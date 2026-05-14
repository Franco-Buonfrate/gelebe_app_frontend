import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart, Plus, Search, Trash2, X, Eye,
  Calendar, Filter,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { pedidosService, clientesService, productosService } from '@/services';
import type {
  PedidoResumen, Cliente, ProductoBusqueda,
  CreatePedidoDto, CreateItemPedidoDto,
} from '@/types';
import { db } from '@/db';
import { useOnlineStatus } from '@/hooks';

// ── Autocomplete de productos ──
function ProductoAutocomplete({
  onSelect,
}: {
  onSelect: (p: ProductoBusqueda) => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ProductoBusqueda[]>([]);
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  const doSearch = useCallback(async (q: string) => {
    if (q.length < 2) { setResults([]); return; }
    try {
      const data = await productosService.search(q);
      setResults(data);
      setOpen(true);
      setHighlighted(-1);
    } catch {
      setResults([]);
    }
  }, []);

  const handleChange = (val: string) => {
    setQuery(val);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => doSearch(val), 250);
  };

  const select = (p: ProductoBusqueda) => {
    onSelect(p);
    setQuery('');
    setResults([]);
    setOpen(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted((h) => Math.min(h + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter' && highlighted >= 0) {
      e.preventDefault();
      select(results[highlighted]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const formatPrice = (n: number) =>
    n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

  return (
    <div className="relative">
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => setTimeout(() => setOpen(false), 200)}
          placeholder="Buscar producto por descripción..."
          className="input-field pl-9 w-full"
        />
      </div>
      {open && results.length > 0 && (
        <ul className="absolute z-30 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {results.map((p, i) => (
            <li
              key={p.id}
              onMouseDown={() => select(p)}
              className={`px-3 py-2 cursor-pointer text-sm flex justify-between items-center ${
                i === highlighted ? 'bg-primary-50 text-primary-700' : 'hover:bg-slate-50'
              }`}
            >
              <div className="truncate mr-3">
                <span className="font-medium">{p.descripcion}</span>
                <span className="text-xs text-slate-400 ml-2">{p.proveedorNombre}</span>
              </div>
              <span className="font-semibold text-slate-700 shrink-0">{formatPrice(p.precioUnitario)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── Fila de item en la grilla ──
interface ItemRow {
  tempId: string;
  productoId: number;
  descripcion: string;
  proveedorNombre: string;
  cantidad: number;
  precioUnitario: number;
  unidadVenta: string;
}

// ── Modal nuevo pedido ──
function NuevoPedidoModal({
  clientes,
  onClose,
  onCreated,
}: {
  clientes: Cliente[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [clienteId, setClienteId] = useState<number>(clientes[0]?.id ?? 0);
  const [clienteSearch, setClienteSearch] = useState('');
  const [notas, setNotas] = useState('');
  const [items, setItems] = useState<ItemRow[]>([]);
  const [saving, setSaving] = useState(false);
  const isOnline = useOnlineStatus();

  const addProduct = (p: ProductoBusqueda) => {
    const existing = items.find((i) => i.productoId === p.id);
    if (existing) {
      setItems(items.map((i) =>
        i.productoId === p.id ? { ...i, cantidad: i.cantidad + 1 } : i
      ));
      return;
    }
    setItems([...items, {
      tempId: crypto.randomUUID(),
      productoId: p.id,
      descripcion: p.descripcion,
      proveedorNombre: p.proveedorNombre,
      cantidad: 1,
      precioUnitario: p.precioUnitario,
      unidadVenta: p.unidadVenta,
    }]);
  };

  const updateCantidad = (tempId: string, cant: number) => {
    if (cant < 1) return;
    setItems(items.map((i) => i.tempId === tempId ? { ...i, cantidad: cant } : i));
  };

  const removeItem = (tempId: string) => {
    setItems(items.filter((i) => i.tempId !== tempId));
  };

  const total = items.reduce((sum, i) => sum + i.cantidad * i.precioUnitario, 0);
  const formatPrice = (n: number) =>
    n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

  const filteredClientes = clienteSearch
    ? clientes.filter((c) => c.activo && c.nombre.toLowerCase().includes(clienteSearch.toLowerCase()))
    : clientes.filter((c) => c.activo);

  const handleSubmit = async () => {
    if (!clienteId || items.length === 0) {
      toast.error('Seleccione cliente y agregue al menos un producto');
      return;
    }
    setSaving(true);
    const dto: CreatePedidoDto = {
      clienteId,
      notas: notas || undefined,
      items: items.map((i) => ({
        productoId: i.productoId,
        cantidad: i.cantidad,
        precioUnitario: i.precioUnitario,
      })),
    };

    try {
      if (isOnline) {
        await pedidosService.create(dto);
        toast.success('Pedido creado');
      } else {
        // Guardar offline
        await db.pendingOps.add({
          timestamp: Date.now(),
          type: 'create',
          entity: 'pedidos',
          payload: dto,
          synced: false,
        });
        toast.success('Pedido guardado offline — se sincronizará al reconectar');
      }
      onCreated();
      onClose();
    } catch {
      toast.error('Error al crear pedido');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 sm:p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
          <h2 className="text-lg font-semibold text-slate-800">Nuevo pedido</h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded"><X size={18} /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Cliente */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Cliente</label>
            <div className="relative">
              <input
                value={clienteSearch}
                onChange={(e) => setClienteSearch(e.target.value)}
                placeholder="Buscar cliente..."
                className="input-field mb-1"
              />
              <select
                value={clienteId}
                onChange={(e) => {
                  setClienteId(parseInt(e.target.value));
                  setClienteSearch('');
                }}
                className="input-field"
                size={Math.min(filteredClientes.length, 5) || 1}
              >
                {filteredClientes.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Agregar producto */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Agregar producto</label>
            <ProductoAutocomplete onSelect={addProduct} />
          </div>

          {/* Grilla de items */}
          {items.length > 0 && (
            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left text-xs uppercase text-slate-600 tracking-wider border-b border-slate-200">
                    <th className="px-3 py-2 font-semibold">Producto</th>
                    <th className="px-3 py-2 font-semibold hidden sm:table-cell">Proveedor</th>
                    <th className="px-3 py-2 font-semibold text-center w-24">Cant.</th>
                    <th className="px-3 py-2 font-semibold text-right">Precio</th>
                    <th className="px-3 py-2 font-semibold text-right">Subtotal</th>
                    <th className="px-3 py-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <tr key={item.tempId} className="hover:bg-slate-50">
                      <td className="px-3 py-2 text-slate-800 max-w-[200px] truncate">{item.descripcion}</td>
                      <td className="px-3 py-2 text-slate-500 hidden sm:table-cell">{item.proveedorNombre}</td>
                      <td className="px-3 py-2 text-center">
                        <input
                          type="number"
                          min="1"
                          value={item.cantidad}
                          onChange={(e) => updateCantidad(item.tempId, parseInt(e.target.value) || 1)}
                          className="w-16 px-2 py-1 border border-slate-300 rounded text-center text-sm"
                        />
                      </td>
                      <td className="px-3 py-2 text-right text-slate-700">{formatPrice(item.precioUnitario)}</td>
                      <td className="px-3 py-2 text-right font-semibold text-slate-800">{formatPrice(item.cantidad * item.precioUnitario)}</td>
                      <td className="px-3 py-2 text-center">
                        <button onClick={() => removeItem(item.tempId)} className="p-1 hover:bg-red-50 rounded text-slate-400 hover:text-danger-500">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t border-slate-200">
                    <td colSpan={4} className="px-3 py-2 text-right font-semibold text-slate-600">Total</td>
                    <td className="px-3 py-2 text-right font-bold text-slate-800">{formatPrice(total)}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {/* Notas */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Notas (opcional)</label>
            <textarea
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              rows={2}
              className="input-field resize-none"
            />
          </div>
        </div>

        <div className="flex justify-between items-center px-5 py-4 border-t border-slate-200 shrink-0">
          <span className="text-sm text-slate-500">{items.length} ítem{items.length !== 1 ? 's' : ''}</span>
          <div className="flex gap-3">
            <button onClick={onClose} className="btn-secondary">Cancelar</button>
            <button onClick={handleSubmit} disabled={saving || items.length === 0} className="btn-primary">
              {saving ? 'Guardando...' : 'Crear pedido'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Detalle pedido ──
function PedidoDetalleModal({ pedidoId, onClose }: { pedidoId: number; onClose: () => void }) {
  const [pedido, setPedido] = useState<import('@/types').Pedido | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    pedidosService.getById(pedidoId).then((p) => { setPedido(p); setLoading(false); }).catch(() => { toast.error('Error'); onClose(); });
  }, [pedidoId, onClose]);

  const formatPrice = (n: number) =>
    n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

  if (loading) return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"><div className="bg-white rounded-xl p-8 text-slate-400">Cargando...</div></div>;
  if (!pedido) return null;

  const total = pedido.items.reduce((s, i) => s + i.cantidad * i.precioUnitario, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 className="font-semibold text-slate-800">Pedido #{pedido.id}</h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Cliente</span>
            <span className="font-medium">{pedido.clienteNombre}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Fecha</span>
            <span>{new Date(pedido.fecha).toLocaleDateString('es-AR')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Estado</span>
            <EstadoBadge estado={pedido.estado} />
          </div>
          {pedido.notas && <div className="text-slate-600 bg-slate-50 rounded p-2">{pedido.notas}</div>}
          <table className="w-full text-sm mt-2">
            <thead><tr className="text-xs text-slate-500 uppercase border-b">
              <th className="text-left py-2">Producto</th>
              <th className="text-center py-2">Cant.</th>
              <th className="text-right py-2">Precio</th>
              <th className="text-right py-2">Subt.</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {pedido.items.map((it) => (
                <tr key={it.id}>
                  <td className="py-2 max-w-[180px] truncate">{it.productoDescripcion}</td>
                  <td className="py-2 text-center">{it.cantidad}</td>
                  <td className="py-2 text-right">{formatPrice(it.precioUnitario)}</td>
                  <td className="py-2 text-right font-medium">{formatPrice(it.cantidad * it.precioUnitario)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-right font-bold text-lg pt-2 border-t border-slate-200">{formatPrice(total)}</div>
        </div>
      </div>
    </div>
  );
}

function EstadoBadge({ estado }: { estado: string }) {
  const colors: Record<string, string> = {
    Pendiente: 'bg-amber-100 text-amber-700',
    EnArmado: 'bg-blue-100 text-blue-700',
    Armado: 'bg-green-100 text-green-700',
    Facturado: 'bg-slate-100 text-slate-600',
  };
  const labels: Record<string, string> = {
    Pendiente: 'Pendiente',
    EnArmado: 'En armado',
    Armado: 'Armado',
    Facturado: 'Facturado',
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors[estado] ?? 'bg-slate-100 text-slate-600'}`}>
      {labels[estado] ?? estado}
    </span>
  );
}

// ── Página principal ──
export default function PedidosPage() {
  const [pedidos, setPedidos] = useState<PedidoResumen[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [detalleId, setDetalleId] = useState<number | null>(null);
  const [filterEstado, setFilterEstado] = useState('');
  const [filterCliente, setFilterCliente] = useState<number | ''>('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [peds, cls] = await Promise.all([
        pedidosService.getAll({
          estado: filterEstado || undefined,
          clienteId: filterCliente || undefined,
        }),
        clientesService.getAll(),
      ]);
      setPedidos(peds);
      setClientes(cls);
    } catch {
      toast.error('Error al cargar pedidos');
    } finally {
      setLoading(false);
    }
  }, [filterEstado, filterCliente]);

  useEffect(() => { loadData(); }, [loadData]);

  const formatPrice = (n: number) =>
    n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <ShoppingCart size={22} />
          Pedidos
        </h1>
        <button onClick={() => setShowNew(true)} className="btn-primary text-sm flex items-center gap-1">
          <Plus size={15} />
          Nuevo pedido
        </button>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <select
          value={filterEstado}
          onChange={(e) => setFilterEstado(e.target.value)}
          className="input-field"
        >
          <option value="">Todos los estados</option>
          <option value="Pendiente">Pendiente</option>
          <option value="EnArmado">En armado</option>
          <option value="Armado">Armado</option>
          <option value="Facturado">Facturado</option>
        </select>
        <select
          value={filterCliente}
          onChange={(e) => setFilterCliente(e.target.value ? parseInt(e.target.value) : '')}
          className="input-field"
        >
          <option value="">Todos los clientes</option>
          {clientes.filter((c) => c.activo).map((c) => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </select>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">Cargando...</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs uppercase text-slate-600 tracking-wider">
                <th className="px-4 py-3 font-semibold">#</th>
                <th className="px-4 py-3 font-semibold">Fecha</th>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold text-center">Items</th>
                <th className="px-4 py-3 font-semibold text-right">Total</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 font-semibold text-center w-16"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pedidos.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-400">No hay pedidos</td></tr>
              ) : pedidos.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => setDetalleId(p.id)}>
                  <td className="px-4 py-3 font-mono text-slate-500">{p.id}</td>
                  <td className="px-4 py-3 text-slate-700">{new Date(p.fecha).toLocaleDateString('es-AR')}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{p.clienteNombre}</td>
                  <td className="px-4 py-3 text-center text-slate-600">{p.cantidadItems}</td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-800">{formatPrice(p.total)}</td>
                  <td className="px-4 py-3"><EstadoBadge estado={p.estado} /></td>
                  <td className="px-4 py-3 text-center">
                    <button className="p-1.5 hover:bg-slate-100 rounded text-slate-500"><Eye size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showNew && (
        <NuevoPedidoModal
          clientes={clientes}
          onClose={() => setShowNew(false)}
          onCreated={loadData}
        />
      )}
      {detalleId && (
        <PedidoDetalleModal pedidoId={detalleId} onClose={() => setDetalleId(null)} />
      )}
    </div>
  );
}
