import { useState } from 'react';
import { ToastProvider } from './context/ToastContext';
import Dashboard from './pages/Dashboard';
import Clientes  from './pages/Clientes';
import Productos from './pages/Productos';
import Ventas    from './pages/Ventas';

const PAGES = [
  { id: 'dashboard', label: 'Dashboard',  icon: '⬛', section: 'GENERAL' },
  { id: 'clientes',  label: 'Clientes',   icon: '👤', section: 'MÓDULOS' },
  { id: 'productos', label: 'Productos',  icon: '📦', section: null },
  { id: 'ventas',    label: 'Ventas',     icon: '💳', section: null },
];

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  clientes:  'Gestión de Clientes',
  productos: 'Gestión de Productos',
  ventas:    'Registro de Ventas',
};

export default function App() {
  const [page, setPage]           = useState('dashboard');
  const [sidebarOpen, setSidebar] = useState(false);

  const navigate = (id) => {
    setPage(id);
    setSidebar(false);
  };

  const renderPage = () => {
    switch(page) {
      case 'dashboard': return <Dashboard/>;
      case 'clientes':  return <Clientes/>;
      case 'productos': return <Productos/>;
      case 'ventas':    return <Ventas/>;
      default:          return <Dashboard/>;
    }
  };

  return (
    <ToastProvider>
      <div className="app">

        {/* Overlay (mobile) */}
        <div
          className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
          onClick={() => setSidebar(false)}
        />

        <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
          <div className="sidebar-logo">Smart<span>Flow</span></div>
          {PAGES.map((p) => (
            <div key={p.id}>
              {p.section && <div className="sidebar-section">{p.section}</div>}
              <div
                className={`nav-item ${page === p.id ? 'active' : ''}`}
                onClick={() => navigate(p.id)}
              >
                <span className="nav-icon">{p.icon}</span>
                {p.label}
              </div>
            </div>
          ))}
          <div style={{flex:1}}/>
          <div style={{padding:'0 24px', fontSize:'0.7rem', fontFamily:'var(--mono)', color:'var(--muted)'}}>
            SmartFlow MiPYME v1.0<br/>
            <span style={{color:'var(--border)'}}>API: localhost:3000</span>
          </div>
        </aside>

        <div className="main">
          <div className="topbar">
            <button
              className="mobile-nav-toggle"
              onClick={() => setSidebar(o => !o)}
              aria-label="Abrir menú"
            >
              {sidebarOpen ? '✕' : '☰'}
            </button>

            <h1>{PAGE_TITLES[page]}</h1>
            <div style={{fontFamily:'var(--mono)', fontSize:'0.75rem', color:'var(--muted)'}}>
              {new Date().toLocaleDateString('es-CO', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}
            </div>
          </div>
          <div className="content">
            {renderPage()}
          </div>
        </div>

      </div>
    </ToastProvider>
  );
}
