import { useEffect, useState } from 'react';
import { getVentas, getVentaDetalle, createVenta, getClientes, getProductos } from '../services/api';
import { useToast } from '../context/ToastContext';

const fmt = (n) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);

const REGEX = {
  cantidad: /^[1-9]\d{0,4}$/,
};

function validateItems(items, productos) {
  return items.map(item => {
    const e = {};
    const producto = productos.find(p => p.id === parseInt(item.producto_id));

    if (!item.producto_id) {
      e.producto_id = 'Selecciona un producto.';
    }

    if (!item.cantidad || !REGEX.cantidad.test(String(item.cantidad))) {
      e.cantidad = 'Cantidad: entero ≥ 1.';
    } else if (producto && parseInt(item.cantidad) > producto.stock) {
      e.cantidad = `Stock insuficiente. Disponible: ${producto.stock}`;
    }

    return e;
  });
}

function FieldError({ msg }) {
  if (!msg) return null;
  return <div className="field-error" style={{marginTop:2}}>⚠ {msg}</div>;
}

export default function Ventas() {
  const toast = useToast();
  const [ventas, setVentas]       = useState([]);
  const [clientes, setClientes]   = useState([]);
  const [productos, setProductos] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [detalle, setDetalle]     = useState(null);
  const [showForm, setShowForm]   = useState(false);
  const [saving, setSaving]       = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // form state
  const [clienteId, setClienteId]   = useState('');
  const [clienteErr, setClienteErr] = useState('');
  const [items, setItems]           = useState([{ producto_id: '', cantidad: 1 }]);
  const [itemErrors, setItemErrors] = useState([{}]);

  const load = () =>
    Promise.all([getVentas(), getClientes(), getProductos()])
      .then(([v, c, p]) => { setVentas(v.data); setClientes(c.data); setProductos(p.data); })
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const resetForm = () => {
    setClienteId(''); setClienteErr('');
    setItems([{ producto_id: '', cantidad: 1 }]);
    setItemErrors([{}]);
    setSubmitted(false);
  };

  const openForm  = () => { resetForm(); setShowForm(true); };
  const closeForm = () => { setShowForm(false); resetForm(); };

  const verDetalle = async (id) => {
    try {
      const r = await getVentaDetalle(id);
      setDetalle(r.data);
    } catch { toast('Error al cargar detalle', 'error'); }
  };

  const addItem = () => {
    setItems([...items, { producto_id: '', cantidad: 1 }]);
    setItemErrors([...itemErrors, {}]);
  };

  const removeItem = (i) => {
    setItems(items.filter((_, idx) => idx !== i));
    setItemErrors(itemErrors.filter((_, idx) => idx !== i));
  };

  const updateItem = (i, field, val) => {
    const copy = [...items];
    copy[i] = { ...copy[i], [field]: val };
    setItems(copy);

    if (submitted) {
      const errs = validateItems(copy, productos);
      setItemErrors(errs);
    }
  };

  const calcPreview = () => items.reduce((sum, item) => {
    const p = productos.find(x => x.id === parseInt(item.producto_id));
    if (!p || !item.cantidad) return sum;
    return sum + p.precio * parseInt(item.cantidad);
  }, 0);

  const handleVenta = async () => {
    setSubmitted(true);

    // Validate cliente
    let hasErr = false;
    if (!clienteId) { setClienteErr('Selecciona un cliente.'); hasErr = true; }
    else             setClienteErr('');

    // Validate items
    const errs = validateItems(items, productos);
    setItemErrors(errs);
    if (errs.some(e => Object.keys(e).length > 0)) hasErr = true;

    if (hasErr) return;

    const validos = items.filter(i => i.producto_id && parseInt(i.cantidad) > 0);
    setSaving(true);
    try {
      await createVenta({
        cliente_id: parseInt(clienteId),
        productos: validos.map(i => ({ producto_id: parseInt(i.producto_id), cantidad: parseInt(i.cantidad) }))
      });
      toast('Venta registrada');
      closeForm();
      load();
    } catch (e) {
      toast(e.response?.data?.error || 'Error al registrar venta', 'error');
    } finally { setSaving(false); }
  };

  const selectStyle = {
    flex: 2,
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', padding: '9px 12px',
    color: 'var(--text)', fontFamily: 'var(--font)', fontSize: '0.88rem', outline: 'none',
  };
  const qtyStyle = {
    flex: '0 0 72px',
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', padding: '9px 12px',
    color: 'var(--text)', fontFamily: 'var(--mono)', fontSize: '0.88rem', outline: 'none',
  };

  return (
    <div>
      <div className="table-wrap">
        <div className="table-header">
          <span className="table-title">Ventas ({ventas.length})</span>
          <button className="btn btn-primary" onClick={openForm}>+ Nueva Venta</button>
        </div>
        {loading ? <div className="loader">Cargando…</div> : (
          <table>
            <thead>
              <tr><th>#</th><th>Fecha</th><th>Cliente</th><th>Total</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {ventas.length === 0
                ? <tr><td colSpan={5} className="empty">Sin ventas registradas</td></tr>
                : ventas.map(v => (
                  <tr key={v.id}>
                    <td><span className="badge badge-blue">{v.id}</span></td>
                    <td style={{fontFamily:'var(--mono)', fontSize:'0.82rem', color:'var(--muted)'}}>
                      {new Date(v.fecha).toLocaleString('es-CO', {dateStyle:'short', timeStyle:'short'})}
                    </td>
                    <td><span className="badge badge-green">Cliente #{v.cliente_id}</span></td>
                    <td style={{fontFamily:'var(--mono)', color:'var(--accent)', fontWeight:700}}>{fmt(v.total)}</td>
                    <td>
                      <button className="btn btn-ghost btn-sm" onClick={() => verDetalle(v.id)}>Ver detalle</button>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        )}
      </div>

      {/* DETALLE MODAL */}
      {detalle && (
        <div className="modal-overlay" onClick={() => setDetalle(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">Venta #{detalle.id}</div>
            <div style={{marginBottom:16, color:'var(--muted)', fontSize:'0.85rem', fontFamily:'var(--mono)'}}>
              <div>Cliente: <strong style={{color:'var(--text)'}}>{detalle.cliente}</strong></div>
              <div>Fecha: {new Date(detalle.fecha).toLocaleString('es-CO')}</div>
            </div>
            <div style={{marginBottom:8, fontSize:'0.78rem', color:'var(--muted)', fontFamily:'var(--mono)', textTransform:'uppercase', letterSpacing:'1px'}}>Productos</div>
            {detalle.productos.map((p, i) => (
              <div key={i} className="detalle-producto-row">
                <span>{p.nombre} × {p.cantidad}</span>
                <span style={{fontFamily:'var(--mono)', color:'var(--accent)'}}>{fmt(p.subtotal)}</span>
              </div>
            ))}
            <div className="detalle-total">
              <span>Total</span>
              <span style={{fontFamily:'var(--mono)', color:'var(--accent)'}}>{fmt(detalle.total)}</span>
            </div>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setDetalle(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* NUEVA VENTA MODAL */}
      {showForm && (
        <div className="modal-overlay" onClick={closeForm}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">Registrar Venta</div>

            <div className="form-group">
              <label>Cliente *</label>
              <select
                className={submitted ? (clienteErr ? 'invalid' : 'valid') : ''}
                value={clienteId}
                onChange={e => { setClienteId(e.target.value); if (submitted) setClienteErr(e.target.value ? '' : 'Selecciona un cliente.'); }}
              >
                <option value="">Seleccionar cliente…</option>
                {clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
              <FieldError msg={clienteErr}/>
            </div>

            <div style={{marginBottom:8, fontSize:'0.78rem', color:'var(--muted)', fontFamily:'var(--mono)', textTransform:'uppercase', letterSpacing:'1px'}}>
              Productos
            </div>

            {items.map((item, i) => (
              <div key={i} style={{marginBottom: itemErrors[i] && Object.keys(itemErrors[i]).length ? 4 : 8}}>
                <div className="item-row">
                  <select
                    style={{
                      ...selectStyle,
                      borderColor: submitted && itemErrors[i]?.producto_id
                        ? 'var(--danger)'
                        : submitted && !itemErrors[i]?.producto_id
                        ? 'var(--accent)' : 'var(--border)'
                    }}
                    value={item.producto_id}
                    onChange={e => updateItem(i, 'producto_id', e.target.value)}
                  >
                    <option value="">Producto…</option>
                    {productos.filter(p => p.stock > 0).map(p => (
                      <option key={p.id} value={p.id}>{p.nombre} (Stock: {p.stock})</option>
                    ))}
                  </select>
                  <input
                    type="number" min="1" max={productos?.stock || 1} value={item.cantidad}
                    onChange={e => updateItem(i, 'cantidad', e.target.value)}
                    inputMode="numeric"
                    style={{
                      ...qtyStyle,
                      borderColor: submitted && itemErrors[i]?.cantidad
                        ? 'var(--danger)'
                        : submitted && !itemErrors[i]?.cantidad
                        ? 'var(--accent)' : 'var(--border)'
                    }}
                  />
                  {items.length > 1 && (
                    <button className="btn btn-danger btn-icon btn-sm" onClick={() => removeItem(i)}>✕</button>
                  )}
                </div>
                {submitted && (itemErrors[i]?.producto_id || itemErrors[i]?.cantidad) && (
                  <div style={{paddingLeft: 2}}>
                    <FieldError msg={itemErrors[i]?.producto_id}/>
                    <FieldError msg={itemErrors[i]?.cantidad}/>
                  </div>
                )}
              </div>
            ))}

            <button className="btn btn-ghost btn-sm" onClick={addItem} style={{marginTop:4}}>
              + Agregar producto
            </button>

            {calcPreview() > 0 && (
              <div style={{marginTop:16, padding:'12px 14px', background:'rgba(0,229,160,0.06)', border:'1px solid rgba(0,229,160,0.2)', borderRadius:'var(--radius)', display:'flex', justifyContent:'space-between', fontFamily:'var(--mono)', fontSize:'0.9rem'}}>
                <span style={{color:'var(--muted)'}}>Total estimado</span>
                <strong style={{color:'var(--accent)'}}>{fmt(calcPreview())}</strong>
              </div>
            )}

            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={closeForm}>Cancelar</button>
              <button className="btn btn-primary" onClick={handleVenta} disabled={saving}>
                {saving ? 'Registrando…' : 'Confirmar Venta'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
