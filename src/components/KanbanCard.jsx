import React from 'react';
import { Draggable } from '@hello-pangea/dnd';
import TimeBadge from './TimeBadge';
import { getBuildingById } from '../data/buildings';
import { getTechById } from '../data/technicians';
import { formatDistanceToNow } from 'date-fns';
import { useApp } from '../context/AppContext';
import { es } from 'date-fns/locale';
import { Clock, AlertTriangle, PenTool } from 'lucide-react';

const STALE_THRESHOLD_MS = 20 * 60 * 1000; // 20 minutes

export default function KanbanCard({ claim, index, onClick }) {
  const { getGlobalProblemDuration } = useApp();
  const building = getBuildingById(claim.buildingId);
  
  const isStale = React.useMemo(() => {
    // Case 1: Pending for too long
    if (claim.status === 'pending') {
      return (Date.now() - new Date(claim.createdAt).getTime()) > STALE_THRESHOLD_MS;
    }
    // Case 2: Onsite and exceeding estimated time
    if (claim.status === 'onsite' && claim.timestamps?.arrived) {
      const duration = getGlobalProblemDuration(claim.problem);
      const elapsed = Math.round((Date.now() - new Date(claim.timestamps.arrived).getTime()) / 60000);
      return elapsed > duration;
    }
    return false;
  }, [claim, getGlobalProblemDuration]);

  const timeAgo = formatDistanceToNow(new Date(claim.createdAt), { addSuffix: true, locale: es });

  return (
    <Draggable draggableId={claim.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`kanban-card
            ${claim.priority === 'critical' ? 'kanban-card-critical' : ''}
            ${claim.status === 'done' ? 'kanban-card-done' : 'kanban-card-active'}
            ${isStale ? 'stale-warning' : ''}
            ${snapshot.isDragging ? 'dragging' : ''}
          `}
          onClick={() => onClick(claim)}
        >
          {/* Visual Indicators Header */}
          <div className="flex gap-2 mb-2 items-start">
            {/* Priority indicator */}
            {claim.priority === 'critical' && (
              <div className="kanban-card-alarm flex-1 mb-0">
                <AlertTriangle size={11} />
                GENTE ENCERRADA
              </div>
            )}
            
            {/* Tool indicator */}
            {claim.toolIds && claim.toolIds.length > 0 && (
              <div className="kanban-card-tool" title={`${claim.toolIds.length} repuesto(s)/herramienta(s)`}>
                <PenTool size={11} />
              </div>
            )}
          </div>

          {/* Building */}
          <div className="kanban-card-building truncate">
            {building?.name || claim.buildingId}
          </div>
          <div className="kanban-card-neighborhood text-xs text-muted truncate hide-mobile">
            {building?.neighborhood}
          </div>

          {/* Problem & Unit */}
          <div className="kanban-card-problem text-sm md:text-base">{claim.problem}</div>
          
          {/* Technician Suggestions for Pending Claims */}
          {claim.status === 'pending' && (
            <TechSuggestions fault={claim.problem} />
          )}

          <div className="kanban-card-unit text-xs text-muted hide-mobile">{claim.unit}</div>

          {/* Footer */}
          <div className="kanban-card-footer">
            <div className="flex flex-col">
              <TimeBadge status={claim.status} />
              {/* Estimated Remaining Time indicator */}
              {claim.status === 'onsite' && claim.timestamps?.arrived && (
                <RemainingTimer 
                  arrivedAt={claim.timestamps.arrived} 
                  problem={claim.problem} 
                />
              )}
            </div>
            <div className={`kanban-card-time ${isStale ? 'text-red' : 'text-muted'}`}>
              <Clock size={10} />
              <span className="hide-mobile">{timeAgo}</span>
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );
}

function RemainingTimer({ arrivedAt, problem }) {
  const { getGlobalProblemDuration } = useApp();
  const [now, setNow] = React.useState(Date.now());
  const duration = React.useMemo(() => {
    return getGlobalProblemDuration(problem);
  }, [problem, getGlobalProblemDuration]);

  React.useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000); // Actualizar cada minuto
    return () => clearInterval(timer);
  }, []);

  const elapsed = Math.round((now - new Date(arrivedAt).getTime()) / 60000);
  const remaining = duration - elapsed;

  let color = 'var(--green)';
  if (remaining <= 0) color = 'var(--red)';
  else if (remaining <= 10) color = 'var(--amber)';

  return (
    <div className="remaining-timer" style={{ color }}>
      <Clock size={10} />
      {remaining > 0 ? `Faltan ${remaining} min` : `Excedido ${Math.abs(remaining)} min`}
      <style>{`
        .remaining-timer {
          font-size: 0.68rem;
          font-weight: 800;
          display: flex;
          align-items: center;
          gap: 3px;
          margin-top: 4px;
          font-family: var(--font-display);
          text-transform: uppercase;
          letter-spacing: 0.02em;
          animation: ${remaining <= 0 ? 'pulse-badge 1.5s infinite' : 'none'};
        }
      `}</style>
    </div>
  );
}

function TechSuggestions({ fault }) {
  const { getPerformanceData } = useApp();
  const topTechs = React.useMemo(() => {
    const data = getPerformanceData(6);
    const techMetrics = [];
    
    Object.keys(data).forEach(techId => {
      if (data[techId][fault]) {
        techMetrics.push({ techId, avgMinutes: data[techId][fault] });
      }
    });
    
    return techMetrics.sort((a, b) => a.avgMinutes - b.avgMinutes).slice(0, 2);
  }, [fault, getPerformanceData]);
  
  if (topTechs.length === 0) return null;

  return (
    <div className="tech-suggestions mt-2 mb-2">
      <div className="text-xs font-bold text-muted flex items-center gap-1 mb-1">
        <span>💡 SUGERIDOS</span>
      </div>
      <div className="flex gap-2">
        {topTechs.map(suggestion => {
          const tech = getTechById(suggestion.techId);
          if (!tech) return null;
          return (
            <div key={tech.id} className="tech-suggestion-pill" title={`Promedio: ${suggestion.avgMinutes} min`}>
              <div className="tech-suggestion-avatar" style={{ background: tech.color }}>
                {tech.avatar}
              </div>
              <span className="tech-suggestion-time">{suggestion.avgMinutes}'</span>
            </div>
          );
        })}
      </div>
      <style>{`
        .kanban-card-tool {
          background: var(--amber-dim);
          color: var(--amber);
          border: 1px solid rgba(245,158,11,0.3);
          border-radius: 4px;
          padding: 3px 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          height: fit-content;
        }
        .tech-suggestions {
          border-top: 1px dashed var(--border);
          padding-top: 6px;
        }
        .tech-suggestion-pill {
          display: flex;
          align-items: center;
          gap: 4px;
          background: var(--bg-input);
          padding: 2px 6px 2px 2px;
          border-radius: 12px;
          border: 1px solid var(--border);
          cursor: help;
        }
        .tech-suggestion-avatar {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.6rem;
          font-weight: 800;
          color: white;
        }
        .tech-suggestion-time {
          font-size: 0.65rem;
          font-weight: 700;
          color: var(--text-secondary);
        }
      `}</style>
    </div>
  );
}
