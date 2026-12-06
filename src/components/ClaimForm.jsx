import React, { useState } from 'react';
import { buildings } from '../data/buildings';
import { X, MapPin, AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LOCATION_TYPES } from '../data/tools';

export default function ClaimForm({ onClose }) {
  const { addClaim, problems: PROBLEMS, tools } = useApp();
  const [search, setSearch] = useState('');
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [problem, setProblem] = useState('');
  const [unit, setUnit] = useState('Ascensor 1');
  const [notes, setNotes] = useState('');
  const [selectedToolIds, setSelectedToolIds] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const availableTools = tools.filter(t => t.location.type === LOCATION_TYPES.OFICINA);

  const filtered = search.length > 1
    ? buildings.filter(b =>
        b.name.toLowerCase().includes(search.toLowerCase()) ||
        b.neighborhood.toLowerCase().includes(search.toLowerCase())
      ).slice(0, 8)
    : [];

  const selectedProblem = PROBLEMS.find(p => p.value === problem);
  const isCritical = selectedProblem?.priority === 'critical';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedBuilding || !problem) return;
    addClaim({
      buildingId: selectedBuilding.id,
      problem,
      priority: selectedProblem?.priority || 'normal',
      unit,
      notes,
      toolIds: selectedToolIds,
    });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-title">
          <span>+ Nuevo Reclamo</span>
          <button onClick={onClose} className="btn btn-ghost" style={{ marginLeft: 'auto', padding: '6px', minHeight: 32 }}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Building Search */}
          <div className="form-group" style={{ position: 'relative' }}>
            <label className="form-label"><MapPin size={11} style={{display:'inline',marginRight:4}}/>Dirección del Edificio</label>
            <input
              className="form-input"
              placeholder="Buscar por dirección o barrio..."
              value={selectedBuilding ? selectedBuilding.name : search}
              onChange={e => {
                setSearch(e.target.value);
                setSelectedBuilding(null);
                setShowDropdown(true);
              }}
              onFocus={() => setShowDropdown(true)}
              required
            />
            {showDropdown && filtered.length > 0 && !selectedBuilding && (
              <div className="building-dropdown">
                {filtered.map(b => (
                  <button
                    type="button"
                    key={b.id}
                    className="building-option"
                    onClick={() => {
                      setSelectedBuilding(b);
                      setSearch('');
                      setShowDropdown(false);
                    }}
                  >
                    <span>{b.name}</span>
                    <span className="text-muted text-xs">{b.neighborhood}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Problem */}
          <div className="form-group">
            <label className="form-label">Tipo de Problema</label>
            <div className="problem-grid">
              {PROBLEMS.map(p => (
                <button
                  type="button"
                  key={p.value}
                  className={`problem-btn ${problem === p.value ? 'selected' : ''} ${p.priority === 'critical' ? 'critical' : ''}`}
                  onClick={() => setProblem(p.value)}
                >
                  <span className="problem-icon">{p.icon}</span>
                  <span className="problem-label">{p.value}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Unit */}
          <div className="form-group">
            <label className="form-label">Unidad Afectada</label>
            <select
              className="form-select form-select-large"
              value={unit}
              onChange={e => setUnit(e.target.value)}
            >
              <option>Ascensor 1</option>
              <option>Ascensor 2</option>
              <option>Montauto</option>
              <option>Sin especificar</option>
            </select>
          </div>

          {/* Notes */}
          <div className="form-group">
            <label className="form-label">Notas adicionales</label>
            <textarea className="form-textarea" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Detalles del problema reportado..." />
          </div>

          {/* Tool Assignment */}
          {availableTools.length > 0 && (
            <div className="form-group">
              <label className="form-label">Asignar Herramientas Especiales</label>
              <div className="tools-selection-list">
                {availableTools.map(tool => (
                  <label key={tool.id} className={`tool-selection-item ${selectedToolIds.includes(tool.id) ? 'active' : ''}`}>
                    <input 
                      type="checkbox" 
                      className="tool-checkbox" 
                      checked={selectedToolIds.includes(tool.id)}
                      onChange={() => {
                        setSelectedToolIds(prev =>
                          prev.includes(tool.id) ? prev.filter(id => id !== tool.id) : [...prev, tool.id]
                        );
                      }}
                    />
                    <img src={tool.imageUrl} alt="" className="tool-selection-img" />
                    <div className="tool-selection-info">
                      <div className="tool-selection-name">{tool.name}</div>
                      <div className="text-xs opacity-60">Stock: Oficina</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {isCritical && (
            <div className="critical-warning">
              <AlertTriangle size={16} />
              <span>⚠️ PRIORIDAD CRÍTICA — Este reclamo generará una alarma inmediata</span>
            </div>
          )}

          <div className="flex gap-3 mt-4">
            <button type="button" className="btn btn-ghost w-full" onClick={onClose}>Cancelar</button>
            <button type="submit" className={`btn w-full ${isCritical ? 'btn-critical' : 'btn-primary'}`} disabled={!selectedBuilding || !problem}>
              Crear Reclamo
            </button>
          </div>
        </form>
      </div>

      <style>{`
        .building-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: var(--bg-raised);
          border: 1px solid var(--border-light);
          border-radius: var(--radius);
          z-index: 100;
          overflow: hidden;
          box-shadow: var(--shadow-lg);
          margin-top: 4px;
        }
        .building-option {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 2px;
          width: 100%;
          padding: 10px 14px;
          text-align: left;
          cursor: pointer;
          transition: var(--transition);
          font-family: var(--font-body);
          font-size: 0.9rem;
          color: var(--text-primary);
          border-bottom: 1px solid var(--border);
        }
        .building-option:last-child { border-bottom: none; }
        .building-option:hover { background: var(--amber-dim); color: var(--amber); }

        .problem-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
        .problem-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          padding: 12px 8px;
          background: var(--bg-input);
          border: 1px solid var(--border-light);
          border-radius: var(--radius);
          cursor: pointer;
          transition: var(--transition);
          font-family: var(--font-body);
        }
        .problem-btn:hover { background: var(--amber-dim); border-color: rgba(245,158,11,0.3); }
        .problem-btn.selected { background: var(--amber-dim); border-color: var(--amber); box-shadow: 0 0 0 2px rgba(245,158,11,0.2); }
        .problem-btn.critical.selected { background: var(--red-dim); border-color: var(--red); box-shadow: 0 0 0 2px rgba(239,68,68,0.2); }
        .problem-icon { font-size: 1.4rem; }
        .problem-label { font-size: 0.78rem; font-weight: 600; color: var(--text-secondary); text-align: center; }
        .problem-btn.selected .problem-label { color: var(--amber); }
        .problem-btn.critical.selected .problem-label { color: var(--red); }

        .critical-warning {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--red-dim);
          border: 1px solid rgba(239,68,68,0.3);
          border-radius: var(--radius);
          padding: 10px 14px;
          color: var(--red);
          font-size: 0.85rem;
          font-weight: 600;
          margin-top: 8px;
        }

        .tools-selection-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
          max-height: 200px;
          overflow-y: auto;
          background: var(--bg-input);
          padding: 8px;
          border-radius: var(--radius);
        }
        .tool-selection-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 12px;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: var(--transition);
        }
        .tool-selection-item:hover {
          border-color: var(--amber-light);
        }
        .tool-selection-item.active {
          border-color: var(--amber);
          background: var(--amber-dim);
        }
        .tool-checkbox {
          width: 18px;
          height: 18px;
          accent-color: var(--amber);
          cursor: pointer;
        }
        .tool-selection-img {
          width: 36px;
          height: 36px;
          border-radius: 4px;
          object-fit: cover;
        }
        .tool-selection-info {
          flex: 1;
        }
        .tool-selection-name {
          font-size: 0.85rem;
          font-weight: 700;
          color: var(--text-primary);
        }
      `}</style>
    </div>
  );
}
