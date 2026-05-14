import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Search, Plus, Pencil, Trash2, X, ChevronDown,
  TrendingUp, Package,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { productosService, proveedoresService, categoriasService } from '@/services';
import type { Producto, Proveedor, Categoria, ProductoCreateDto, ProductoUpdateDto } from '@/types';

// ── Modal de producto ──
function ProductoModal({
  producto,
  proveedores,
  categorias,
  onClose,
  onSaved,
}: {
  producto: Producto | null;
  proveedores: Proveedor[];
  categorias: Categoria[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    descripcion: producto?.descripcion ?? '',
    codigo: producto?.codigo ?? '',
    precioUnitario: producto?.precioUnitario ?? 0,
    unidadVenta: producto?.unidadVenta ?? 'unidad',
    cantidadPorEnvase: producto?.cantidadPorEnvase ?? 1,
    proveedorId: producto?.proveedorId ?? (proveedores[0]?.id ?? 0),
    categoriaId: producto?.categoriaId ?? (categorias[0]?.id ?? 0),
    activo: producto?.activo ?? true,
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (producto) {
        await productosService.update(producto.id, form as ProductoUpdateDto);
        toast.success('Producto actualizado');
      } else {
        await productosService.create(form as ProductoCreateDto);
        toast.success('Producto creado');
      }
      onSaved();
      onClose();
    } catch {
      toast.error('Error al guardar producto');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-800">
            {producto ? 'Editar producto' : 'Nuevo producto'}
          </h2>
          <button type="button" onClick={onClose} className="p-1 hover:bg-slate-100 rounded">
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4">
          <Field label="Descripción" required>
            <textarea
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              required
              rows={2}
              className="input-field resize-none"
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Código">
              <input
                value={form.codigo}
                onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                className="input-field"
              />
            </Field>
            <Field label="Precio unitario" required>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.precioUnitario}
                onChange={(e) => setForm({ ...form, precioUnitario: parseFloat(e.target.value) || 0 })}
                required
                className="input-field"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Unidad de venta">
              <select
                value={form.unidadVenta}
                onChange={(e) => setForm({ ...form, unidadVenta: e.target.value })}
                className="input-field"
              >
                <option value="unidad">Unidad</option>
                <option value="envase">Envase</option>
                <option value="caja">Caja</option>
                <option value="pack">Pack</option>
              </select>
            </Field>
            <Field label="Cant. por envase">
              <input
                type="number"
                min="1"
                value={form.cantidadPorEnvase}
                onChange={(e) => setForm({ ...form, cantidadPorEnvase: parseInt(e.target.value) || 1 })}
                className="input-field"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Proveedor" required>
              <select
                value={form.proveedorId}
                onChange={(e) => setForm({ ...form, proveedorId: parseInt(e.target.value) })}
                required
                className="input-field"
              >
                {proveedores.filter((p) => p.activo).map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
              </select>
            </Field>
            <Field label="Categoría" required>
              <select
                value={form.categoriaId}
                onChange={(e) => setForm({ ...form, categoriaId: parseInt(e.target.value) })}
                required
                className="input-field"
              >
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </Field>
          </div>

          {producto && (
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.activo}
                onChange={(e) => setForm({ ...form, activo: e.target.checked })}
                className="rounded"
              />
              Activo
            </label>
          )}
        </div>

        <div className="flex justify-end gap-3 px-5 py-4 border-t border-slate-200">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancelar
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ── Modal de actualización masiva ──
function ActualizacionMasivaModal({
  proveedores,
  categorias,
  onClose,
  onDone,
}: {
  proveedores: Proveedor[];
  categorias: Categoria[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [porcentaje, setPorcentaje] = useState(0);
  const [proveedorId, setProveedorId] = useState<number | undefined>();
  const [categoriaId, setCategoriaId] = useState<number | undefined>();
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (porcentaje === 0) return;
    setSaving(true);
    try {
      const result = await productosService.updatePreciosMasivo({ porcentaje, proveedorId, categoriaId });
      toast.success(`${result.productosActualizados} productos actualizados`);
      onDone();
      onClose();
    } catch {
      toast.error('Error al actualizar precios');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
            <TrendingUp size={20} />
            Actualización masiva de precios
          </h2>
          <button type="button" onClick={onClose} className="p-1 hover:bg-slate-100 rounded">
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4">
          <Field label="Porcentaje de aumento" required>
            <div className="relative">
              <input
                type="number"
                step="0.01"
                value={porcentaje}
                onChange={(e) => setPorcentaje(parseFloat(e.target.value) || 0)}
                required
                className="input-field pr-8"
                placeholder="Ej: 15 para +15%"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">%</span>
            </div>
          </Field>

          <Field label="Filtrar por proveedor (opcional)">
            <select
              value={proveedorId ?? ''}
              onChange={(e) => setProveedorId(e.target.value ? parseInt(e.target.value) : undefined)}
              className="input-field"
            >
              <option value="">Todos los proveedores</option>
              {proveedores.filter((p) => p.activo).map((p) => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </select>
          </Field>

          <Field label="Filtrar por categoría (opcional)">
            <select
              value={categoriaId ?? ''}
              onChange={(e) => setCategoriaId(e.target.value ? parseInt(e.target.value) : undefined)}
              className="input-field"
            >
              <option value="">Todas las categorías</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
          </Field>
        </div>

        <div className="flex justify-end gap-3 px-5 py-4 border-t border-slate-200">
          <button type="button" onClick={onClose} className="btn-secondary">Cancelar</button>
          <button type="submit" disabled={saving || porcentaje === 0} className="btn-primary">
            {saving ? 'Actualizando...' : 'Aplicar'}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">
        {label} {required && <span className="text-danger-500">*</span>}
      </label>
      {children}
    </div>
  );
}

// ── Página principal ──
export default function ProductosPage() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterProv, setFilterProv] = useState<number | ''>('');
  const [filterCat, setFilterCat] = useState<number | ''>('');
  const [modal, setModal] = useState<{ type: 'edit' | 'masiva'; producto?: Producto } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prods, provs, cats] = await Promise.all([
        productosService.getAll(),
        proveedoresService.getAll(),
        categoriasService.getAll(),
      ]);
      setProductos(prods);
      setProveedores(provs);
      setCategorias(cats);
    } catch {
      toast.error('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleDelete = async (id: number) => {
    if (!confirm('¿Dar de baja este producto?')) return;
    try {
      await productosService.delete(id);
      toast.success('Producto dado de baja');
      loadData();
    } catch {
      toast.error('Error al eliminar');
    }
  };

  const filtered = productos.filter((p) => {
    if (search && !p.descripcion.toLowerCase().includes(search.toLowerCase()) &&
        !(p.codigo && p.codigo.toLowerCase().includes(search.toLowerCase()))) return false;
    if (filterProv && p.proveedorId !== filterProv) return false;
    if (filterCat && p.categoriaId !== filterCat) return false;
    return true;
  });

  const formatPrice = (n: number) =>
    n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <Package size={22} />
          Lista de Precios
        </h1>
        <div className="flex gap-2">
          <button onClick={() => setModal({ type: 'masiva' })} className="btn-secondary text-sm flex items-center gap-1">
            <TrendingUp size={15} />
            <span className="hidden sm:inline">Actualizar precios</span>
          </button>
          <button onClick={() => setModal({ type: 'edit' })} className="btn-primary text-sm flex items-center gap-1">
            <Plus size={15} />
            <span className="hidden sm:inline">Nuevo producto</span>
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por descripción o código..."
              className="input-field pl-9"
            />
          </div>
          <div className="relative">
            <select
              value={filterProv}
              onChange={(e) => setFilterProv(e.target.value ? parseInt(e.target.value) : '')}
              className="input-field pr-8 appearance-none"
            >
              <option value="">Proveedor</option>
              {proveedores.filter((p) => p.activo).map((p) => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
          <div className="relative">
            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value ? parseInt(e.target.value) : '')}
              className="input-field pr-8 appearance-none"
            >
              <option value="">Categoría</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">Cargando...</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600 text-xs uppercase tracking-wider">
                <th className="px-4 py-3 font-semibold">Descripción</th>
                <th className="px-4 py-3 font-semibold hidden md:table-cell">Código</th>
                <th className="px-4 py-3 font-semibold">Proveedor</th>
                <th className="px-4 py-3 font-semibold hidden lg:table-cell">Categoría</th>
                <th className="px-4 py-3 font-semibold text-right">Precio</th>
                <th className="px-4 py-3 font-semibold hidden lg:table-cell">Unidad</th>
                <th className="px-4 py-3 font-semibold text-center w-20">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-400">No se encontraron productos</td></tr>
              ) : filtered.map((p) => (
                <tr key={p.id} className={`hover:bg-slate-50 transition-colors ${!p.activo ? 'opacity-50' : ''}`}>
                  <td className="px-4 py-3 font-medium text-slate-800 max-w-xs truncate">{p.descripcion}</td>
                  <td className="px-4 py-3 text-slate-500 hidden md:table-cell font-mono text-xs">{p.codigo || '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{p.proveedorNombre}</td>
                  <td className="px-4 py-3 text-slate-600 hidden lg:table-cell">{p.categoriaNombre}</td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-800">{formatPrice(p.precioUnitario)}</td>
                  <td className="px-4 py-3 text-slate-500 hidden lg:table-cell capitalize">{p.unidadVenta}{p.cantidadPorEnvase > 1 ? ` x${p.cantidadPorEnvase}` : ''}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center gap-1">
                      <button onClick={() => setModal({ type: 'edit', producto: p })} className="p-1.5 hover:bg-slate-100 rounded text-slate-500 hover:text-primary-600">
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => handleDelete(p.id)} className="p-1.5 hover:bg-red-50 rounded text-slate-500 hover:text-danger-500">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!loading && (
          <div className="px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
            {filtered.length} producto{filtered.length !== 1 ? 's' : ''}
          </div>
        )}
      </div>

      {/* Modales */}
      {modal?.type === 'edit' && (
        <ProductoModal
          producto={modal.producto ?? null}
          proveedores={proveedores}
          categorias={categorias}
          onClose={() => setModal(null)}
          onSaved={loadData}
        />
      )}
      {modal?.type === 'masiva' && (
        <ActualizacionMasivaModal
          proveedores={proveedores}
          categorias={categorias}
          onClose={() => setModal(null)}
          onDone={loadData}
        />
      )}
    </div>
  );
}
