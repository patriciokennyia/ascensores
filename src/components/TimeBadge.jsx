import React from 'react';
import { Clock, UserCheck, Car, Settings, CheckCircle, AlertTriangle } from 'lucide-react';

const STATUS_CONFIG = {
  pending:  { label: 'Pendiente', abbr: <Clock size={12} strokeWidth={3} />, cls: 'badge-pending' },
  assigned: { label: 'Asignado',  abbr: <UserCheck size={12} strokeWidth={3} />, cls: 'badge-assigned' },
  transit:  { label: 'En Tránsito', abbr: <Car size={12} strokeWidth={3} />, cls: 'badge-transit' },
  onsite:   { label: 'En Sitio',  abbr: <Settings size={12} strokeWidth={3} />, cls: 'badge-onsite' },
  done:     { label: 'Finalizado', abbr: <CheckCircle size={12} strokeWidth={3} />, cls: 'badge-done' },
  devio:    { label: 'Desvío',    abbr: <AlertTriangle size={12} strokeWidth={3} />, cls: 'badge-devio' },
};

export default function TimeBadge({ status, showLabel = false }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <span className={`badge ${config.cls} flex items-center gap-1`}>
      <span className="flex items-center justify-center">{config.abbr}</span>
      {showLabel && <span>{config.label}</span>}
    </span>
  );
}

export { STATUS_CONFIG };
