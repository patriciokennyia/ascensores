import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { technicians, getTechById } from '../data/technicians';
import { buildings, getBuildingById } from '../data/buildings';
import { LOCATION_TYPES } from '../data/tools';
import { Package, Search, MapPin, Clock, History, Wrench, AlertTriangle } from 'lucide-react';

export default function StockDashboard() {
  const { tools, toolMovements, getStaleTools, moveTool } = useApp();
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedTool, setSelectedTool] = useState(null);
  const [moveToDest, setMoveToDest] = useState('');

  const staleTools = getStaleTools();
  
  // Logic to handle manual move by admin
  const handleAdminMove = () => {
    if (!moveToDest || !selectedTool) return;
    
    if (moveToDest === 'oficina') {
      moveTool(selectedTool.id, LOCATION_TYPES.OFICINA, 'oficina', 'ADMIN');
    } else if (moveToDest.startsWith('tech_')) {
      const techId = moveToDest.replace('tech_', '');
      moveTool(selectedTool.id, LOCATION_TYPES.TECNICO, techId, 'ADMIN');
    } else if (moveToDest.startsWith('bldg_')) {
      const bldgId = moveToDest.replace('bldg_', '');
      moveTool(selectedTool.id, LOCATION_TYPES.EDIFICIO, bldgId, 'ADMIN');
    }
    
    setMoveToDest('');
    // We don't close modal so they can see the traceability update
  };

  const filteredTools = tools.filter(t => {
    if (filter !== 'ALL' && t.category !== filter) return false;
    if (search && !t.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const getRecentMovements = (toolId) => {
    return toolMovements.filter(m => m.toolId === toolId).slice(0, 5);
  };

  const LocationBadge = ({ location }) => {
    if (location.type === LOCATION_TYPES.OFICINA) {
      return <span className="badge badge-normal">🏢 Oficina / Taller</span>;
    }
    if (location.type === LOCATION_TYPES.TECNICO) {
      const tech = getTechById(location.id);
      return <span className="badge" style={{ background: `${tech?.color}22`, color: tech?.color, border: `1px solid ${tech?.color}55` }}>👤 {tech?.name}</span>;
    }
    if (location.type === LOCATION_TYPES.EDIFICIO) {
      const building = getBuildingById(location.id);
      return <span className="badge badge-critical">📍 {building?.name || `Edificio ${location.id}`}</span>;
    }
    return <span className="badge badge-normal">{location.type}</span>;
  };

  return (
    <div className="app-main">
      <div className="section-header mb-6">
        <div>
          <h1 className="page-title display">Stock y Herramientas</h1>
          <p className="text-secondary text-sm mt-2">
            <Package size={12} style={{display:'inline',marginRight:4}}/>
            {tools.length} activos registrados
          </p>
        </div>
      </div>

      {/* Alertas de Permanencia Prolongada */}
      {staleTools.length > 0 && (
        <div className="stale-alerts mb-6 fade-in">
          <div className="flex items-center gap-2 mb-3 text-red font-bold">
            <AlertTriangle size={18} />
            <span className="display" style={{letterSpacing: '0.05em'}}>ALERTA: PERMANENCIA PROLONGADA</span>
          </div>
          <div className="grid-2">
            {staleTools.map(t => (
              <div key={t.id} className="stale-alert-item" onClick={() => setSelectedTool(t)}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img src={t.imageUrl} alt="" style={{width: 32, height: 32, borderRadius: 4, objectFit: 'cover'}} />
                    <div>
                      <div className="font-bold text-sm">{t.name}</div>
                      <div className="text-xs opacity-70">📍 {getBuildingById(t.location.id)?.name}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="badge badge-critical" style={{fontSize: '0.6rem'}}>OLVIDADA</div>
                    <div className="text-xs mt-1" style={{fontSize: '0.6rem', fontWeight: 700}}>+24 HORAS</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-3 mb-6 flex-wrap">
        <div className="flex-1" style={{ minWidth: 200, position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', top: 12, left: 12, color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            className="form-input" 
            placeholder="Buscar herramienta o repuesto..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 36 }}
          />
        </div>
        <select className="form-select" style={{ width: 'auto' }} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="ALL">Todas las Categorías</option>
          <option value="alto_valor">Alto Valor</option>
          <option value="reparacion">Reparación</option>
        </select>
      </div>

      <div className="stock-grid">
        {filteredTools.map(tool => {
          const isStale = staleTools.some(st => st.id === tool.id);
          return (
            <div key={tool.id} className={`stock-card ${isStale ? 'stale-warning-border' : ''}`} onClick={() => setSelectedTool(tool)}>
              <div className="stock-img">
                <img src={tool.imageUrl} alt={tool.name} />
                <div className="stock-category badge badge-normal">{tool.category === 'alto_valor' ? 'Activo' : 'Repuesto'}</div>
                {isStale && <div className="stale-pill">ALERTA</div>}
              </div>
              <div className="stock-info">
                <h3 className="stock-title">{tool.name}</h3>
                <p className="text-secondary text-xs mb-3 truncate">{tool.description}</p>
                <div className="flex items-center justify-between">
                  <LocationBadge location={tool.location} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {selectedTool && (
        <div className="modal-overlay" onClick={() => setSelectedTool(null)}>
          <div className="modal stock-modal" onClick={e => e.stopPropagation()}>
            <div className="flex gap-4 mb-6">
              <img src={selectedTool.imageUrl} alt={selectedTool.name} className="modal-stock-img" />
              <div>
                <h2 className="display text-lg mb-1">{selectedTool.name}</h2>
                <LocationBadge location={selectedTool.location} />
                <p className="text-secondary text-sm mt-2">{selectedTool.description}</p>
              </div>
            </div>

            <div className="admin-assign-box mb-6">
              <h3 className="form-label flex items-center gap-2 mb-2"><Wrench size={14} /> Asignar / Mover manualmente</h3>
              <div className="flex gap-2">
                <select 
                  className="form-select flex-1" 
                  value={moveToDest} 
                  onChange={e => setMoveToDest(e.target.value)}
                >
                  <option value="">- Seleccionar destino -</option>
                  <option value="oficina">🏢 Devolver a Oficina</option>
                  <optgroup label="Técnicos">
                    {technicians.map(tech => (
                      <option key={tech.id} value={`tech_${tech.id}`}>👤 {tech.name} {tech.lastName}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Edificios">
                    {buildings.slice(0, 20).map(b => (
                      <option key={b.id} value={`bldg_${b.id}`}>📍 {b.name}</option>
                    ))}
                  </optgroup>
                </select>
                <button 
                  className="btn btn-primary" 
                  disabled={!moveToDest}
                  onClick={handleAdminMove}
                >
                  Mover
                </button>
              </div>
            </div>

            <h3 className="form-label flex items-center gap-2 mb-3"><History size={16} /> Trazabilidad (Últimos 5 movimientos)</h3>
            <div className="history-list">
              {getRecentMovements(selectedTool.id).length === 0 ? (
                <div className="text-secondary text-sm italic">Sin movimientos registrados recientemente.</div>
              ) : (
                getRecentMovements(selectedTool.id).map(mov => (
                   <div key={mov.id} className="history-item">
                     <div className="history-date text-xs text-muted">
                        {new Date(mov.date).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}
                     </div>
                     <div className="history-desc text-sm">
                       {mov.to.type === 'tecnico' ? (
                         <span>Asignada a 👤 <strong>{getTechById(mov.to.id)?.name}</strong></span>
                       ) : mov.to.type === 'edificio' ? (
                         <span>Llevada a 📍 <strong>{getBuildingById(mov.to.id)?.name || `Edificio ${mov.to.id}`}</strong></span>
                       ) : (
                         <span>Devuelta a 🏢 <strong>Oficina</strong></span>
                       )}
                     </div>
                     <div className="history-user text-xs text-muted" style={{ textAlign: 'right' }}>por {mov.user}</div>
                   </div>
                ))
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button className="btn btn-primary" onClick={() => setSelectedTool(null)}>Entendido</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .stock-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
          gap: 16px;
        }
        .stock-card {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          overflow: hidden;
          cursor: pointer;
          transition: var(--transition);
          position: relative;
        }
        .stock-card:hover {
          border-color: var(--border-light);
          transform: translateY(-2px);
          box-shadow: var(--shadow-sm);
        }
        .stale-warning-border {
          border: 2px solid var(--red) !important;
          animation: pulse-red-border 2s infinite;
        }
        @keyframes pulse-red-border {
          0%, 100% { border-color: var(--red); }
          50% { border-color: rgba(220, 38, 38, 0.3); }
        }
        .stock-img {
          width: 100%;
          height: 140px;
          position: relative;
        }
        .stock-img img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .stock-category {
          position: absolute;
          top: 8px;
          right: 8px;
          font-size: 0.65rem;
        }
        .stale-pill {
          position: absolute;
          top: 8px;
          left: 8px;
          background: var(--red);
          color: white;
          font-size: 0.6rem;
          font-weight: 900;
          padding: 2px 6px;
          border-radius: 4px;
          font-family: var(--font-display);
        }
        .stock-info {
          padding: 12px;
        }
        .stock-title {
          font-family: var(--font-display);
          font-size: 0.95rem;
          font-weight: 700;
          margin-bottom: 4px;
        }
        .modal-stock-img {
          width: 80px;
          height: 80px;
          border-radius: 8px;
          object-fit: cover;
        }
        .stale-alerts {
          background: rgba(220, 38, 38, 0.05);
          border: 1px solid rgba(220, 38, 38, 0.2);
          border-radius: var(--radius-lg);
          padding: 16px;
        }
        .stale-alert-item {
          background: var(--bg-card);
          border: 1px solid rgba(220, 38, 38, 0.2);
          border-radius: var(--radius);
          padding: 10px;
          cursor: pointer;
          transition: var(--transition);
        }
        .stale-alert-item:hover {
          background: var(--red-dim);
          transform: translateX(4px);
        }
        .history-list {
          background: var(--bg-raised);
          border-radius: var(--radius);
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .history-item {
          display: grid;
          grid-template-columns: 100px 1fr 80px;
          gap: 12px;
          align-items: center;
          padding: 8px 0;
          border-bottom: 1px solid var(--border);
        }
        .history-item:last-child {
          border-bottom: none;
        }
        @media (max-width: 640px) {
          .history-item {
            grid-template-columns: 1fr;
            gap: 4px;
          }
        }
        .admin-assign-box {
          background: var(--bg-input);
          padding: 14px;
          border-radius: var(--radius);
          border: 1px solid var(--border-light);
        }
      `}</style>
    </div>
  );
}
