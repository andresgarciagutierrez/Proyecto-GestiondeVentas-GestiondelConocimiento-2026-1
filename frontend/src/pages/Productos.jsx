import { useEffect, useState } from 'react';
import { getProductos, createProducto, updateProducto, deleteProducto } from '../services/api';
import { useToast } from '../context/ToastContext';

const EMPTY = { nombre: '', precio: '', stock: '', categoria: '' };

const fmt = (n) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);

// ── Expresiones regulares ──────────────────────────────────────
const REGEX = {
  nombre:    /^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ0-9\s\-/().,']{2,100}$/,
  precio:    /^\d{1,12}(\.\d{1,2})?$/,                   // número positivo, max 2 decimales
  stock:     /^\d{1,6}$/,                                  // entero no negativo
  categoria: /^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ0-9\s\-/&]{1,60}$/, // opcional pero si se pone, debe ser válido
};

const MSG = {
  nombre:    'Nombre inválido (2–100 caracteres, sin caracteres especiales raros).',
  precio:    'Precio inválido. Ingresa un número positivo (ej: 15000 o 9.99).',
  stock:     'Stock inválido. Debe ser un número entero ≥ 0.',
  categoria: 'Categoría inválida (1–60 caracteres).',
};

function validate(form) {
  const errors = {};
  if (!form.nombre.trim())                             errors.nombre = 'El nombre es obligatorio.';
  else if (!REGEX.nombre.test(form.nombre.trim()))     errors.nombre = MSG.nombre;

  if (!String(form.precio).trim())                     errors.precio = 'El precio es obligatorio.';
  else if (!REGEX.precio.test(String(form.precio).trim()) || parseFloat(form.precio) <= 0)
                                                        errors.precio = MSG.precio;

  if (form.stock !== '' && !REGEX.stock.test(String(form.stock).trim()))
                                                        errors.stock = MSG.stock;

  if (form.categoria && !REGEX.categoria.test(form.categoria.trim()))
                                                        errors.categoria = MSG.categoria;
  return errors;
}

function FieldError({ msg }) {
  if (!msg) return null;
  return <div className="field-error">⚠ {msg}</div>;
}

export default function Productos() {
  const toast = useToast();
  const [productos, setProductos] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [modal, setModal]         = useState(false);
  const [form, setForm]           = useState(EMPTY);
  const [errors, setErrors]       = useState({});
  const [touched, setTouched]     = useState({});
  const [editId, setEditId]       = useState(null);
  const [saving, setSaving]       = useState(false);

  const load = () => getProductos().then(r => setProductos(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(EMPTY); setErrors({}); setTouched({}); setEditId(null); setModal(true); };
  const openEdit   = (p) => {
    setForm({ nombre: p.nombre, precio: p.precio, stock: p.stock, categoria: p.categoria || '' });
    setErrors({}); setTouched({}); setEditId(p.id); setModal(true);
  };
  const closeModal = () => setModal(false);

  const handleChange = (field, value) => {
    const next = { ...form, [field]: value };
    setForm(next);
    if (touched[field]) {
      const e = validate(next);
      setErrors(prev => ({ ...prev, [field]: e[field] }));
    }
  };

  const handleBlur = (field) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    const e = validate(form);
    setErrors(prev => ({ ...prev, [field]: e[field] }));
  };

  const inputClass = (field) => {
    if (!touched[field]) return '';
    return errors[field] ? 'invalid' : 'valid';
  };

  const handleSubmit = async () => {
    const allTouched = { nombre: true, precio: true, stock: true, categoria: true };
    setTouched(allTouched);
    const e = validate(form);
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setSaving(true);
    try {
      const data = { ...form, precio: parseFloat(form.precio), stock: parseInt(form.stock) || 0 };
      if (editId) {
        await updateProducto(editId, data);
        toast('Producto actualizado');
      } else {
        await createProducto(data);
        toast('Producto creado');
      }
      closeModal();
      load();
    } catch {
      toast('Error al guardar', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, nombre) => {
    if (!confirm(`¿Eliminar "${nombre}"?`)) return;
    try {
      await deleteProducto(id);
      toast('Producto eliminado');
      load();
    } catch {
      toast('Error al eliminar', 'error');
    }
  };

  const stockBadge = (s) => {
    if (s === 0) return <span className="badge badge-red">Sin stock</span>;
    if (s <= 5)  return <span className="badge badge-warn">{s} ⚠</span>;
    return <span className="badge badge-green">{s}</span>;
  };

  const filtered = productos.filter(p =>
    p.nombre.toLowerCase().includes(search.toLowerCase()) ||
    (p.categoria || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="table-wrap">
        <div className="table-header">
          <span className="table-title">Productos ({productos.length})</span>
          <div style={{display:'flex', gap:10}}>
            <input className="search-input" placeholder="Buscar…" value={search} onChange={e => setSearch(e.target.value)}/>
            <button className="btn btn-primary" onClick={openCreate}>+ Nuevo</button>
          </div>
        </div>
        {loading ? <div className="loader">Cargando…</div> : (
          <table>
            <thead>
              <tr><th>#</th><th>Nombre</th><th>Categoría</th><th>Precio</th><th>Stock</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={6} className="empty">Sin productos</td></tr>
                : filtered.map(p => (
                  <tr key={p.id}>
                    <td><span className="badge badge-blue">{p.id}</span></td>
                    <td style={{fontWeight:600}}>{p.nombre}</td>
                    <td><span className="badge badge-blue">{p.categoria || '—'}</span></td>
                    <td style={{fontFamily:'var(--mono)', color:'var(--accent)'}}>{fmt(p.precio)}</td>
                    <td>{stockBadge(p.stock)}</td>
                    <td>
                      <div style={{display:'flex', gap:6}}>
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(p)}>✎ Editar</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id, p.nombre)}>✕</button>
                      </div>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">{editId ? 'Editar Producto' : 'Nuevo Producto'}</div>

            <div className="form-group">
              <label>Nombre *</label>
              <input
                className={inputClass('nombre')}
                value={form.nombre}
                onChange={e => handleChange('nombre', e.target.value)}
                onBlur={() => handleBlur('nombre')}
                placeholder="Nombre del producto"
              />
              <FieldError msg={errors.nombre}/>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Precio *</label>
                <input
                  className={inputClass('precio')}
                  type="number"
                  value={form.precio}
                  onChange={e => handleChange('precio', e.target.value)}
                  onBlur={() => handleBlur('precio')}
                  placeholder="0"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                />
                <FieldError msg={errors.precio}/>
              </div>
              <div className="form-group">
                <label>Stock</label>
                <input
                  className={inputClass('stock')}
                  type="number"
                  value={form.stock}
                  onChange={e => handleChange('stock', e.target.value)}
                  onBlur={() => handleBlur('stock')}
                  placeholder="0"
                  min="0"
                  inputMode="numeric"
                />
                <FieldError msg={errors.stock}/>
              </div>
            </div>

            <div className="form-group">
              <label>Categoría</label>
              <input
                className={inputClass('categoria')}
                value={form.categoria}
                onChange={e => handleChange('categoria', e.target.value)}
                onBlur={() => handleBlur('categoria')}
                placeholder="Ej: Electrónica, Ropa…"
              />
              <FieldError msg={errors.categoria}/>
            </div>

            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={closeModal}>Cancelar</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                {saving ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
