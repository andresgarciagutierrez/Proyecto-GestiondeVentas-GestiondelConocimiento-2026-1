import { useEffect, useState } from 'react';
import { getVentas, getClientes, getProductos } from '../services/api';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, CartesianGrid
} from 'recharts';

const fmt = (n) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0
  }).format(n);

export default function Dashboard() {
  const [ventas, setVentas]       = useState([]);
  const [clientes, setClientes]   = useState([]);
  const [productos, setProductos] = useState([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    Promise.all([getVentas(), getClientes(), getProductos()])
      .then(([v, c, p]) => {
        setVentas(v.data);
        setClientes(c.data);
        setProductos(p.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loader">Cargando dashboard…</div>;

  // ── KPIs ─────────────────────────────
  const totalVentas = ventas.reduce((s, v) => s + parseFloat(v.total || 0), 0);
  const stockBajo   = productos.filter(p => p.stock <= 5).length;
  const sinStock    = productos.filter(p => p.stock === 0).length;

  // ── Ventas por día ───────────────────
  const ventasPorDia = Object.entries(
    ventas.reduce((acc, v) => {
      const d = new Date(v.fecha).toLocaleDateString('es-CO', {
        month: 'short',
        day: 'numeric'
      });
      acc[d] = (acc[d] || 0) + parseFloat(v.total || 0);
      return acc;
    }, {})
  )
    .slice(-10)
    .map(([fecha, total]) => ({ fecha, total }));

  // ── Categorías ───────────────────────
  const catData = Object.entries(
    productos.reduce((acc, p) => {
      const cat = p.categoria || 'Sin categoría';
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {})
  ).map(([cat, qty]) => ({ cat, qty }));

  return (
    <div>

      {/* HEADER */}
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>Dashboard</div>
        <div style={{ fontSize: '0.8rem', color: 'var(--muted)', fontFamily: 'var(--mono)' }}>
          Vista general del sistema
        </div>
      </div>

      {/* KPIs */}
      <div className="stat-grid">
        <div className="stat-card" style={{ '--accent-color': 'var(--accent)' }}>
          <div className="stat-label">Ingresos</div>
          <div className="stat-value">{fmt(totalVentas)}</div>
          <div className="stat-sub">{ventas.length} ventas</div>
        </div>

        <div className="stat-card" style={{ '--accent-color': '#60a5fa' }}>
          <div className="stat-label">Clientes</div>
          <div className="stat-value">{clientes.length}</div>
          <div className="stat-sub">registrados</div>
        </div>

        <div className="stat-card" style={{ '--accent-color': 'var(--accent2)' }}>
          <div className="stat-label">Productos</div>
          <div className="stat-value">{productos.length}</div>
          <div className="stat-sub">{sinStock} sin stock</div>
        </div>

        <div
          className="stat-card"
          style={{
            '--accent-color': stockBajo > 0 ? 'var(--warn)' : 'var(--accent)'
          }}
        >
          <div className="stat-label">Stock bajo</div>
          <div className="stat-value">{stockBajo}</div>
          <div className="stat-sub">≤ 5 unidades</div>
        </div>
      </div>

      {/* CHARTS */}
      <div className="chart-grid">

        {/* Ventas */}
        <div className="chart-card">
          <h3>Ventas recientes</h3>

          {ventasPorDia.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={ventasPorDia}>
                <defs>
                  <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00e5a0" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00e5a0" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <XAxis
                  dataKey="fecha"
                  tick={{ fill: '#6b7785', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis hide />

                <Tooltip
                  contentStyle={{
                    background: '#161a1f',
                    border: '1px solid #252a31',
                    borderRadius: 6,
                    fontSize: 12
                  }}
                  formatter={(v) => fmt(v)}
                />

                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#00e5a0"
                  strokeWidth={2}
                  fill="url(#grad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty">Sin datos de ventas</div>
          )}
        </div>

        {/* Categorías */}
        <div className="chart-card">
          <h3>Productos por categoría</h3>

          {catData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={catData} barSize={26}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#252a31"
                  vertical={false}
                />

                <XAxis
                  dataKey="cat"
                  tick={{ fill: '#6b7785', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis hide />

                <Tooltip
                  contentStyle={{
                    background: '#161a1f',
                    border: '1px solid #252a31',
                    borderRadius: 6,
                    fontSize: 12
                  }}
                />

                <Bar
                  dataKey="qty"
                  fill="#ff6b35"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty">Sin productos</div>
          )}
        </div>

      </div>

      {/* ALERTAS */}
      {stockBajo > 0 && (
        <div className="table-wrap">
          <div className="table-header">
            <span className="table-title">⚠ Alertas de Stock</span>
            <span className="badge badge-warn">{stockBajo}</span>
          </div>

          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Stock</th>
                <th>Estado</th>
              </tr>
            </thead>

            <tbody>
              {productos
                .filter(p => p.stock <= 5)
                .map(p => (
                  <tr key={p.id}>
                    <td>{p.nombre}</td>

                    <td>
                      <span className="badge badge-blue">
                        {p.categoria || '—'}
                      </span>
                    </td>

                    <td>
                      <span className="badge badge-warn">
                        {p.stock}
                      </span>
                    </td>

                    <td>
                      <span className={`badge ${p.stock === 0 ? 'badge-red' : 'badge-warn'}`}>
                        {p.stock === 0 ? 'Sin stock' : 'Stock bajo'}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}