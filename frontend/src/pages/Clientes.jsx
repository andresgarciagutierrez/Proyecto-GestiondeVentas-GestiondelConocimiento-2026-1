import { useEffect, useState } from 'react';
import { getClientes, createCliente, updateCliente, deleteCliente } from '../services/api';
import { useToast } from '../context/ToastContext';

const EMPTY = { nombre: '', telefono: '', email: '' };

// ── Expresiones regulares ──────────────────────────────────────
const REGEX = {
  nombre:   /^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s'.-]{2,80}$/,
  telefono: /^(\+?57)?[3][0-9]{9}$|^(\+?57)?[1-8][0-9]{6,7}$/,   // móvil o fijo Colombia
  email:    /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/,
};

const MSG = {
  nombre:   'Solo letras y espacios, 2–80 caracteres.',
  telefono: 'Teléfono colombiano válido (ej: 3001234567).',
  email:    'Correo electrónico inválido.',
};

function validate(form) {
  const errors = {};
  if (!form.nombre.trim())                        errors.nombre   = 'El nombre es obligatorio.';
  else if (!REGEX.nombre.test(form.nombre.trim())) errors.nombre  = MSG.nombre;
  if (form.telefono && !REGEX.telefono.test(form.telefono.replace(/\s/g, '')))
                                                   errors.telefono = MSG.telefono;
  if (form.email && !REGEX.email.test(form.email)) errors.email   = MSG.email;
  return errors;
}

function FieldError({ msg }) {
  if (!msg) return null;
  return <div className="field-error">⚠ {msg}</div>;
}

export default function Clientes() {
  const toast = useToast();
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [modal, setModal]       = useState(false);
  const [form, setForm]         = useState(EMPTY);
  const [errors, setErrors]     = useState({});
  const [touched, setTouched]   = useState({});
  const [editId, setEditId]     = useState(null);
  const [saving, setSaving]     = useState(false);

  const load = () => getClientes().then(r => setClientes(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(EMPTY); setErrors({}); setTouched({}); setEditId(null); setModal(true); };
  const openEdit   = (c) => {
    setForm({ nombre: c.nombre, telefono: c.telefono || '', email: c.email || '' });
    setErrors({}); setTouched({}); setEditId(c.id); setModal(true);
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
    const allTouched = { nombre: true, telefono: true, email: true };
    setTouched(allTouched);
    const e = validate(form);
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setSaving(true);
    try {
      if (editId) {
        await updateCliente(editId, form);
        toast('Cliente actualizado');
      } else {
        await createCliente(form);
        toast('Cliente creado');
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
    if (!confirm(`¿Eliminar a "${nombre}"?`)) return;
    try {
      await deleteCliente(id);
      toast('Cliente eliminado');
      load();
    } catch {
      toast('Error al eliminar', 'error');
    }
  };

  const filtered = clientes.filter(c =>
    c.nombre.toLowerCase().includes(search.toLowerCase()) ||
    (c.email || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="table-wrap">
        <div className="table-header">
          <span className="table-title">Clientes ({clientes.length})</span>
          <div style={{display:'flex', gap:10}}>
            <input className="search-input" placeholder="Buscar…" value={search} onChange={e => setSearch(e.target.value)}/>
            <button className="btn btn-primary" onClick={openCreate}>+ Nuevo</button>
          </div>
        </div>
        {loading ? <div className="loader">Cargando…</div> : (
          <table>
            <thead>
              <tr><th>#</th><th>Nombre</th><th>Teléfono</th><th>Email</th><th>Registro</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={6} className="empty">Sin clientes</td></tr>
                : filtered.map(c => (
                  <tr key={c.id}>
                    <td><span className="badge badge-blue">{c.id}</span></td>
                    <td style={{fontWeight:600}}>{c.nombre}</td>
                    <td style={{fontFamily:'var(--mono)', color:'var(--muted)'}}>{c.telefono || '—'}</td>
                    <td style={{color:'var(--muted)'}}>{c.email || '—'}</td>
                    <td style={{fontFamily:'var(--mono)', fontSize:'0.8rem', color:'var(--muted)'}}>
                      {new Date(c.fecha_registro).toLocaleDateString('es-CO')}
                    </td>
                    <td>
                      <div style={{display:'flex', gap:6}}>
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(c)}>✎ Editar</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id, c.nombre)}>✕</button>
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
            <div className="modal-title">{editId ? 'Editar Cliente' : 'Nuevo Cliente'}</div>

            <div className="form-group">
              <label>Nombre *</label>
              <input
                className={inputClass('nombre')}
                value={form.nombre}
                onChange={e => handleChange('nombre', e.target.value)}
                onBlur={() => handleBlur('nombre')}
                placeholder="Nombre completo"
              />
              <FieldError msg={errors.nombre}/>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Teléfono</label>
                <input
                  className={inputClass('telefono')}
                  value={form.telefono}
                  onChange={e => handleChange('telefono', e.target.value)}
                  onBlur={() => handleBlur('telefono')}
                  placeholder="3001234567"
                  inputMode="tel"
                />
                <FieldError msg={errors.telefono}/>
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  className={inputClass('email')}
                  value={form.email}
                  onChange={e => handleChange('email', e.target.value)}
                  onBlur={() => handleBlur('email')}
                  placeholder="correo@ejemplo.com"
                  type="email"
                  inputMode="email"
                />
                <FieldError msg={errors.email}/>
              </div>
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
