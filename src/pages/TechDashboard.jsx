import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { getBuildingById } from '../data/buildings';
import { LOCATION_TYPES } from '../data/tools';
import TimeBadge from '../components/TimeBadge';
import TechReport from '../components/TechReport';
import { buildings } from '../data/buildings';
import { MapPin, Clock, CheckCircle, Car, Wrench, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

const STATUS_FLOW = ['assigned', 'transit', 'onsite', 'done'];

export default function TechDashboard() {
  const { user } = useAuth();
  const { claims, updateClaim, markArrived, releaseClaim, scheduleNextDay, tools, moveTool } = useApp();
  const [reportClaim, setReportClaim] = useState(null);
  const [selectedMyTool, setSelectedMyTool] = useState(null);
  const [moveToDest, setMoveToDest] = useState('');

  const myTools = tools.filter(t => t.location.type === LOCATION_TYPES.TECNICO && t.location.id === user.technicianId);

  const myClaims = claims.filter(
    c => c.technicianId === user.technicianId && c.status !== 'done'
  );
  const doneToday = claims.filter(
    c => c.technicianId === user.technicianId && c.status === 'done'
  );

  const handleTransit = (claim) => {
    updateClaim(claim.id, { status: 'transit' });
  };

  const handleArrived = (claim) => {
    markArrived(claim.id);
  };

  const handleRelease = (claim) => {
    if (window.confirm('¿Estás seguro de liberar este trabajo? Volverá a la lista de pendientes para que otro técnico pueda tomarlo.')) {
      releaseClaim(claim.id);
    }
  };

  const handleSchedule = (claim) => {
    if (window.confirm('¿Reagendar este trabajo para mañana? Volverá a la lista de pendientes.')) {
      scheduleNextDay(claim.id);
    }
  };

  return (
    <div className="app-main" style={{ maxWidth: 480, margin: '0 auto' }}>
      {/* Header */}
      <div className="tech-header">
        <div>
          <h1 className="page-title display">Hola, {user.name}</h1>
          <p className="text-secondary text-sm mt-1">
            {myClaims.length} reclamos activos
          </p>
        </div>
        <div className="tech-header-date text-muted text-sm">
          {new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </div>
      </div>

      {/* Tool Scroller */}
      {myTools.length > 0 && (
        <div className="mb-6">
          <div className="text-secondary text-xs uppercase font-bold mb-2 tracking-wide flex items-center justify-between">
            <span>📦 Mis Herramientas ({myTools.length})</span>
          </div>
          <div className="tools-scroller">
            {myTools.map(tool => (
              <div key={tool.id} className="tool-card" onClick={() => setSelectedMyTool(tool)} style={{ cursor: 'pointer' }}>
                <div className="tool-img">
                  <img src={tool.imageUrl} alt={tool.name} />
                  <div className="tool-status-dot" />
                </div>
                <div className="tool-name">{tool.name}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active claims */}
      {myClaims.length === 0 ? (
        <div className="tech-empty">
          <CheckCircle size={40} color="var(--green)" />
          <div className="tech-empty-title display">Sin reclamos pendientes</div>
          <p className="text-secondary text-sm">Esperá asignación del despacho</p>
        </div>
      ) : (
        <div className="tech-claims">
          {myClaims.map(claim => (
            <TechClaimCard
              key={claim.id}
              claim={claim}
              onTransit={() => handleTransit(claim)}
              onArrived={() => handleArrived(claim)}
              onRelease={() => handleRelease(claim)}
              onSchedule={() => handleSchedule(claim)}
              onReport={() => setReportClaim(claim)}
            />
          ))}
        </div>
      )}

      {/* Report modal */}
      {reportClaim && (
        <TechReport claim={reportClaim} onClose={() => setReportClaim(null)} />
      )}

      {/* Move Tool Modal */}
      {selectedMyTool && (
        <div className="modal-overlay" onClick={() => setSelectedMyTool(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">
              Mover Herramienta
              <button className="btn btn-ghost" style={{ padding: 4, minHeight: 'auto' }} onClick={() => setSelectedMyTool(null)}><X size={16} /></button>
            </div>
            <div className="flex gap-4 mb-4 items-center">
              <img src={selectedMyTool.imageUrl} alt={selectedMyTool.name} style={{ width: 60, height: 60, borderRadius: 8, objectFit: 'cover' }} />
              <div>
                <div style={{ fontWeight: 600 }}>{selectedMyTool.name}</div>
                <div className="text-secondary text-xs">{selectedMyTool.category === 'alto_valor' ? 'Alto Valor' : 'Repuesto'}</div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Seleccionar Destino</label>
              <select className="form-select form-select-large" value={moveToDest} onChange={e => setMoveToDest(e.target.value)}>
                <option value="">- Elegir nueva ubicación -</option>
                <option value="oficina">🏢 Devolver a Oficina / Taller</option>
                <optgroup label="Edificios Asignados">
                  {myClaims.map(c => {
                    const b = getBuildingById(c.buildingId);
                    return b && <option key={b.id} value={`edificio_${b.id}`}>📍 {b.name}</option>;
                  })}
                </optgroup>
                <optgroup label="Otros Edificios">
                  {buildings.filter(b => !myClaims.some(c => c.buildingId === b.id)).slice(0, 10).map(b => (
                    <option key={b.id} value={`edificio_${b.id}`}>📍 {b.name}</option>
                  ))}
                </optgroup>
              </select>
            </div>

            <button 
              className="btn btn-primary w-full btn-touch mt-2" 
              disabled={!moveToDest}
              onClick={() => {
                if (moveToDest === 'oficina') {
                  moveTool(selectedMyTool.id, LOCATION_TYPES.OFICINA, 'oficina', user.name);
                } else if (moveToDest.startsWith('edificio_')) {
                  const bId = moveToDest.replace('edificio_', '');
                  moveTool(selectedMyTool.id, LOCATION_TYPES.EDIFICIO, bId, user.name);
                }
                setSelectedMyTool(null);
                setMoveToDest('');
              }}
            >
              Confirmar Entrega / Traslado
            </button>
            <p className="text-muted text-xs mt-3 text-center">
              * El estado cambiará automáticamente en el sistema central.
            </p>
          </div>
        </div>
      )}

      <style>{`
        .tech-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          margin-bottom: 24px;
        }
        .tech-header-date { text-align: right; font-size: 0.8rem; line-height: 1.4; }
        .tech-claims { display: flex; flex-direction: column; gap: 12px; }
        .tech-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          padding: 60px 24px;
          text-align: center;
        }
        .tech-empty-title { font-size: 1.3rem; font-weight: 700; margin-top: 8px; }
        .tech-done-section {
          margin-top: 32px;
          padding-top: 24px;
          border-top: 1px solid var(--border);
        }
        .tech-done-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 14px;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          margin-bottom: 8px;
        }
        .tech-done-building { font-size: 0.85rem; font-weight: 600; }

        /* Tools */
        .tools-scroller {
          display: flex;
          gap: 12px;
          overflow-x: auto;
          padding-bottom: 8px;
        }
        .tool-card {
          flex: 0 0 100px;
          background: var(--bg-raised);
          border: 1px solid var(--border-light);
          border-radius: var(--radius-sm);
          padding: 6px;
          text-align: center;
        }
        .tool-img {
          width: 100%;
          aspect-ratio: 1;
          border-radius: 4px;
          overflow: hidden;
          margin-bottom: 6px;
        }
        .tool-img img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .tool-name {
          font-size: 0.7rem;
          font-weight: 600;
          color: var(--text-secondary);
          line-height: 1.2;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
          .tool-status-dot {
            position: absolute;
            bottom: 4px;
            right: 4px;
            width: 10px;
            height: 10px;
            border-radius: 50%;
            background: var(--green);
            border: 2px solid var(--bg-card);
          }
      `}</style>
    </div>
  );
}

function TechClaimCard({ claim, onTransit, onArrived, onRelease, onSchedule, onReport }) {
  const building = getBuildingById(claim.buildingId);
  const timeAgo = formatDistanceToNow(new Date(claim.createdAt), { addSuffix: true, locale: es });

  const canArrived = claim.status === 'assigned' || claim.status === 'transit';
  const canReport = claim.status === 'onsite';

  const handleArrivedWrapper = () => {
    // Simular Geofencing Validation sin bloqueo para la demo
    onArrived();
  };

  return (
    <>
      <div className={`tech-claim-card ${claim.priority === 'critical' ? 'tech-claim-critical' : ''}`}>
        {claim.priority === 'critical' && (
          <div className="tech-critical-bar">🚨 GENTE ENCERRADA — PRIORIDAD MÁXIMA</div>
        )}

        {/* Building */}
        <div className="tech-claim-head">
          <div>
            <div className="tech-claim-building">
              <MapPin size={13} />
              {building?.name}
            </div>
            <div className="text-xs text-muted" style={{ marginLeft: 17 }}>{building?.neighborhood}</div>
          </div>
          <TimeBadge status={claim.status} showLabel />
        </div>

        {/* Problem */}
        <div className="tech-claim-problem">{claim.problem}</div>
        <div className="tech-claim-unit">{claim.unit}</div>

        {claim.notes && (
          <div className="tech-claim-notes">{claim.notes}</div>
        )}

        {/* Times */}
        <div className="tech-claim-time">
          <Clock size={12} />
          Asignado {timeAgo}
        </div>

        {/* Action buttons */}
        <div className="tech-claim-actions">
          {claim.status === 'assigned' && (
            <button className="btn btn-touch w-full" style={{ background: 'var(--blue-dim)', color: 'var(--blue)', border: '1px solid rgba(59,130,246,0.3)' }} onClick={onTransit}>
              <Car size={18} /> EN TRÁNSITO
            </button>
          )}
          {canArrived && (
            <button className="btn btn-touch w-full btn-primary" onClick={handleArrivedWrapper}>
              <CheckCircle size={18} /> LLEGUÉ
            </button>
          )}
          {canReport && (
            <div className="flex flex-col gap-2 w-full">
              <button className="btn btn-touch w-full btn-primary" onClick={onReport}>
                <CheckCircle size={18} /> CERRAR SERVICIO
              </button>
            </div>
          )}
          {claim.status === 'onsite' && (
            <button className="btn btn-touch w-full btn-ghost border" style={{ color: 'var(--red)' }} onClick={onRelease}>
              <X size={18} /> LIBERAR (VOLVER A PENDIENTES)
            </button>
          )}
          <button className="btn btn-touch w-full btn-ghost border" style={{ color: 'var(--text-secondary)' }} onClick={onSchedule}>
            <Clock size={18} /> REAGENDAR PARA MAÑANA
          </button>
        </div>
      </div>

      <style>{`
        .tech-claim-card {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: 18px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .tech-claim-critical {
          border-color: rgba(239,68,68,0.5);
          box-shadow: 0 0 24px rgba(239,68,68,0.2);
        }
        .tech-critical-bar {
          background: var(--red-dim);
          border: 1px solid rgba(239,68,68,0.4);
          border-radius: var(--radius-sm);
          color: var(--red);
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          font-family: var(--font-display);
          padding: 6px 12px;
          text-transform: uppercase;
          animation: pulse-badge 1.2s ease-in-out infinite;
        }
        .tech-claim-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 8px;
        }
        .tech-claim-building {
          display: flex;
          align-items: center;
          gap: 5px;
          font-weight: 700;
          font-size: 0.95rem;
          color: var(--text-primary);
        }
        .tech-claim-problem {
          font-family: var(--font-display);
          font-size: 1.3rem;
          font-weight: 800;
          color: var(--amber);
          letter-spacing: 0.02em;
          line-height: 1.2;
        }
        .tech-claim-unit {
          font-size: 0.8rem;
          color: var(--text-secondary);
          font-weight: 500;
        }
        .tech-claim-notes {
          background: var(--bg-input);
          border-radius: var(--radius-sm);
          border-left: 3px solid var(--border-light);
          padding: 8px 12px;
          font-size: 0.85rem;
          color: var(--text-secondary);
          line-height: 1.5;
        }
        .tech-claim-time {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.75rem;
          color: var(--text-muted);
          font-family: var(--font-display);
          letter-spacing: 0.03em;
        }
        .tech-claim-actions {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-top: 4px;
        }
      `}</style>
    </>
  );
}
