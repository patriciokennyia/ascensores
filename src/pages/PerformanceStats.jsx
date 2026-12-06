import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { technicians } from '../data/technicians';
import { Plus, BarChart2, Clock, AlertCircle } from 'lucide-react';

export default function PerformanceStats() {
  const { problems = [], addProblemType, getPerformanceData } = useApp();
  const [showAddModal, setShowAddModal] = useState(false);
  const [newFault, setNewFault] = useState({ value: '', icon: '📋' });

  // Memorizar los datos para evitar re-calculos infinitos
  const performance = useMemo(() => {
    try {
      return getPerformanceData ? getPerformanceData(6) : {};
    } catch (err) {
      console.error("Error calculating performance data:", err);
      return {};
    }
  }, [getPerformanceData]);

  const handleAddFault = (e) => {
    e.preventDefault();
    if (!newFault.value) return;
    addProblemType(newFault);
    setNewFault({ value: '', icon: '📋' });
    setShowAddModal(false);
  };

  if (!problems || !technicians) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center p-8 card-raised">
          <AlertCircle className="mx-auto text-amber mb-4" size={48} />
          <h2 className="text-xl font-bold">Cargando datos...</h2>
          <p className="text-muted">Si el problema persiste, contacte a soporte.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-main" style={{ padding: '24px', paddingTop: '80px' }}>
      <div className="section-header mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="page-title display text-3xl font-black tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Matriz de Rendimiento
          </h1>
          <p className="text-secondary text-sm mt-1 font-medium opacity-70">Desempeño real de los últimos 6 meses</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)} style={{ alignSelf: 'flex-start' }}>
          <Plus size={16} /> Nueva Reparación
        </button>
      </div>

      <div className="card-raised overflow-hidden" style={{ borderRadius: '16px', border: '1px solid var(--border)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="stats-table" style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
            <thead>
              <tr>
                <th className="sticky-col first-col" style={{ background: 'var(--bg-raised)', zIndex: 20 }}>Técnico</th>
                {(problems || []).map(p => (
                  <th key={p.value} style={{ borderBottom: '1px solid var(--border)', padding: '16px' }}>
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-2xl">{p.icon}</span>
                      <span className="text-[10px] font-black uppercase tracking-widest text-muted">{p.value}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(technicians || []).map(tech => (
                <tr key={tech.id} className="tech-row">
                  <td className="sticky-col first-col" style={{ background: 'var(--bg-card)', borderRight: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-3 p-2">
                      <div className="tech-avatar-sm" style={{ background: tech.color || '#ccc', width: '32px', height: '32px', borderRadius: '50%', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 900 }}>
                        {tech.avatar}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{tech.name}</span>
                        <span className="text-[10px] text-muted font-bold uppercase">{tech.id}</span>
                      </div>
                    </div>
                  </td>
                  {(problems || []).map(p => {
                    const techData = performance[tech.id] || {};
                    const avg = techData[p.value];
                    return (
                      <td key={p.value} className="text-center" style={{ borderBottom: '1px solid var(--border)', padding: '12px' }}>
                        {avg ? (
                          <div className="perf-cell" style={{ background: 'var(--bg-input)', padding: '6px 10px', borderRadius: '8px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <Clock size={12} className="text-amber" />
                            <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{avg}</span>
                            <span className="text-[10px] font-bold text-muted uppercase">min</span>
                          </div>
                        ) : (
                          <span className="text-muted opacity-20 font-bold">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <div className="modal-overlay" style={{ zIndex: 200 }} onClick={() => setShowAddModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-title font-black text-xl mb-6">Agregar nueva reparación</div>
            <form onSubmit={handleAddFault}>
              <div className="form-group mb-4">
                <label className="form-label text-xs font-bold uppercase text-muted mb-2 block">Nombre de la Reparación</label>
                <input 
                  className="form-input w-full" 
                  value={newFault.value} 
                  onChange={e => setNewFault({ ...newFault, value: e.target.value })}
                  placeholder="Ej: Cambio de contactor"
                  required
                  style={{ padding: '12px', background: 'var(--bg-input)', borderRadius: '8px', border: '1px solid var(--border)' }}
                />
              </div>
              <div className="form-group mb-8">
                <label className="form-label text-xs font-bold uppercase text-muted mb-2 block">Icono (Emoji)</label>
                <input 
                  className="form-input w-full" 
                  value={newFault.icon} 
                  onChange={e => setNewFault({ ...newFault, icon: e.target.value })}
                  placeholder="📋"
                  style={{ padding: '12px', background: 'var(--bg-input)', borderRadius: '8px', border: '1px solid var(--border)' }}
                />
              </div>
              <div className="flex gap-3">
                <button type="button" className="btn btn-ghost w-full" onClick={() => setShowAddModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary w-full">Crear Reparación</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .sticky-col {
          position: sticky;
          left: 0;
          z-index: 10;
        }
        .first-col {
          min-width: 180px;
        }
        .tech-row:hover td {
          background: var(--bg-raised) !important;
        }
        .display {
          font-family: var(--font-display);
        }
      `}</style>
    </div>
  );
}
