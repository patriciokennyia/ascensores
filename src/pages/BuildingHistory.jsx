import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { buildings, getBuildingById } from '../data/buildings';
import { getTechById } from '../data/technicians';
import TimeBadge from '../components/TimeBadge';
import { formatDistanceToNow, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Search, Building, FileText } from 'lucide-react';

export default function BuildingHistory() {
  const { claims } = useApp();
  const [search, setSearch] = useState('');
  const [selectedBuildingId, setSelectedBuildingId] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);

  const filtered = search.length > 1
    ? buildings.filter(b =>
        b.name.toLowerCase().includes(search.toLowerCase()) ||
        b.neighborhood.toLowerCase().includes(search.toLowerCase())
      ).slice(0, 10)
    : [];

  const selectedBuilding = getBuildingById(selectedBuildingId);
  const buildingClaims = selectedBuildingId
    ? claims.filter(c => c.buildingId === selectedBuildingId)
    : [];

  // Logic for Quality Audit (Recurring Faults)
  const getFaultFrequency = () => {
    const counts = {};
    buildingClaims.forEach(c => {
      if (c.report?.category) {
        counts[c.report.category] = (counts[c.report.category] || 0) + 1;
      }
    });
    return counts;
  };

  const faultFreq = getFaultFrequency();
  const recurringFaults = Object.entries(faultFreq).filter(([_, count]) => count >= 2);

  const fmt = (iso) => iso
    ? format(new Date(iso), "dd/MM/yy HH:mm", { locale: es })
    : '—';

  const diffMin = (a, b) => {
    if (!a || !b) return null;
    return Math.round((new Date(b) - new Date(a)) / 60000);
  };

  return (
    <div className="app-main">
      <div className="section-header mb-6">
        <h1 className="page-title display">Historial Técnico Centralizado</h1>
        <p className="text-secondary text-sm">Registro integral de reparaciones y mantenimiento preventivo.</p>
      </div>

      {/* Search */}
      <div className="form-group" style={{ position: 'relative', maxWidth: 520, marginBottom: 32 }}>
        <div className="search-input-wrap">
          <Search size={16} className="search-icon" />
          <input
            className="form-input"
            style={{ paddingLeft: 40 }}
            placeholder="Buscar edificio por dirección..."
            value={selectedBuilding ? selectedBuilding.name : search}
            onChange={e => {
              setSearch(e.target.value);
              setSelectedBuildingId(null);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
          />
        </div>
        {showDropdown && filtered.length > 0 && !selectedBuildingId && (
          <div className="building-dropdown" style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50 }}>
            {filtered.map(b => (
              <button
                key={b.id}
                className="building-option"
                onClick={() => {
                  setSelectedBuildingId(b.id);
                  setSearch('');
                  setShowDropdown(false);
                }}
              >
                <span>{b.name}</span>
                <span className="text-xs text-muted">{b.neighborhood} · {b.units} ascensor{b.units > 1 ? 'es' : ''}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedBuilding && (
        <div className="grid-3 mb-6 fade-in">
          <div className="building-info-card">
            <div className="building-info-icon"><Building size={20} /></div>
            <div>
              <div className="building-info-name">{selectedBuilding.name}</div>
              <div className="text-secondary text-xs">{selectedBuilding.neighborhood}</div>
            </div>
          </div>
          
          <div className="preventive-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider opacity-60">Mantenimiento Preventivo</span>
              <span className="badge badge-normal" style={{fontSize:'0.6rem'}}>PREDICTIVO</span>
            </div>
            {buildingClaims.length > 3 ? (
              <div className="text-sm font-semibold text-amber-700">
                ⚠️ Revisar poleas y cables en 3 meses.
              </div>
            ) : (
              <div className="text-sm text-green-600 font-semibold">
                ✓ Estado general estable.
              </div>
            )}
          </div>

          <div className="audit-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider opacity-60">Auditoría de Calidad</span>
            </div>
            {recurringFaults.length > 0 ? (
              <div className="text-xs text-red font-bold">
                🚨 Reincidencia: {recurringFaults.map(([f]) => f).join(', ')}
              </div>
            ) : (
              <div className="text-xs text-secondary italic">Sin fallas recurrentes detectadas.</div>
            )}
          </div>
        </div>
      )}

      {/* Claims List */}
      {selectedBuildingId && (
        <div className="history-timeline fade-in">
          {buildingClaims.length === 0 ? (
            <div className="history-empty">
              <FileText size={32} color="var(--text-muted)" />
              <p>Sin servicios registrados para este edificio</p>
            </div>
          ) : (
            buildingClaims.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).map(claim => {
              const tech = getTechById(claim.technicianId);
              return (
                <div key={claim.id} className="timeline-item">
                  <div className="timeline-date">
                    <div className="font-bold text-sm">{format(new Date(claim.createdAt), "dd MMM", {locale:es})}</div>
                    <div className="text-xs opacity-60">{format(new Date(claim.createdAt), "yyyy")}</div>
                  </div>
                  <div className="timeline-content">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-bold text-base">{claim.problem}</h3>
                        <div className="flex gap-2 mt-1">
                           <span className="badge badge-normal" style={{fontSize:'0.6rem'}}>{claim.unit}</span>
                           {claim.report?.category && <span className="badge badge-assigned" style={{fontSize:'0.6rem'}}>{claim.report.category}</span>}
                        </div>
                      </div>
                      <div className="text-right">
                        <TimeBadge status={claim.status} showLabel />
                        {tech && (
                          <div className="text-xs mt-1 font-bold" style={{color: tech.color}}>
                            👤 {tech.name}
                          </div>
                        )}
                      </div>
                    </div>

                    {claim.report?.fault && (
                      <div className="report-detail-box">
                        <div className="text-sm font-medium mb-2">Trabajo: <span className="text-secondary">{claim.report.fault}</span></div>
                        {claim.report.notes && <p className="text-xs italic text-muted mb-3">"{claim.report.notes}"</p>}
                        
                        {claim.report.photos && claim.report.photos.length > 0 && (
                          <div className="flex gap-2 mt-2">
                            {claim.report.photos.map((p, i) => (
                              <img key={i} src={p.url} alt="" className="history-thumb" />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {!selectedBuildingId && (
        <div className="history-placeholder">
          <div className="history-placeholder-icon">🏢</div>
          <h2 className="display">Seleccioná un edificio</h2>
          <p className="text-secondary">Buscá por dirección o barrio para ver el historial completo</p>
        </div>
      )}

      <style>{`
        .search-input-wrap { position: relative; }
        .search-icon { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--text-muted); pointer-events: none; }
        .building-dropdown {
          background: var(--bg-raised);
          border: 1px solid var(--border-light);
          border-radius: var(--radius);
          overflow: hidden;
          box-shadow: var(--shadow-lg);
          margin-top: 4px;
        }
        .building-option {
          display: flex;
          flex-direction: column;
          gap: 2px;
          width: 100%;
          padding: 10px 14px;
          text-align: left;
          cursor: pointer;
          font-family: var(--font-body);
          font-size: 0.9rem;
          color: var(--text-primary);
          border-bottom: 1px solid var(--border);
          transition: var(--transition);
        }
        .building-option:last-child { border-bottom: none; }
        .building-option:hover { background: var(--amber-dim); color: var(--amber); }
        .building-info-card {
          display: flex;
          align-items: center;
          gap: 12px;
          background: white;
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 12px 16px;
        }
        .building-info-icon {
          width: 36px;
          height: 36px;
          border-radius: 8px;
          background: var(--amber-dim);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--amber);
          flex-shrink: 0;
        }
        .building-info-name { font-weight: 700; font-size: 0.9rem; }
        
        .preventive-card, .audit-card {
          background: white;
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 12px 16px;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }
        .preventive-card { border-left: 4px solid var(--amber); }
        .audit-card { border-left: 4px solid var(--red); }

        .history-timeline {
          display: flex;
          flex-direction: column;
          gap: 0;
          position: relative;
          padding-left: 20px;
          margin-top: 20px;
        }
        .history-timeline::before {
          content: '';
          position: absolute;
          left: 65px;
          top: 0;
          bottom: 0;
          width: 2px;
          background: var(--border-light);
        }
        .timeline-item {
          display: flex;
          gap: 30px;
          margin-bottom: 30px;
          position: relative;
        }
        .timeline-date {
          width: 50px;
          text-align: right;
          flex-shrink: 0;
          padding-top: 4px;
        }
        .timeline-content {
          flex: 1;
          background: white;
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: 16px;
          position: relative;
          box-shadow: var(--shadow-sm);
        }
        .timeline-content::before {
          content: '';
          position: absolute;
          left: -34px;
          top: 20px;
          width: 10px;
          height: 10px;
          background: white;
          border: 2px solid var(--amber);
          border-radius: 50%;
          z-index: 2;
        }
        .report-detail-box {
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1px dashed var(--border);
        }
        .history-thumb {
          width: 60px;
          height: 60px;
          border-radius: 4px;
          object-fit: cover;
          border: 1px solid var(--border);
        }
        .history-empty, .history-placeholder {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          padding: 60px 24px;
          text-align: center;
          color: var(--text-secondary);
        }
        .history-placeholder-icon { font-size: 3rem; margin-bottom: 8px; }
        .history-placeholder h2 { font-size: 1.5rem; font-weight: 800; color: var(--text-primary); }
      `}</style>
    </div>
  );
}
