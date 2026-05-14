import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, X, Tags } from 'lucide-react';
import toast from 'react-hot-toast';
import { categoriasService } from '@/services';
import type { Categoria } from '@/types';

function CategoriaModal({
  categoria,
  onClose,
  onSaved,
}: {
  categoria: Categoria | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [nombre, setNombre] = useState(categoria?.nombre ?? '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (categoria) {
        await categoriasService.update(categoria.id, { nombre });
        toast.success('Categoría actualizada');
      } else {
        await categoriasService.create({ nombre });
        toast.success('Categoría creada');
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
      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold">{categoria ? 'Editar categoría' : 'Nueva categoría'}</h2>
          <button type="button" onClick={onClose} className="p-1 hover:bg-slate-100 rounded"><X size={18} /></button>
        </div>
        <div className="px-5 py-4">
          <label className="block text-sm font-medium text-slate-700 mb-1">Nombre <span className="text-danger-500">*</span></label>
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} required className="input-field" />
        </div>
        <div className="flex justify-end gap-3 px-5 py-4 border-t border-slate-200">
          <button type="button" onClick={onClose} className="btn-secondary">Cancelar</button>
          <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Guardando...' : 'Guardar'}</button>
        </div>
      </form>
    </div>
  );
}

export default function CategoriasPage() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [editCat, setEditCat] = useState<Categoria | null | undefined>(undefined);

  const loadData = useCallback(async () => {
    setLoading(true);
    try { setCategorias(await categoriasService.getAll()); } catch { toast.error('Error'); } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleDelete = async (id: number) => {
    if (!confirm('¿Eliminar esta categoría?')) return;
    try { await categoriasService.delete(id); toast.success('Categoría eliminada'); loadData(); } catch { toast.error('Error'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2"><Tags size={22} />Categorías</h1>
        <button onClick={() => setEditCat(null)} className="btn-primary text-sm flex items-center gap-1"><Plus size={15} />Nueva</button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <div className="py-16 text-center text-slate-400">Cargando...</div>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="bg-slate-50 border-b border-slate-200 text-left text-xs uppercase text-slate-600 tracking-wider">
              <th className="px-4 py-3 font-semibold">Nombre</th>
              <th className="px-4 py-3 font-semibold text-center w-24">Acciones</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {categorias.length === 0 ? (
                <tr><td colSpan={2} className="px-4 py-12 text-center text-slate-400">No hay categorías</td></tr>
              ) : categorias.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">{c.nombre}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center gap-1">
                      <button onClick={() => setEditCat(c)} className="p-1.5 hover:bg-slate-100 rounded text-slate-500 hover:text-primary-600"><Pencil size={14} /></button>
                      <button onClick={() => handleDelete(c.id)} className="p-1.5 hover:bg-red-50 rounded text-slate-500 hover:text-danger-500"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editCat !== undefined && <CategoriaModal categoria={editCat} onClose={() => setEditCat(undefined)} onSaved={loadData} />}
    </div>
  );
}
