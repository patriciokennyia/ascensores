import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation, NavLink } from 'react-router-dom';
import { ROLES } from '../context/AuthContext';
import { LayoutGrid, Smartphone, History, FileText, Layers, BarChart2, Package } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return null;

  const isAdmin = user.role === ROLES.SUPER_ADMIN || user.role === ROLES.ADMIN;
  const isTech = user.role === ROLES.TECH;

  const adminLinks = [
    { to: '/admin', label: 'Tablero', icon: LayoutGrid },
    { to: '/historial', label: 'Historial', icon: History },
    { to: '/rendimiento', label: 'Rendimiento', icon: BarChart2 },
    { to: '/facturacion', label: 'Facturación', icon: FileText },
    { to: '/mantenimiento', label: 'Mantenimiento', icon: Layers },
    { to: '/stock', label: 'Stock', icon: Package },
    { to: '/presupuestos', label: 'Presupuestos', icon: FileText },
  ];

  const techLinks = [
    { to: '/tecnico', label: 'Mi Agenda', icon: Smartphone },
  ];

  const links = isAdmin ? adminLinks : techLinks;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <div className="navbar-brand" onClick={() => navigate(isAdmin ? '/admin' : '/tecnico')}>
          <div className="brand-logo">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="2" width="5" height="20" rx="1"/>
              <rect x="9" y="6" width="5" height="16" rx="1"/>
              <rect x="16" y="10" width="6" height="12" rx="1"/>
            </svg>
          </div>
          <span className="brand-name display">Ascensores</span>
        </div>

        <div className="navbar-links">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={15} />
              {label}
            </NavLink>
          ))}
        </div>

        <div className="navbar-user">
          <div className="user-chip" style={{ '--color': user.color }}>
            <span className="user-avatar">{user.avatar}</span>
            <span className="user-name">{user.name}</span>
          </div>
          <button className="btn btn-ghost" style={{ padding: '8px 14px', minHeight: 36, fontSize: '0.8rem' }} onClick={handleLogout}>
            Salir
          </button>
        </div>
      </div>

      <style>{`
        .navbar {
          position: fixed;
          top: 0; left: 0; right: 0;
          z-index: 100;
          background: rgba(255,255,255,0.92);
          border-bottom: 1px solid var(--border);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          box-shadow: 0 1px 0 var(--border), 0 2px 16px rgba(0,0,0,0.06);
        }
        .navbar-inner {
          max-width: 1400px;
          margin: 0 auto;
          padding: 0 24px;
          height: 64px;
          display: flex;
          align-items: center;
          gap: 24px;
        }
        .navbar-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          flex-shrink: 0;
        }
        .brand-logo {
          width: 36px;
          height: 36px;
          background: var(--amber-dim);
          border: 1px solid rgba(245,158,11,0.3);
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--amber);
        }
        .brand-name {
          font-size: 1.3rem;
          font-weight: 900;
          letter-spacing: 0.1em;
          color: var(--amber);
        }
        .brand-sub {
          font-size: 0.7rem;
          color: var(--text-muted);
          letter-spacing: 0.08em;
          font-weight: 500;
          text-transform: uppercase;
        }
        .navbar-links {
          display: flex;
          align-items: center;
          gap: 4px;
          flex: 1;
        }
        .nav-link {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 7px 14px;
          border-radius: 8px;
          font-size: 0.85rem;
          font-weight: 500;
          color: var(--text-secondary);
          transition: var(--transition);
          cursor: pointer;
          border: none;
          background: none;
          font-family: var(--font-body);
          text-decoration: none;
        }
        .nav-link:hover { background: var(--bg-raised); color: var(--text-primary); }
        .nav-link.active { background: var(--amber-dim); color: var(--amber); }
        .navbar-user {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }
        .user-chip {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--bg-raised);
          border: 1px solid var(--border-light);
          border-radius: 20px;
          padding: 4px 12px 4px 4px;
        }
        .user-avatar {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: color-mix(in srgb, var(--color) 20%, transparent);
          border: 1px solid color-mix(in srgb, var(--color) 40%, transparent);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.65rem;
          font-weight: 700;
          color: var(--color);
        }
        .user-name {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--text-primary);
        }
        @media (max-width: 640px) {
          .navbar-inner { padding: 0 12px; height: 56px; gap: 10px; }
          .brand-sub { display: none; }
          .navbar-links { gap: 2px; overflow-x: auto; -webkit-overflow-scrolling: touch; flex-wrap: nowrap; white-space: nowrap; }
          .navbar-links::-webkit-scrollbar { display: none; }
          .nav-link { padding: 6px 10px; font-size: 0.78rem; flex-shrink: 0; }
          .navbar-user { gap: 6px; }
          .user-chip { padding: 4px 8px 4px 4px; }
          .user-name { display: none; }
        }
      `}</style>
    </nav>
  );
}
