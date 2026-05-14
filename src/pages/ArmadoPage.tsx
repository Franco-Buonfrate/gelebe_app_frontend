import { useState, useEffect, useCallback } from 'react';
import {
  ClipboardList, CheckCircle2, Circle, ChevronRight,
  Package,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { pedidosService } from '@/services';
import type { Pedido, EstadoPedido } from '@/types';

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
    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${colors[estado] ?? 'bg-slate-100 text-slate-600'}`}>
      {labels[estado] ?? estado}
    </span>
  );
}

const nextEstado: Record<string, EstadoPedido> = {
  Pendiente: 'EnArmado',
  EnArmado: 'Armado',
};
const nextLabel: Record<string, string> = {
  Pendiente: 'Iniciar armado',
  EnArmado: 'Marcar como armado',
};

export default function ArmadoPage() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<number, Set<number>>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await pedidosService.getPendientesArmado();
      setPedidos(data);
    } catch {
      toast.error('Error al cargar pedidos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const toggleItem = (pedidoId: number, itemId: number) => {
    setCheckedItems((prev) => {
      const set = new Set(prev[pedidoId] ?? []);
      if (set.has(itemId)) set.delete(itemId);
      else set.add(itemId);
      return { ...prev, [pedidoId]: set };
    });
  };

  const isAllChecked = (pedido: Pedido) => {
    const set = checkedItems[pedido.id];
    return set ? set.size === pedido.items.length : false;
  };

  const handleCambiarEstado = async (pedido: Pedido) => {
    const next = nextEstado[pedido.estado];
    if (!next) return;
    if (next === 'Armado' && !isAllChecked(pedido)) {
      toast.error('Marque todos los ítems antes de confirmar');
      return;
    }
    try {
      await pedidosService.updateEstado(pedido.id, { estado: next });
      toast.success(`Pedido #${pedido.id} → ${next === 'EnArmado' ? 'En armado' : 'Armado'}`);
      loadData();
    } catch {
      toast.error('Error al cambiar estado');
    }
  };

  const formatPrice = (n: number) =>
    n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
        <ClipboardList size={22} />
        Armado de Pedidos
      </h1>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400">Cargando...</div>
      ) : pedidos.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
          <Package size={40} className="mx-auto mb-3 opacity-50" />
          No hay pedidos pendientes de armado
        </div>
      ) : (
        <div className="space-y-3">
          {pedidos.map((pedido) => {
            const isExpanded = expandedId === pedido.id;
            const checked = checkedItems[pedido.id] ?? new Set();
            const total = pedido.items.reduce((s, i) => s + i.cantidad * i.precioUnitario, 0);

            return (
              <div key={pedido.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                {/* Header del pedido */}
                <button
                  onClick={() => setExpandedId(isExpanded ? null : pedido.id)}
                  className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <ChevronRight
                      size={18}
                      className={`text-slate-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                    />
                    <div className="text-left">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">#{pedido.id}</span>
                        <span className="font-medium text-slate-700">{pedido.clienteNombre}</span>
                      </div>
                      <span className="text-xs text-slate-500">
                        {new Date(pedido.fecha).toLocaleDateString('es-AR')} · {pedido.items.length} ítems · {formatPrice(total)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {pedido.estado === 'EnArmado' && (
                      <span className="text-xs text-slate-400">
                        {checked.size}/{pedido.items.length}
                      </span>
                    )}
                    <EstadoBadge estado={pedido.estado} />
                  </div>
                </button>

                {/* Items (picking list) */}
                {isExpanded && (
                  <div className="border-t border-slate-200">
                    <ul className="divide-y divide-slate-100">
                      {pedido.items.map((item) => {
                        const isChecked = checked.has(item.id);
                        return (
                          <li
                            key={item.id}
                            onClick={() => toggleItem(pedido.id, item.id)}
                            className={`flex items-center gap-3 px-5 py-3 cursor-pointer hover:bg-slate-50 transition-colors ${
                              isChecked ? 'bg-green-50' : ''
                            }`}
                          >
                            {isChecked
                              ? <CheckCircle2 size={20} className="text-success-500 shrink-0" />
                              : <Circle size={20} className="text-slate-300 shrink-0" />
                            }
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-medium ${isChecked ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                                {item.productoDescripcion}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <span className={`text-lg font-bold ${isChecked ? 'text-slate-400' : 'text-primary-700'}`}>
                                x{item.cantidad}
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    {/* Acción */}
                    {nextEstado[pedido.estado] && (
                      <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
                        <button
                          onClick={() => handleCambiarEstado(pedido)}
                          className="btn-primary text-sm"
                        >
                          {nextLabel[pedido.estado]}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
