import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, X, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { proveedoresService } from '@/services';
import type { Proveedor } from '@/types';

function ProveedorModal({
  proveedor,
  onClose,
  onSaved,
}: {
  proveedor: Proveedor | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    nombre: proveedor?.nombre ?? '',
    contacto: proveedor?.contacto ?? '',
    activo: proveedor?.activo ?? true,
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (proveedor) {
        await proveedoresService.update(proveedor.id, form);
        toast.success('Proveedor actualizado');
      } else {
        await proveedoresService.create(form);
        toast.success('Proveedor creado');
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
          <h2 className="text-lg font-semibold">{proveedor ? 'Editar proveedor' : 'Nuevo proveedor'}</h2>
          <button type="button" onClick={onClose} className="p-1 hover:bg-slate-100 rounded"><X size={18} /></button>
        </div>
        <div className="px-5 py-4 space-y-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nombre <span className="text-danger-500">*</span></label>
            <input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contacto</label>
            <input value={form.contacto} onChange={(e) => setForm({ ...form, contacto: e.target.value })} className="input-field" />
          </div>
          {proveedor && (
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

export default function ProveedoresPage() {
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [loading, setLoading] = useState(true);
  const [editProv, setEditProv] = useState<Proveedor | null | undefined>(undefined);

  const loadData = useCallback(async () => {
    setLoading(true);
    try { setProveedores(await proveedoresService.getAll()); } catch { toast.error('Error'); } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleDelete = async (id: number) => {
    if (!confirm('¿Dar de baja este proveedor?')) return;
    try { await proveedoresService.delete(id); toast.success('Proveedor dado de baja'); loadData(); } catch { toast.error('Error'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2"><Truck size={22} />Proveedores</h1>
        <button onClick={() => setEditProv(null)} className="btn-primary text-sm flex items-center gap-1"><Plus size={15} />Nuevo</button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <div className="py-16 text-center text-slate-400">Cargando...</div>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="bg-slate-50 border-b border-slate-200 text-left text-xs uppercase text-slate-600 tracking-wider">
              <th className="px-4 py-3 font-semibold">Nombre</th>
              <th className="px-4 py-3 font-semibold">Contacto</th>
              <th className="px-4 py-3 font-semibold text-center">Estado</th>
              <th className="px-4 py-3 font-semibold text-center w-24">Acciones</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {proveedores.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-12 text-center text-slate-400">No hay proveedores</td></tr>
              ) : proveedores.map((p) => (
                <tr key={p.id} className={`hover:bg-slate-50 ${!p.activo ? 'opacity-50' : ''}`}>
                  <td className="px-4 py-3 font-medium text-slate-800">{p.nombre}</td>
                  <td className="px-4 py-3 text-slate-600">{p.contacto || '—'}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${p.activo ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                      {p.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center gap-1">
                      <button onClick={() => setEditProv(p)} className="p-1.5 hover:bg-slate-100 rounded text-slate-500 hover:text-primary-600"><Pencil size={14} /></button>
                      <button onClick={() => handleDelete(p.id)} className="p-1.5 hover:bg-red-50 rounded text-slate-500 hover:text-danger-500"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editProv !== undefined && <ProveedorModal proveedor={editProv} onClose={() => setEditProv(undefined)} onSaved={loadData} />}
    </div>
  );
}
