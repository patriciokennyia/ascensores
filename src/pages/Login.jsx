import React, { useEffect, useRef, useState } from 'react';
import { useAuth, USERS, ROLES } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { clearAll, exportAll, importAll } from '../lib/storage';

const DEMO_PASSWORD = 'demo1234';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const passwordRef = useRef(null);

  const [pendingUser, setPendingUser] = useState(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (pendingUser) passwordRef.current?.focus();
  }, [pendingUser]);

  const handleReset = () => {
    if (window.confirm('?Reiniciar todos los datos de la demo? Se perder?n los cambios locales.')) {
      clearAll();
      window.location.reload();
    }
  };

  const handleExport = () => {
    const snapshot = exportAll();
    if (!snapshot) return;
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `drp-demo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportClick = () => fileRef.current?.click();

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      if (!window.confirm('Importar este backup reemplazar? los datos locales actuales. ?Continuar?')) return;
      const ok = importAll(payload);
      if (!ok) {
        window.alert('El archivo no es un backup v?lido de DRP.');
        return;
      }
      window.location.reload();
    } catch {
      window.alert('No se pudo leer el archivo.');
    }
  };

  const handleLogin = (user) => {
    setPassword('');
    setError('');
    setPendingUser(user);
  };

  const closeModal = () => {
    if (submitting) return;
    setPendingUser(null);
    setPassword('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pendingUser || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await login(pendingUser, password);
      if (pendingUser.role === ROLES.TECH) navigate('/tecnico');
      else navigate('/admin');
    } catch (err) {
      setError(err?.message || 'No se pudo iniciar sesión');
      setSubmitting(false);
    }
  };

  const admins = USERS.filter(u => u.role !== ROLES.TECH);
  const techs = USERS.filter(u => u.role === ROLES.TECH);

  return (
    <div className="login-page">
      <div className="login-bg" />
      <div className="login-content">
        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="2" width="5" height="20" rx="1"/>
              <rect x="9" y="6" width="5" height="16" rx="1"/>
              <rect x="16" y="10" width="6" height="12" rx="1"/>
            </svg>
          </div>
          <div>
            <div className="login-logo-name display">DRP</div>
            <div className="login-logo-sub">Plataforma de Servicio Técnico</div>
          </div>
        </div>

        <div className="login-tagline">
          <h1 className="display">Seleccioná tu perfil</h1>
          <p>Demo funcional — clic para ingresar</p>
        </div>

        {/* Admin Users */}
        <div className="login-section-label">Administración</div>
        <div className="login-cards">
          {admins.map(user => (
            <button key={user.id} className="login-card" onClick={() => handleLogin(user)} style={{ '--user-color': user.color }}>
              <div className="login-card-avatar">{user.avatar}</div>
              <div className="login-card-info">
                <div className="login-card-name">{user.name}</div>
                <div className="login-card-desc">{user.description}</div>
              </div>
              <div className="login-card-arrow">→</div>
            </button>
          ))}
        </div>

        {/* Tech Users */}
        <div className="login-section-label mt-4">Técnicos</div>
        <div className="login-cards">
          {techs.map(user => (
            <button key={user.id} className="login-card login-card-tech" onClick={() => handleLogin(user)} style={{ '--user-color': user.color }}>
              <div className="login-card-avatar">{user.avatar}</div>
              <div className="login-card-info">
                <div className="login-card-name">{user.name}</div>
                <div className="login-card-desc">{user.description}</div>
              </div>
              <div className="login-card-arrow">→</div>
            </button>
          ))}
        </div>

        <div className="login-footer">
          Demo MVP v1.0 · Datos simulados · © 2024 DRP Ascensores
          <div className="login-footer-actions">
            <button type="button" className="login-reset" onClick={handleExport}>
              Exportar backup
            </button>
            <button type="button" className="login-reset" onClick={handleImportClick}>
              Importar backup
            </button>
            <button type="button" className="login-reset" onClick={handleReset}>
              Reiniciar datos de demo
            </button>
          </div>
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={handleImport} style={{ display: 'none' }} />
        </div>
      </div>

      {pendingUser && (
        <div className="login-modal-backdrop" onClick={closeModal}>
          <form className="login-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
            <div className="login-modal-user" style={{ '--user-color': pendingUser.color }}>
              <div className="login-card-avatar">{pendingUser.avatar}</div>
              <div>
                <div className="login-card-name">{pendingUser.name}</div>
                <div className="login-card-desc">{pendingUser.description}</div>
              </div>
            </div>
            <label className="login-modal-label" htmlFor="login-password">Contraseña</label>
            <input
              id="login-password"
              ref={passwordRef}
              type="password"
              className="login-modal-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingresá tu contraseña"
              autoComplete="current-password"
            />
            {error && <div className="login-modal-error">{error}</div>}
            <div className="login-modal-actions">
              <button type="button" className="login-modal-cancel" onClick={closeModal} disabled={submitting}>
                Cancelar
              </button>
              <button type="submit" className="login-modal-submit" disabled={submitting}>
                {submitting ? 'Ingresando…' : 'Ingresar'}
              </button>
            </div>
            <div className="login-modal-hint">Contraseña demo: <code>{DEMO_PASSWORD}</code></div>
          </form>
        </div>
      )}

      <style>{`
        .login-page {
          min-height: 100dvh;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
          padding: 24px;
        }
        .login-bg {
          position: fixed;
          inset: 0;
          background:
            radial-gradient(ellipse 80% 60% at 50% -10%, rgba(245,158,11,0.15) 0%, transparent 60%),
            radial-gradient(ellipse 40% 40% at 100% 100%, rgba(245,158,11,0.05) 0%, transparent 60%);
          pointer-events: none;
        }
        .login-content {
          width: 100%;
          max-width: 480px;
          position: relative;
          z-index: 1;
        }
        .login-logo {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 40px;
        }
        .login-logo-icon {
          width: 60px;
          height: 60px;
          background: var(--amber-dim);
          border: 1px solid rgba(245,158,11,0.3);
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--amber);
        }
        .login-logo-name {
          font-size: 1.8rem;
          font-weight: 900;
          letter-spacing: 0.04em;
          color: var(--amber);
          line-height: 1;
          font-family: var(--font-display);
        }
        .login-logo-sub {
          font-size: 0.75rem;
          color: var(--text-muted);
          letter-spacing: 0.06em;
          font-weight: 500;
          text-transform: uppercase;
          margin-top: 4px;
        }
        .login-tagline h1 {
          font-size: 1.8rem;
          font-weight: 800;
          margin-bottom: 6px;
          letter-spacing: 0.02em;
        }
        .login-tagline p {
          color: var(--text-muted);
          font-size: 0.9rem;
          margin-bottom: 28px;
        }
        .login-section-label {
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--text-muted);
          font-family: var(--font-display);
          margin-bottom: 10px;
        }
        .login-cards { display: flex; flex-direction: column; gap: 8px; }
        .login-card {
          display: flex;
          align-items: center;
          gap: 14px;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: 14px 18px;
          cursor: pointer;
          text-align: left;
          transition: var(--transition);
          font-family: var(--font-body);
          width: 100%;
          position: relative;
          overflow: hidden;
        }
        .login-card::before {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 3px;
          background: var(--user-color);
          opacity: 0;
          transition: opacity 0.2s;
        }
        .login-card:hover {
          border-color: var(--border-light);
          background: var(--bg-raised);
          transform: translateX(4px);
        }
        .login-card:hover::before { opacity: 1; }
        .login-card-avatar {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: color-mix(in srgb, var(--user-color) 15%, transparent);
          border: 1px solid color-mix(in srgb, var(--user-color) 30%, transparent);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--user-color);
          flex-shrink: 0;
        }
        .login-card-info { flex: 1; }
        .login-card-name {
          font-weight: 700;
          font-size: 1rem;
          color: var(--text-primary);
          font-family: var(--font-display);
          letter-spacing: 0.02em;
        }
        .login-card-desc {
          font-size: 0.8rem;
          color: var(--text-muted);
          margin-top: 2px;
        }
        .login-card-arrow {
          color: var(--text-muted);
          font-size: 1.1rem;
          transition: var(--transition);
        }
        .login-card:hover .login-card-arrow { color: var(--user-color); transform: translateX(4px); }
        .login-card-tech .login-card-name { font-size: 0.95rem; }
        .login-footer {
          text-align: center;
          color: var(--text-muted);
          font-size: 0.72rem;
          margin-top: 32px;
          letter-spacing: 0.04em;
        }
        .login-footer-actions { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin-top: 10px; }
        .login-reset {
          display: inline-block;
          padding: 6px 12px;
          background: none;
          border: 1px dashed var(--border-light);
          border-radius: var(--radius-sm);
          color: var(--text-muted);
          font-size: 0.72rem;
          cursor: pointer;
          transition: var(--transition);
        }
        .login-reset:hover {
          color: var(--red);
          border-color: var(--red);
        }
        .login-modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.55);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          z-index: 50;
        }
        .login-modal {
          width: 100%;
          max-width: 360px;
          background: var(--bg-card);
          border: 1px solid var(--border-light);
          border-radius: var(--radius-lg);
          padding: 22px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
        }
        .login-modal-user {
          display: flex;
          align-items: center;
          gap: 12px;
          padding-bottom: 12px;
          border-bottom: 1px solid var(--border);
        }
        .login-modal-label {
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--text-muted);
          font-family: var(--font-display);
        }
        .login-modal-input {
          background: var(--bg-raised);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          padding: 10px 12px;
          color: var(--text-primary);
          font-size: 0.95rem;
          font-family: var(--font-body);
          outline: none;
        }
        .login-modal-input:focus { border-color: var(--amber); }
        .login-modal-error {
          color: var(--red);
          font-size: 0.8rem;
        }
        .login-modal-actions {
          display: flex;
          gap: 8px;
          justify-content: flex-end;
          margin-top: 4px;
        }
        .login-modal-cancel,
        .login-modal-submit {
          padding: 9px 16px;
          border-radius: var(--radius-sm);
          font-size: 0.85rem;
          font-weight: 600;
          font-family: var(--font-body);
          cursor: pointer;
          transition: var(--transition);
        }
        .login-modal-cancel {
          background: none;
          border: 1px solid var(--border-light);
          color: var(--text-muted);
        }
        .login-modal-cancel:hover { color: var(--text-primary); }
        .login-modal-submit {
          background: var(--amber);
          border: 1px solid var(--amber);
          color: #1a1208;
        }
        .login-modal-submit:disabled,
        .login-modal-cancel:disabled { opacity: 0.6; cursor: not-allowed; }
        .login-modal-hint {
          font-size: 0.72rem;
          color: var(--text-muted);
          text-align: center;
        }
        .login-modal-hint code {
          color: var(--amber);
          font-family: var(--font-mono, monospace);
        }
      `}</style>
    </div>
  );
}
