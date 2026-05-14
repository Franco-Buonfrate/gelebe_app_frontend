import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, X, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { clientesService, pedidosService } from '@/services';
import type { Cliente, PedidoResumen } from '@/types';

function ClienteModal({
  cliente,
  onClose,
  onSaved,
}: {
  cliente: Cliente | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    nombre: cliente?.nombre ?? '',
    telefono: cliente?.telefono ?? '',
    email: cliente?.email ?? '',
    direccion: cliente?.direccion ?? '',
    activo: cliente?.activo ?? true,
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (cliente) {
        await clientesService.update(cliente.id, form);
        toast.success('Cliente actualizado');
      } else {
        await clientesService.create(form);
        toast.success('Cliente creado');
      }
      onSaved();
      onClose();
    } catch {
      toast.error('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold">{cliente ? 'Editar cliente' : 'Nuevo cliente'}</h2>
          <button type="button" onClick={onClose} className="p-1 hover:bg-slate-100 rounded"><X size={18} /></button>
        </div>
        <div className="px-5 py-4 space-y-3">
          <Field label="Nombre" required>
            <input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required className="input-field" />
          </Field>
          <Field label="Teléfono">
            <input value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} className="input-field" />
          </Field>
          <Field label="Email">
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
          </Field>
          <Field label="Dirección">
            <input value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} className="input-field" />
          </Field>
          {cliente && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.activo} onChange={(e) => setForm({ ...form, activo: e.target.checked })} className="rounded" />
              Activo
            </label>
          )}
        </div>
        <div className="flex justify-end gap-3 px-5 py-4 border-t border-slate-200">
          <button type="button" onClick={onClose} className="btn-secondary">Cancelar</button>
          <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Guardando...' : 'Guardar'}</button>
        </div>
      </form>
    </div>
  );
}

function HistorialModal({ cliente, onClose }: { cliente: Cliente; onClose: () => void }) {
  const [pedidos, setPedidos] = useState<PedidoResumen[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    pedidosService.getByCliente(cliente.id).then(setPedidos).catch(() => toast.error('Error')).finally(() => setLoading(false));
  }, [cliente.id]);

  const formatPrice = (n: number) => n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 className="font-semibold">Historial — {cliente.nombre}</h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <p className="p-8 text-center text-slate-400">Cargando...</p>
          ) : pedidos.length === 0 ? (
            <p className="p-8 text-center text-slate-400">Sin pedidos</p>
          ) : (
            <table className="w-full text-sm">
              <thead><tr className="text-xs uppercase text-slate-500 border-b bg-slate-50">
                <th className="px-4 py-2 text-left">#</th>
                <th className="px-4 py-2 text-left">Fecha</th>
                <th className="px-4 py-2 text-center">Items</th>
                <th className="px-4 py-2 text-right">Total</th>
                <th className="px-4 py-2 text-left">Estado</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {pedidos.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-mono text-slate-500">{p.id}</td>
                    <td className="px-4 py-2">{new Date(p.fecha).toLocaleDateString('es-AR')}</td>
                    <td className="px-4 py-2 text-center">{p.cantidadItems}</td>
                    <td className="px-4 py-2 text-right font-medium">{formatPrice(p.total)}</td>
                    <td className="px-4 py-2"><span className="text-xs font-medium">{p.estado}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label} {required && <span className="text-danger-500">*</span>}</label>
      {children}
    </div>
  );
}

export default function ClientesPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ type: 'edit' | 'historial'; cliente?: Cliente } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try { setClientes(await clientesService.getAll()); } catch { toast.error('Error'); } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleDelete = async (id: number) => {
    if (!confirm('¿Dar de baja este cliente?')) return;
    try { await clientesService.delete(id); toast.success('Cliente dado de baja'); loadData(); } catch { toast.error('Error'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2"><Users size={22} />Clientes</h1>
        <button onClick={() => setModal({ type: 'edit' })} className="btn-primary text-sm flex items-center gap-1"><Plus size={15} />Nuevo</button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <div className="py-16 text-center text-slate-400">Cargando...</div>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="bg-slate-50 border-b border-slate-200 text-left text-xs uppercase text-slate-600 tracking-wider">
              <th className="px-4 py-3 font-semibold">Nombre</th>
              <th className="px-4 py-3 font-semibold hidden md:table-cell">Teléfono</th>
              <th className="px-4 py-3 font-semibold hidden lg:table-cell">Email</th>
              <th className="px-4 py-3 font-semibold hidden lg:table-cell">Dirección</th>
              <th className="px-4 py-3 font-semibold text-center w-32">Acciones</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {clientes.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-12 text-center text-slate-400">No hay clientes</td></tr>
              ) : clientes.map((c) => (
                <tr key={c.id} className={`hover:bg-slate-50 ${!c.activo ? 'opacity-50' : ''}`}>
                  <td className="px-4 py-3 font-medium text-slate-800">{c.nombre}</td>
                  <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{c.telefono || '—'}</td>
                  <td className="px-4 py-3 text-slate-600 hidden lg:table-cell">{c.email || '—'}</td>
                  <td className="px-4 py-3 text-slate-600 hidden lg:table-cell">{c.direccion || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center gap-1">
                      <button onClick={() => setModal({ type: 'historial', cliente: c })} className="p-1.5 hover:bg-slate-100 rounded text-slate-500 hover:text-primary-600" title="Historial">
                        <Users size={14} />
                      </button>
                      <button onClick={() => setModal({ type: 'edit', cliente: c })} className="p-1.5 hover:bg-slate-100 rounded text-slate-500 hover:text-primary-600">
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => handleDelete(c.id)} className="p-1.5 hover:bg-red-50 rounded text-slate-500 hover:text-danger-500">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal?.type === 'edit' && <ClienteModal cliente={modal.cliente ?? null} onClose={() => setModal(null)} onSaved={loadData} />}
      {modal?.type === 'historial' && modal.cliente && <HistorialModal cliente={modal.cliente} onClose={() => setModal(null)} />}
    </div>
  );
}
