import React, { useState } from 'react';
import KanbanBoard from '../components/KanbanBoard';
import ClaimForm from '../components/ClaimForm';
import { useApp } from '../context/AppContext';
import { useAuth, ROLES } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Plus, Activity } from 'lucide-react';
import { getBuildingById } from '../data/buildings';
import TimeBadge from '../components/TimeBadge';
import TechReport from '../components/TechReport';

export default function AdminDashboard() {
  const { claims } = useApp();
  const { user } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [showReport, setShowReport] = useState(false);
  const [showOtrosModal, setShowOtrosModal] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 640);
  const [showMobileSimplified, setShowMobileSimplified] = useState(user?.name === 'ADMIN' && window.innerWidth < 640);
  const navigate = useNavigate();

  // Mobile detection
  React.useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 640;
      setIsMobile(mobile);
      // Si volvemos a tamaño móvil y es ADMIN, mostrar landing si no se había cerrado explícitamente
      if (mobile && user?.name === 'ADMIN') {
        setShowMobileSimplified(true);
      } else if (!mobile) {
        setShowMobileSimplified(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [user]);

  const pending = claims.filter(c => c.status === 'pending').length;
  const active = claims.filter(c => ['assigned','transit','onsite'].includes(c.status)).length;
  const done = claims.filter(c => c.status === 'done').length;

  const handleCardClick = (claim) => {
    setSelectedClaim(claim);
  };

  return (
    <div className="app-main">
      
      {showMobileSimplified && user?.name === 'ADMIN' && (
        <div className="mobile-admin-landing fade-in">
          <div className="flex flex-col h-full">
            <button 
              className="btn btn-touch btn-primary w-full shadow-lg"
              style={{ minHeight: 140, fontSize: '1.6rem', borderRadius: 'var(--radius-xl)', marginBottom: 20 }}
              onClick={() => setShowForm(true)}
            >
              <Plus size={36} /> Nuevo Reclamo
            </button>
            
            <button 
              className="btn btn-touch w-full shadow"
              style={{ minHeight: 100, fontSize: '1.4rem', borderRadius: 'var(--radius-xl)', marginBottom: 20, background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
              onClick={() => setShowOtrosModal(true)}
            >
              Otros
            </button>

            <div className="divider" />
            
            <button 
              className="btn btn-touch btn-ghost w-full"
              style={{ minHeight: 80, fontSize: '1.2rem', borderRadius: 'var(--radius-lg)' }}
              onClick={() => setShowMobileSimplified(false)}
            >
              <Activity size={24} /> Tablero
            </button>

            <div className="mt-auto text-center p-4">
              <h1 className="page-title display" style={{ fontSize: '1.5rem' }}>Panel ADMIN</h1>
              <p className="text-secondary text-sm">Acceso rápido</p>
            </div>
          </div>

          <style>{`
            .mobile-admin-landing {
              position: fixed;
              inset: 0;
              background: var(--bg);
              z-index: 50;
              padding: 24px;
              padding-top: 100px; /* Debajo de la navbar */
            }
          `}</style>
        </div>
      )}

      {/* Botón flotante para móvil (siempre visible cuando no está la landing) */}
      {!showMobileSimplified && isMobile && (
        <div className="mobile-fixed-action">
          <button className="btn btn-primary w-full shadow-lg" onClick={() => setShowForm(true)}>
             <Plus size={20} /> Nuevo Reclamo
          </button>
          <style>{`
            .mobile-fixed-action {
              position: fixed;
              top: 80px;
              left: 0;
              right: 0;
              padding: 12px;
              z-index: 45;
              background: var(--bg);
              border-bottom: 1px solid var(--border);
            }
          `}</style>
        </div>
      )}

      {/* Header */}
      <div className="section-header mb-6" style={{ position: 'relative', zIndex: 10 }}>
        <div>
          <h1 className="page-title display">Tablero de Despacho</h1>
          <p className="text-secondary text-sm mt-2">
            <Activity size={12} style={{display:'inline',marginRight:4}}/>
            {pending} pendientes · {active} en campo
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', zIndex: 11, position: 'relative' }}>
          <button 
            className="btn btn-secondary hide-mobile" 
            onClick={() => setShowOtrosModal(true)}
          >
             Otros
          </button>
          <button 
            className="btn btn-primary" 
            onClick={() => setShowForm(true)}
          >
            <Plus size={16} /> Nuevo Reclamo
          </button>
        </div>
      </div>

      {/* Kanban */}
      <KanbanBoard onCardClick={handleCardClick} />

      {/* Claim Form Modal */}
      {showForm && <ClaimForm onClose={() => setShowForm(false)} />}

      {/* Claim Detail Modal */}
      {selectedClaim && !showReport && (
        <ClaimDetailModal
          claim={selectedClaim}
          onClose={() => setSelectedClaim(null)}
          onOpenReport={() => setShowReport(true)}
        />
      )}

      {/* Tech Report (available from admin view too) */}
      {selectedClaim && showReport && (
        <TechReport
          claim={selectedClaim}
          onClose={() => { setShowReport(false); setSelectedClaim(null); }}
        />
      )}

      {/* Otros Modal */}
      {showOtrosModal && (
        <div className="modal-overlay" onClick={() => setShowOtrosModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">Otros Menús</div>
            
            <button 
              className="btn btn-touch w-full shadow mb-6"
              style={{ minHeight: 80, fontSize: '1.2rem', borderRadius: 'var(--radius-lg)', background: 'var(--amber-dim)', color: 'var(--amber)', border: '1px solid rgba(245,158,11,0.3)' }}
              onClick={() => { setShowOtrosModal(false); navigate('/stock'); }}
            >
              📦 Stock y Herramientas (NUEVO)
            </button>

            <div className="text-secondary mb-4" style={{ fontSize: '0.9rem' }}>
              Los siguientes módulos están en desarrollo:
            </div>
            <ul className="text-secondary mb-6" style={{ fontSize: '0.9rem', lineHeight: '1.6', paddingLeft: '1.5rem', listStyleType: 'disc' }}>
              <li>Informes de Ingenieros</li>
              <li>Pedidos de presupuestos o informes de administradores</li>
              <li>Tareas pendientes administrativas</li>
            </ul>
            <div className="flex gap-3 mt-4">
              <button className="btn btn-primary w-full" onClick={() => setShowOtrosModal(false)}>
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ClaimDetailModal({ claim, onClose, onOpenReport }) {
  const building = getBuildingById(claim.buildingId);

  const formatTime = (iso) => iso ? new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) : '—';
  const diffMin = (a, b) => a && b ? Math.round((new Date(b) - new Date(a)) / 60000) : null;

  const transitMin = diffMin(claim.timestamps.assigned, claim.timestamps.arrived);
  const execMin = diffMin(claim.timestamps.arrived, claim.timestamps.left);

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-title">
          <div>
            <div>{building?.name}</div>
            <div style={{ fontSize: '0.85rem', fontWeight: 400, color: 'var(--text-muted)', marginTop: 2 }}>
              {claim.problem} · {claim.unit}
            </div>
          </div>
          <TimeBadge status={claim.status} showLabel />
        </div>

        {claim.notes && (
          <div className="detail-notes">{claim.notes}</div>
        )}

        {/* Timestamps */}
        <div className="detail-times">
          <div className="detail-time-row">
            <span>Creado</span>
            <span>{formatTime(claim.createdAt)}</span>
          </div>
          <div className="detail-time-row">
            <span>Asignado</span>
            <span>{formatTime(claim.timestamps.assigned)}</span>
          </div>
          <div className="detail-time-row">
            <span>Llegó</span>
            <span>{formatTime(claim.timestamps.arrived)}</span>
          </div>
          <div className="detail-time-row">
            <span>Salió</span>
            <span>{formatTime(claim.timestamps.left)}</span>
          </div>
          {transitMin !== null && (
            <div className="detail-time-row highlight">
              <span>⏱ Traslado</span>
              <span>{transitMin} min</span>
            </div>
          )}
          {execMin !== null && (
            <div className="detail-time-row highlight">
              <span>🔧 Ejecución</span>
              <span>{execMin} min</span>
            </div>
          )}
        </div>

        {/* Report */}
        {claim.report && (
          <div className="detail-report">
            <div className="form-label mb-2">Trabajo realizado</div>
            <div className="detail-report-fault">{claim.report.fault}</div>
            {claim.report.notes && <p className="text-secondary text-sm mt-2">{claim.report.notes}</p>}
            {claim.report.noSignatureReason && (
              <div className="detail-nosign">Sin firma: {claim.report.noSignatureReason}</div>
            )}
          </div>
        )}

        {/* Remito */}
        {claim.remito && (
          <div className="detail-remito">
            📄 Remito {claim.remito.number} · {claim.remito.billed ? '✅ Facturado' : '⏳ Pendiente'}
          </div>
        )}

        <div className="flex gap-3 mt-4">
          <button className="btn btn-ghost w-full" onClick={onClose}>Cerrar</button>
          {['assigned','transit','onsite'].includes(claim.status) && (
            <button className="btn btn-primary w-full" onClick={onOpenReport}>
              Cargar Reporte
            </button>
          )}
        </div>
      </div>

      <style>{`
        .detail-notes {
          background: var(--bg-input);
          border-radius: var(--radius);
          padding: 12px;
          color: var(--text-secondary);
          font-size: 0.9rem;
          margin-bottom: 16px;
          border-left: 3px solid var(--amber);
        }
        .detail-times {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 16px;
          background: var(--bg-raised);
          border-radius: var(--radius);
          padding: 14px;
        }
        .detail-time-row {
          display: flex;
          justify-content: space-between;
          font-size: 0.85rem;
          color: var(--text-secondary);
        }
        .detail-time-row.highlight {
          font-weight: 700;
          color: var(--amber);
          border-top: 1px solid var(--border);
          padding-top: 6px;
          margin-top: 2px;
        }
        .detail-report {
          background: var(--bg-raised);
          border-radius: var(--radius);
          padding: 14px;
          margin-bottom: 12px;
        }
        .detail-report-fault {
          font-weight: 600;
          font-size: 0.95rem;
          color: var(--text-primary);
        }
        .detail-nosign {
          font-size: 0.8rem;
          color: var(--text-muted);
          margin-top: 8px;
          font-style: italic;
        }
        .detail-remito {
          background: var(--green-dim);
          border: 1px solid rgba(34,197,94,0.2);
          border-radius: var(--radius);
          padding: 10px 14px;
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--green);
          margin-bottom: 8px;
        }
      `}</style>
    </div>
  );
}
