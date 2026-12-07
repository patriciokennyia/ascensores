import React, { useState } from 'react';
import { buildings } from '../data/buildings';
import { Search, Layers, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

const MONTHS = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const CURRENT_MONTH = new Date().getMonth();
const CURRENT_YEAR = new Date().getFullYear();

// Datos derivados de forma determinística (demo sin backend)
const ENGINEERS = ['Ing. Roberto M.', 'Ing. Laura P.', 'Ing. Carlos T.'];
const fmtMonth = (d) => `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

function getReviewDates(buildingId) {
  const n = parseInt(buildingId.replace('b', ''), 10) || 0;
  const offset = n % 6;
  const last = new Date(CURRENT_YEAR, CURRENT_MONTH - offset, 1);
  const next = new Date(last.getFullYear(), last.getMonth() + 6, 1);
  return { last, next };
}

export default function MaintenanceDashboard() {
  const { getLastInspection, addInspection } = useApp();
  const [view, setView] = useState('monthly'); // 'monthly' or 'safety'
  const [search, setSearch] = useState('');
  const [certData, setCertData] = useState(null);

  const filtered = buildings.filter(b =>
    b.name.toLowerCase().includes(search.toLowerCase()) ||
    b.neighborhood.toLowerCase().includes(search.toLowerCase())
  );

  const getReviewInfo = (b) => {
    const persisted = getLastInspection(b.id);
    const fallback = getReviewDates(b.id);
    const n = parseInt(b.id.replace('b', ''), 10) || 0;
    const last = persisted ? new Date(persisted.date) : fallback.last;
    const next = persisted
      ? new Date(last.getFullYear(), last.getMonth() + 6, last.getDate())
      : fallback.next;
    return {
      last,
      next,
      status: next <= new Date() ? 'due' : 'ok',
      engineer: persisted?.engineer || ENGINEERS[n % ENGINEERS.length],
      certificate: persisted?.certificate || null,
    };
  };

  const handleInspect = (b) => {
    if (!window.confirm(`¿Registrar la revisión semestral de ${b.name}?`)) return;
    const record = addInspection(b.id);
    const date = new Date(record.date);
    setCertData({
      building: b,
      date,
      next: new Date(date.getFullYear(), date.getMonth() + 6, date.getDate()),
      engineer: record.engineer,
      certificate: record.certificate,
    });
  };

  const openCertificate = (b) => {
    const info = getReviewInfo(b);
    setCertData({
      building: b,
      date: info.last,
      next: info.next,
      engineer: info.engineer,
      certificate: info.certificate,
    });
  };

  const dueCount = buildings.filter(b => getReviewInfo(b).status === 'due').length;

  return (
    <div className="app-main">
      <div className="section-header mb-6">
        <div>
          <h1 className="page-title display">Mantenimiento y Seguridad</h1>
          <p className="text-secondary text-sm mt-2">Control de abonos mensuales e inspecciones de ingeniería.</p>
        </div>
        <div className="view-switcher">
          <button 
            className={`view-btn ${view === 'monthly' ? 'active' : ''}`}
            onClick={() => setView('monthly')}
          >
            <Layers size={14} /> Abono Mensual
          </button>
          <button 
            className={`view-btn ${view === 'safety' ? 'active' : ''}`}
            onClick={() => setView('safety')}
          >
            <ShieldCheck size={14} /> Revisiones de Seguridad
          </button>
        </div>
      </div>

      <div className="maintenance-alerts mb-6">
        {view === 'safety' && dueCount > 0 && (
          <div className="alert-banner alert-warning fade-in">
            <AlertCircle size={18} />
            <div>
              <div className="font-bold">Revisiones Semestrales Pendientes</div>
              <div className="text-xs opacity-80">Hay edificios que cumplieron el ciclo de 6 meses y requieren inspección de ingeniería.</div>
            </div>
          </div>
        )}
      </div>

      <div className="form-group mb-6" style={{ maxWidth: 400, position: 'relative' }}>
        <Search size={15} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
        <input
          className="form-input"
          style={{ paddingLeft: 40 }}
          placeholder="Buscar edificio..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {view === 'monthly' ? (
        <div className="maintenance-grid-wrap fade-in">
          <table className="maint-table">
            <thead>
              <tr>
                <th className="maint-th-building">Edificio</th>
                {MONTHS.map((m, i) => (
                  <th key={m} className={`maint-th-month ${i === CURRENT_MONTH ? 'current' : ''}`}>{m}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 25).map(b => (
                <tr key={b.id} className="maint-row">
                  <td className="maint-building-info">
                    <div className="font-bold text-sm">{b.name}</div>
                    <div className="text-xs text-muted">Abono: Mensual</div>
                  </td>
                  {MONTHS.map((m, i) => {
                    const isDone = i < CURRENT_MONTH;
                    const isCurrent = i === CURRENT_MONTH;
                    return (
                      <td key={m} className={`maint-cell ${isDone ? 'done' : isCurrent ? 'current' : ''}`}>
                        {isDone && <CheckCircle2 size={12} />}
                        {isCurrent && <span className="maint-dot" />}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="safety-grid-wrap fade-in">
          <div className="grid-3">
            {filtered.slice(0, 15).map(b => {
              const info = getReviewInfo(b);
              const status = info.status;
              return (
                <div key={b.id} className={`safety-card ${status === 'due' ? 'due' : ''}`}>
                  <div className="flex justify-between items-start mb-3">
                    <div className="building-mini-info">
                      <div className="font-bold">{b.name}</div>
                      <div className="text-xs opacity-60">{b.neighborhood}</div>
                    </div>
                    {status === 'due' ? (
                      <span className="badge badge-critical">PROGRAMAR</span>
                    ) : (
                      <span className="badge badge-done">AL DÍA</span>
                    )}
                  </div>
                  
                  <div className="safety-details text-xs space-y-2">
                    <div className="flex justify-between border-b pb-1">
                      <span>Última Rev. Ingeniería:</span>
                      <span className="font-bold">{fmtMonth(info.last)}</span>
                    </div>
                    <div className="flex justify-between border-b pb-1">
                      <span>Vencimiento:</span>
                      <span className="font-bold text-red">{fmtMonth(info.next)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Ingeniero Resp.:</span>
                      <span>{info.engineer}</span>
                    </div>
                  </div>
                  
                  {status === 'due' ? (
                    <button className="btn w-full mt-4 btn-sm btn-primary" onClick={() => handleInspect(b)}>
                      Iniciar Revisión Semestral
                    </button>
                  ) : info.certificate ? (
                    <button className="btn w-full mt-4 btn-sm btn-ghost border" onClick={() => openCertificate(b)}>
                      Ver Certificado Digital
                    </button>
                  ) : (
                    <button className="btn w-full mt-4 btn-sm btn-ghost border" onClick={() => handleInspect(b)}>
                      Registrar Revisión
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {certData && (
        <div className="modal-overlay" onClick={() => setCertData(null)}>
          <div className="modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div className="modal-title mb-4">Certificado de Revisión</div>
            <div className="font-bold">{certData.building.name}</div>
            <div className="text-xs text-muted mb-4">{certData.building.neighborhood}</div>
            <div className="safety-details text-xs space-y-2 mb-4">
              <div className="flex justify-between border-b pb-1">
                <span>Certificado N°</span>
                <span className="font-bold">{certData.certificate}</span>
              </div>
              <div className="flex justify-between border-b pb-1">
                <span>Fecha</span>
                <span className="font-bold">{fmtMonth(certData.date)}</span>
              </div>
              <div className="flex justify-between border-b pb-1">
                <span>Próximo vencimiento</span>
                <span className="font-bold">{fmtMonth(certData.next)}</span>
              </div>
              <div className="flex justify-between">
                <span>Ingeniero</span>
                <span>{certData.engineer}</span>
              </div>
            </div>
            <button className="btn btn-primary w-full" onClick={() => setCertData(null)}>Cerrar</button>
          </div>
        </div>
      )}

      <style>{`
        .view-switcher {
          display: flex;
          background: var(--bg-input);
          padding: 4px;
          border-radius: 10px;
          border: 1px solid var(--border);
        }
        .view-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          border-radius: 8px;
          font-size: 0.8rem;
          font-weight: 700;
          color: var(--text-secondary);
          background: transparent;
          border: none;
          cursor: pointer;
          transition: var(--transition);
        }
        .view-btn.active {
          background: white;
          color: var(--amber);
          box-shadow: var(--shadow-sm);
        }
        @media (max-width: 768px) {
          .view-switcher { width: 100%; }
          .view-btn { flex: 1; justify-content: center; }
        }
        
        .alert-banner {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 20px;
          border-radius: var(--radius-lg);
          margin-bottom: 12px;
        }
        .alert-warning {
          background: var(--red-dim);
          border: 1px solid var(--red);
          color: var(--red);
        }

        .maint-table {
          width: 100%;
          border-collapse: collapse;
          background: white;
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          overflow: hidden;
        }
        .maint-table th {
          padding: 12px;
          font-size: 0.65rem;
          font-weight: 900;
          text-transform: uppercase;
          color: var(--text-muted);
          background: var(--bg-raised);
          border-bottom: 1px solid var(--border);
          text-align: center;
        }
        .maint-th-building { text-align: left !important; padding-left: 20px !important; }
        .maint-row { border-bottom: 1px solid var(--border); }
        .maint-building-info { padding: 12px 20px; }
        .maint-cell { text-align: center; width: 40px; border-left: 1px solid var(--border-light); }
        .maint-cell.done { color: var(--green); }
        .maint-cell.current { background: var(--amber-dim); }
        .maint-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--amber); display: inline-block; }

        .safety-card {
          background: white;
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: 20px;
          transition: var(--transition);
        }
        .safety-card.due {
          border-color: var(--red);
          box-shadow: 0 4px 20px var(--red-dim);
          transform: translateY(-4px);
        }
        .safety-details {
          background: var(--bg-raised);
          padding: 12px;
          border-radius: 8px;
        }
      `}</style>
    </div>
  );
}
