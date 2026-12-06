import React, { useRef, useState } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import { RotateCcw, Check } from 'lucide-react';

export default function SignaturePad({ onSign, onNoSign }) {
  const sigRef = useRef(null);
  const [signed, setSigned] = useState(false);
  const [noSignMode, setNoSignMode] = useState(false);
  const [noSignReason, setNoSignReason] = useState('');

  const NO_SIGN_REASONS = [
    'Encargado ausente',
    'Encargado se niega a firmar',
    'Trabajo realizado fuera de horario',
    'Acceso sin contacto',
  ];

  const handleClear = () => {
    sigRef.current?.clear();
    setSigned(false);
  };

  const handleSave = () => {
    if (sigRef.current && !sigRef.current.isEmpty()) {
      const dataUrl = sigRef.current.toDataURL('image/png');
      onSign(dataUrl);
      setSigned(true);
    }
  };

  const handleNoSign = () => {
    if (noSignReason) {
      onNoSign(noSignReason);
    }
  };

  if (noSignMode) {
    return (
      <div className="sig-nosign">
        <div className="form-label mb-2">Motivo de ausencia de firma</div>
        <div className="nosign-list">
          {NO_SIGN_REASONS.map(r => (
            <button
              key={r}
              type="button"
              className={`nosign-option ${noSignReason === r ? 'selected' : ''}`}
              onClick={() => setNoSignReason(r)}
            >
              {r}
            </button>
          ))}
        </div>
        <div className="flex gap-3 mt-4">
          <button type="button" className="btn btn-ghost w-full" onClick={() => setNoSignMode(false)}>
            Volver
          </button>
          <button type="button" className="btn btn-primary w-full" onClick={handleNoSign} disabled={!noSignReason}>
            Confirmar
          </button>
        </div>

        <style>{`
          .nosign-list { display: flex; flex-direction: column; gap: 8px; }
          .nosign-option {
            padding: 14px 16px;
            background: var(--bg-input);
            border: 1px solid var(--border-light);
            border-radius: var(--radius);
            text-align: left;
            cursor: pointer;
            font-family: var(--font-body);
            font-size: 0.9rem;
            color: var(--text-secondary);
            transition: var(--transition);
          }
          .nosign-option:hover { background: var(--amber-dim); color: var(--amber); border-color: rgba(245,158,11,0.3); }
          .nosign-option.selected { background: var(--amber-dim); color: var(--amber); border-color: var(--amber); }
        `}</style>
      </div>
    );
  }

  if (signed) {
    return (
      <div className="sig-success">
        <Check size={24} />
        <span>Firma registrada</span>
      </div>
    );
  }

  return (
    <div className="sig-container">
      <div className="form-label mb-2">Firma del encargado</div>
      <div className="sig-canvas-wrap">
        <SignatureCanvas
          ref={sigRef}
          penColor="#f59e0b"
          canvasProps={{ className: 'sig-canvas' }}
        />
        <div className="sig-hint">Firmar aquí</div>
      </div>
      <div className="flex gap-3 mt-3">
        <button type="button" className="btn btn-ghost" onClick={handleClear}>
          <RotateCcw size={14} /> Limpiar
        </button>
        <button type="button" className="btn btn-primary flex-1" onClick={handleSave}>
          <Check size={14} /> Guardar Firma
        </button>
        <button type="button" className="btn btn-ghost" style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }} onClick={() => setNoSignMode(true)}>
          Sin firma
        </button>
      </div>

      <style>{`
        .sig-canvas-wrap {
          background: var(--bg-input);
          border: 1px dashed var(--border-light);
          border-radius: var(--radius);
          position: relative;
          overflow: hidden;
        }
        .sig-canvas { width: 100%; height: 160px; display: block; }
        .sig-hint {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-muted);
          font-size: 0.8rem;
          pointer-events: none;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          font-family: var(--font-display);
        }
        .sig-success {
          display: flex;
          align-items: center;
          gap: 10px;
          background: var(--green-dim);
          border: 1px solid rgba(34,197,94,0.3);
          border-radius: var(--radius);
          padding: 16px;
          color: var(--green);
          font-weight: 600;
        }
      `}</style>
    </div>
  );
}
