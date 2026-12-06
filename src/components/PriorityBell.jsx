import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { usePersistentState } from '../hooks/usePersistentState';
import { getBuildingById } from '../data/buildings';

export default function PriorityBell({ claims }) {
  const [dismissed, setDismissed] = usePersistentState('dismissedAlerts', []);
  const criticals = claims.filter(
    c => c.priority === 'critical' && c.status !== 'done' && !dismissed.includes(c.id)
  );

  if (criticals.length === 0) return null;

  return (
    <div className="priority-bell-container">
      {criticals.map(claim => (
        <div key={claim.id} className="priority-alert">
          <div className="priority-alert-icon">
            <AlertTriangle size={20} />
          </div>
          <div className="priority-alert-content">
            <div className="priority-alert-title">🚨 ALARMA CRÍTICA</div>
            <div className="priority-alert-body">
              <strong>GENTE ENCERRADA</strong> — {getBuildingById(claim.buildingId)?.name || claim.buildingId}
            </div>
          </div>
          <button
            className="priority-alert-close"
            onClick={() => setDismissed(prev => [...prev, claim.id])}
          >
            <X size={16} />
          </button>
        </div>
      ))}

      <style>{`
        .priority-bell-container {
          position: fixed;
          top: 20px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 9999;
          display: flex;
          flex-direction: column;
          gap: 12px;
          width: 100%;
          max-width: 420px;
          pointer-events: none;
          padding: 0 20px;
        }
        .priority-alert {
          pointer-events: auto;
          display: flex;
          align-items: center;
          gap: 12px;
          background: rgba(20, 10, 10, 0.98);
          border: 2px solid var(--red);
          border-radius: 16px;
          padding: 16px 20px;
          box-shadow: 0 10px 40px rgba(239, 68, 68, 0.4), 0 0 0 1px rgba(239,68,68,0.2);
          animation: alarm-pop 0.4s cubic-bezier(0.17, 0.89, 0.32, 1.27), priority-glow 2s infinite;
          backdrop-filter: blur(12px);
        }
        @keyframes alarm-pop {
          0% { transform: scale(0.8) translateY(-20px); opacity: 0; }
          100% { transform: scale(1) translateY(0); opacity: 1; }
        }
        .priority-alert-icon {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: rgba(239,68,68,0.2);
          border: 1px solid rgba(239,68,68,0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--red);
          flex-shrink: 0;
          animation: icon-pulse 1s ease-in-out infinite;
        }
        .priority-alert-title {
          font-size: 0.75rem;
          font-weight: 800;
          letter-spacing: 0.1em;
          color: var(--red);
          text-transform: uppercase;
          font-family: var(--font-display);
        }
        .priority-alert-body {
          font-size: 0.95rem;
          color: white;
          margin-top: 2px;
          font-weight: 500;
        }
        .priority-alert-content { flex: 1; }
        .priority-alert-close {
          color: rgba(255,255,255,0.5);
          cursor: pointer;
          padding: 8px;
          border-radius: 8px;
          transition: var(--transition);
          flex-shrink: 0;
        }
        .priority-alert-close:hover { color: white; background: rgba(255,255,255,0.1); }
        @keyframes priority-glow {
          0%, 100% { box-shadow: 0 10px 40px rgba(239, 68, 68, 0.4); border-color: var(--red); }
          50% { box-shadow: 0 10px 60px rgba(239, 68, 68, 0.6); border-color: #ff4d4d; }
        }
        @keyframes icon-pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.15); }
        }
      `}</style>
    </div>
  );
}
