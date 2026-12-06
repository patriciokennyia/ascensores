import React from 'react';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import KanbanCard from './KanbanCard';
import { technicians } from '../data/technicians';
import { useApp } from '../context/AppContext';
import { Inbox, Wrench } from 'lucide-react';
import { LOCATION_TYPES } from '../data/tools';

const COLUMNS = [
  ...technicians.map(t => ({ id: t.id, label: t.name, icon: '👷', color: t.color, isTech: true })),
  { id: 'pending', label: 'Pendientes', icon: '📥', color: '#d97706', isPending: true },
];

export default function KanbanBoard({ onCardClick }) {
  const { claims, moveClaimInBoard, tools } = useApp();

  const getColumnClaims = (colId) => {
    const activeClaims = claims.filter(c => c.status !== 'done');
    // Preserve the order of claims as stored globally
    const ordered = [];
    // First, critical emergencies
    ordered.push(...activeClaims.filter(c => c.problem === 'Gente encerrada'));
    // Then onsite (currently being worked on)
    ordered.push(...activeClaims.filter(c => c.status === 'onsite'));
    // Finally the rest, maintaining their global order
    const excluded = new Set(ordered.map(c => c.id));
    ordered.push(...activeClaims.filter(c => !excluded.has(c.id)));
    // Return based on column
    if (colId === 'pending') {
      return ordered.filter(c => !c.technicianId || c.status === 'pending');
    }
    return ordered.filter(c => c.technicianId === colId);
  };

  const onDragEnd = (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    
    const sourceCol = source.droppableId;
    const destCol = destination.droppableId;

    if (sourceCol === destCol && source.index === destination.index) return;

    const techId = destCol === 'pending' ? null : destCol;
    moveClaimInBoard(draggableId, techId, destination.index);
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="kanban-board">
        {COLUMNS.map(col => {
          const colClaims = getColumnClaims(col.id);
          return (
            <div key={col.id} className={`kanban-col ${col.isPending ? 'kanban-col-pending' : ''}`}>
              <div className="kanban-col-header" style={{ '--col-color': col.color }}>
                <div className="kanban-col-title">
                  {col.isTech ? (
                    <div className="kanban-tech-avatar" style={{ background: `${col.color}22`, border: `1px solid ${col.color}55`, color: col.color }}>
                      {col.label[0]}
                    </div>
                  ) : col.isPending ? (
                    <div className="kanban-inbox-icon" style={{ background: 'rgba(217,119,6,0.12)', border: '1px solid rgba(217,119,6,0.3)', color: 'var(--amber)' }}>
                      <Inbox size={14} />
                    </div>
                  ) : (
                    <div className="kanban-inbox-icon">
                      <Inbox size={14} />
                    </div>
                  )}
                  {col.label}
                  {col.isTech && tools.some(t => t.location.type === LOCATION_TYPES.TECNICO && t.location.id === col.id) && (
                    <div title="Tiene herramientas asignadas" style={{ color: 'var(--amber)', display: 'flex', alignItems: 'center', marginLeft: '2px' }}>
                      <Wrench size={14} />
                    </div>
                  )}
                </div>
                <div className="kanban-count" style={{ background: `${col.color}22`, color: col.color }}>
                  {colClaims.length}
                </div>
              </div>

              <Droppable droppableId={col.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`kanban-drop-zone ${snapshot.isDraggingOver ? 'drag-over' : ''}`}
                  >
                    {colClaims.map((claim, index) => (
                      <KanbanCard
                        key={claim.id}
                        claim={claim}
                        index={index}
                        onClick={onCardClick}
                      />
                    ))}
                    {provided.placeholder}
                    {colClaims.length === 0 && !snapshot.isDraggingOver && (
                      <div className="kanban-empty">
                        Arrastrar aquí
                      </div>
                    )}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>

      <style>{`
        .kanban-board {
          display: flex;
          gap: 12px;
          overflow-x: auto;
          padding-bottom: 16px;
          align-items: flex-start;
          min-height: calc(100dvh - 120px);
        }
        .kanban-col {
          flex: 0 0 220px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        @media (max-width: 640px) {
          .app-main { padding: 8px; padding-top: 140px; }
          .hide-mobile { display: none !important; }
          .kanban-col { flex: 0 0 160px; }
          .kanban-col-pending { flex: 0 0 180px; }
        }
        .kanban-col-pending {
          flex: 0 0 240px;
          background: var(--bg-raised);
          border: 2px solid rgba(217,119,6,0.25);
          border-radius: var(--radius-lg);
          padding: 8px;
          box-shadow: -10px 0 20px rgba(0,0,0,0.05);
          position: sticky;
          right: 0;
          z-index: 10;
        }
        @media (max-width: 640px) {
          .kanban-col-pending { 
            flex: 0 0 180px;
            right: 0;
          }
        }
        .kanban-col-pending .kanban-col-header {
          border-top-color: var(--amber) !important;
          background: rgba(217,119,6,0.06);
        }
        .kanban-col-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 12px;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-top: 2px solid var(--col-color, var(--border));
          border-radius: var(--radius);
          position: sticky;
          top: 0;
        }
        .kanban-col-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: var(--font-display);
          font-weight: 700;
          font-size: 0.95rem;
          letter-spacing: 0.04em;
          color: var(--text-primary);
          text-transform: uppercase;
        }
        .kanban-tech-avatar {
          width: 26px;
          height: 26px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.75rem;
          font-weight: 800;
        }
        .kanban-inbox-icon {
          width: 26px;
          height: 26px;
          border-radius: 6px;
          background: rgba(139,149,176,0.1);
          border: 1px solid rgba(139,149,176,0.2);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-secondary);
        }
        .kanban-count {
          font-size: 0.75rem;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 12px;
          font-family: var(--font-display);
        }
        .kanban-drop-zone {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-height: 120px;
          padding: 4px 2px;
          border-radius: var(--radius);
          transition: background 0.2s;
        }
        .kanban-drop-zone.drag-over {
          background: rgba(245,158,11,0.05);
          outline: 2px dashed rgba(245,158,11,0.3);
          outline-offset: 2px;
        }
        .kanban-empty {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 80px;
          color: var(--text-muted);
          font-size: 0.75rem;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          font-family: var(--font-display);
          border: 1px dashed var(--border);
          border-radius: var(--radius);
        }

        /* Kanban Card Styles */
        .kanban-card {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 12px;
          cursor: grab;
          transition: var(--transition);
          user-select: none;
        }
        .kanban-card:hover { border-color: var(--border-light); transform: translateY(-1px); box-shadow: var(--shadow-sm); }
        .kanban-card.kanban-card-done {
          filter: grayscale(1);
          opacity: 0.6;
          box-shadow: none;
          pointer-events: none;
        }
        .kanban-card.dragging { opacity: 0.9; transform: rotate(2deg) scale(1.02); box-shadow: var(--shadow-lg); cursor: grabbing; border-color: var(--amber); }
        .kanban-card-critical {
          border-color: rgba(239,68,68,0.4);
          box-shadow: 0 0 20px rgba(239,68,68,0.2);
          animation: critical-card 2s ease-in-out infinite;
        }
        @keyframes critical-card {
          0%, 100% { border-color: rgba(239,68,68,0.4); }
          50% { border-color: rgba(239,68,68,0.8); box-shadow: 0 0 30px rgba(239,68,68,0.35); }
        }
        .kanban-card-alarm {
          display: flex;
          align-items: center;
          gap: 4px;
          background: var(--red-dim);
          color: var(--red);
          font-size: 0.65rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          font-family: var(--font-display);
          padding: 3px 8px;
          border-radius: 4px;
          margin-bottom: 8px;
          text-transform: uppercase;
        }
        .kanban-card-building {
          font-weight: 600;
          font-size: 0.85rem;
          color: var(--text-primary);
          margin-bottom: 2px;
        }
        .kanban-card-neighborhood { margin-bottom: 6px; }
        .kanban-card-problem {
          font-family: var(--font-display);
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--amber);
          letter-spacing: 0.02em;
          margin-bottom: 2px;
        }
        .kanban-card-unit { margin-bottom: 8px; }
        .kanban-card-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 8px;
          padding-top: 8px;
          border-top: 1px solid var(--border);
        }
        .kanban-card-time {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 0.7rem;
          font-family: var(--font-display);
          letter-spacing: 0.03em;
        }
      `}</style>
    </DragDropContext>
  );
}
