import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { getBuildingById } from '../data/buildings';
import { getTechById } from '../data/technicians';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { DollarSign, CheckCircle, AlertCircle, Printer } from 'lucide-react';
import PrintDocument from '../components/PrintDocument';

export default function PendingBilling() {
  const { claims, markBilled } = useApp();
  const [billingAmounts, setBillingAmounts] = useState({});
  const [printClaim, setPrintClaim] = useState(null);

  const pendingRemitos = claims.filter(c => c.remito && !c.remito.billed);
  const billedRemitos = claims.filter(c => c.remito && c.remito.billed);

  const totalPending = pendingRemitos.length;
  const totalBilled = billedRemitos.reduce((sum, c) => sum + (c.remito.amount || 0), 0);

  const handleBill = (claim) => {
    const amount = parseFloat(billingAmounts[claim.id]) || 0;
    markBilled(claim.id, amount);
    setBillingAmounts(prev => { const n = {...prev}; delete n[claim.id]; return n; });
  };

  const fmt = (iso) => iso ? format(new Date(iso), "dd/MM/yy HH:mm", { locale: es }) : '—';

  return (
    <div className="app-main">
      {/* Header */}
      <div className="section-header mb-6">
        <div>
          <h1 className="page-title display">Control de Facturación</h1>
          <p className="text-secondary text-sm mt-2">Remitos pendientes de facturación</p>
        </div>
      </div>

      {/* Stats */}
      <div className="billing-stats">
        <div className="billing-stat billing-stat-warn">
          <AlertCircle size={20} />
          <div>
            <div className="billing-stat-value">{totalPending}</div>
            <div className="billing-stat-label">Pendientes</div>
          </div>
        </div>
        <div className="billing-stat billing-stat-ok">
          <CheckCircle size={20} />
          <div>
            <div className="billing-stat-value">{billedRemitos.length}</div>
            <div className="billing-stat-label">Facturados</div>
          </div>
        </div>
        <div className="billing-stat billing-stat-money">
          <DollarSign size={20} />
          <div>
            <div className="billing-stat-value">${totalBilled.toLocaleString('es-AR')}</div>
            <div className="billing-stat-label">Facturado total</div>
          </div>
        </div>
      </div>

      {/* Pending */}
      <div className="section-title mb-3">⏳ Pendientes de Facturación</div>

      {pendingRemitos.length === 0 ? (
        <div className="billing-all-done">
          <CheckCircle size={32} color="var(--green)" />
          <div className="billing-all-done-title display">¡Todo facturado!</div>
          <p className="text-secondary text-sm">No hay remitos pendientes</p>
        </div>
      ) : (
        <div className="billing-list mb-6">
          {pendingRemitos.map(claim => {
            const building = getBuildingById(claim.buildingId);
            const tech = getTechById(claim.technicianId);
            return (
              <div key={claim.id} className="billing-row">
                <div className="billing-row-left">
                  <div className="billing-remito-num">{claim.remito.number}</div>
                  <div className="billing-building">{building?.name}</div>
                  <div className="billing-meta">
                    <span>{claim.problem}</span>
                    <span>·</span>
                    <span>{claim.unit}</span>
                    {tech && <><span>·</span><span>{tech.name}</span></>}
                    <span>·</span>
                    <span className="text-muted">{fmt(claim.remito.generatedAt)}</span>
                  </div>
                  {claim.report?.noSignatureReason && (
                    <span className="billing-nosign">Sin firma: {claim.report.noSignatureReason}</span>
                  )}
                </div>
                <div className="billing-row-right">
                  <div className="billing-amount-row">
                    <span className="billing-$ text-muted">$</span>
                    <input
                      type="number"
                      className="form-input billing-amount-input"
                      placeholder="Monto"
                      value={billingAmounts[claim.id] || ''}
                      onChange={e => setBillingAmounts(prev => ({ ...prev, [claim.id]: e.target.value }))}
                    />
                  </div>
                  <button
                    className="btn btn-success"
                    onClick={() => handleBill(claim)}
                    style={{ fontSize: '0.82rem' }}
                  >
                    <CheckCircle size={14} /> Marcar como facturado
                  </button>
                  <button
                    className="btn btn-ghost border"
                    onClick={() => setPrintClaim(claim)}
                    style={{ fontSize: '0.82rem' }}
                  >
                    <Printer size={14} /> Imprimir remito
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Billed */}
      {billedRemitos.length > 0 && (
        <>
          <div className="section-title mb-3">✅ Facturados</div>
          <div className="billing-done-table">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Remito</th>
                  <th>Edificio</th>
                  <th>Problema</th>
                  <th>Técnico</th>
                  <th>Fecha</th>
                  <th>Monto</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {billedRemitos.map(claim => {
                  const building = getBuildingById(claim.buildingId);
                  const tech = getTechById(claim.technicianId);
                  return (
                    <tr key={claim.id} className="history-row">
                      <td className="history-date">{claim.remito.number}</td>
                      <td className="history-problem">{building?.name}</td>
                      <td className="text-secondary text-sm">{claim.problem}</td>
                      <td className="text-secondary text-sm">{tech?.name || '—'}</td>
                      <td className="history-date">{fmt(claim.remito.generatedAt)}</td>
                      <td>
                        {claim.remito.amount
                          ? <span className="history-time">${claim.remito.amount.toLocaleString('es-AR')}</span>
                          : <span className="text-muted">—</span>
                        }
                      </td>
                      <td>
                        <button
                          className="btn btn-ghost border"
                          style={{ padding: '6px 10px' }}
                          onClick={() => setPrintClaim(claim)}
                          title="Imprimir remito"
                        >
                          <Printer size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {printClaim && (
        <PrintDocument
          type="remito"
          claim={printClaim}
          onClose={() => setPrintClaim(null)}
        />
      )}

      <style>{`
        .billing-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-bottom: 28px;
        }
        @media (max-width: 640px) {
          .billing-stats { grid-template-columns: 1fr; }
        }
        .billing-stat {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 18px 20px;
          border-radius: var(--radius-lg);
          border: 1px solid;
        }
        .billing-stat-warn { background: var(--yellow-dim); border-color: rgba(234,179,8,0.3); color: var(--yellow); }
        .billing-stat-ok   { background: var(--green-dim);  border-color: rgba(34,197,94,0.3);  color: var(--green); }
        .billing-stat-money{ background: var(--amber-dim);  border-color: rgba(245,158,11,0.3); color: var(--amber); }
        .billing-stat-value { font-family: var(--font-display); font-size: 1.8rem; font-weight: 900; line-height: 1; }
        .billing-stat-label { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase; opacity: 0.8; margin-top: 2px; }

        .billing-list { display: flex; flex-direction: column; gap: 10px; }
        .billing-row {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 16px;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-left: 3px solid var(--amber);
          border-radius: var(--radius-lg);
          padding: 16px 20px;
          flex-wrap: wrap;
        }
        .billing-row-left { flex: 1; min-width: 200px; }
        .billing-row-right { display: flex; flex-direction: column; gap: 8px; align-items: flex-end; }
        @media (max-width: 640px) {
          .billing-row { padding: 14px; }
          .billing-row-left { min-width: 0; width: 100%; }
          .billing-row-right { width: 100%; align-items: stretch; }
          .billing-amount-row { width: 100%; }
          .billing-amount-input { width: 100%; flex: 1; }
        }
        .billing-remito-num {
          font-family: var(--font-display);
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          color: var(--amber);
          margin-bottom: 4px;
        }
        .billing-building { font-weight: 700; font-size: 0.95rem; margin-bottom: 4px; }
        .billing-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          font-size: 0.78rem;
          color: var(--text-secondary);
        }
        .billing-nosign {
          display: inline-block;
          margin-top: 6px;
          font-size: 0.72rem;
          color: var(--text-muted);
          font-style: italic;
        }
        .billing-amount-row {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .billing-$ { font-weight: 700; font-size: 1rem; }
        .billing-amount-input {
          width: 120px;
          min-height: 38px;
          padding: 6px 10px;
          font-size: 0.95rem;
        }
        .billing-all-done {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          padding: 48px 24px;
          text-align: center;
        }
        .billing-all-done-title { font-size: 1.3rem; font-weight: 800; margin-top: 8px; }
        .billing-done-table {
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          overflow-x: auto;
        }
      `}</style>
    </div>
  );
}
