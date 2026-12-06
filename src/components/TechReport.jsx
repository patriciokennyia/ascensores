import React, { useState } from 'react';
import SignaturePad from './SignaturePad';
import { Camera, Mic, ChevronDown, CheckCircle, MicOff } from 'lucide-react';
import { useApp } from '../context/AppContext';

const CATEGORIZED_FAULTS = {
  'SALA MAQUINA': [
    'Falla control electromecanico',
    'Pierde aceite maquina',
    'Regulador de velocidad',
    'Disyuntores y termicas'
  ],
  'HUECO': [
    'Colgantes en mal estado',
    'Falla inversores',
    'Acortas cables de acero',
    'Brazo mecanico paracaídas',
    'Cuñas mal estado'
  ],
  'CABINA': [
    'Falla pulsadores',
    'Falta alarma de puerta abierta',
    'Falla doble circuito de luz',
    'Pulsador no funciona'
  ],
  'PUERTAS': [
    'Cerradura falso contacto',
    'Mecanismo duro',
    'Falla barrera infrarroja'
  ]
};

export default function TechReport({ claim, onClose }) {
  const { markLeft } = useApp();
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSubFaults, setSelectedSubFaults] = useState([]);
  const [unit, setUnit] = useState(claim.unit || 'Ascensor 1');
  const [notes, setNotes] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [photos, setPhotos] = useState([]);
  const [signature, setSignature] = useState(null);
  const [noSignReason, setNoSignReason] = useState(null);
  const [needsBudget, setNeedsBudget] = useState(null);
  const [step, setStep] = useState(1); // 1=fault, 2=photos, 3=sign
  const [done, setDone] = useState(false);

  const toggleSubFault = (f) => {
    setSelectedSubFaults(prev => 
      prev.includes(f) ? prev.filter(item => item !== f) : [...prev, f]
    );
  };

  const handleVoiceNote = () => {
    setIsRecording(true);
    setTimeout(() => {
      setNotes(prev => prev + (prev ? ' ' : '') + '[Transcripción: Equipo operativo]');
      setIsRecording(false);
    }, 2000);
  };

  const canProceed1 = selectedSubFaults.length > 0 && unit && needsBudget !== null;
  const canFinish = (signature || noSignReason) && canProceed1;

  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = ev => {
        setPhotos(prev => [...prev, { url: ev.target.result, label: file.name }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFinish = () => {
    markLeft(claim.id, {
      fault: selectedSubFaults.join(', '),
      category: selectedCategory,
      unit,
      photos,
      notes,
      signature,
      signedBy: signature ? 'Encargado/Propietario' : null,
      noSignatureReason: noSignReason,
      needsBudget,
    });
    setDone(true);
    setTimeout(() => onClose(), 2000);
  };

  if (done) {
    return (
      <div className="modal-overlay">
        <div className="modal" style={{ textAlign: 'center' }}>
          <div className="report-done-icon">✅</div>
          <div className="modal-title" style={{ justifyContent: 'center' }}>¡Remito Generado!</div>
          <p className="text-secondary">El servicio fue cerrado correctamente.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal tech-report-modal">
        <div className="report-steps">
          {[1, 2, 3].map(s => (
            <div key={s} className={`report-step ${step === s ? 'active' : step > s ? 'done' : ''}`}>
              <div className="report-step-dot">{step > s ? '✓' : s}</div>
              <span>{s === 1 ? 'Falla' : s === 2 ? 'Fotos' : 'Firma'}</span>
            </div>
          ))}
        </div>

        {step === 1 && (
          <div className="fade-in">
            <div className="modal-title mb-4">¿Dónde está la falla?</div>
            
            <div className="fault-category-grid mb-6">
              {Object.keys(CATEGORIZED_FAULTS).map(cat => (
                <button 
                  key={cat}
                  className={`category-btn ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setSelectedSubFaults([]); // Reset sub-faults when category changes or re-clicks
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            {selectedCategory && (
              <div className="form-group fade-in">
                <label className="form-label">Detalle en {selectedCategory}</label>
                <div className="subfault-list">
                  {CATEGORIZED_FAULTS[selectedCategory].map(f => (
                    <button
                      type="button"
                      key={f}
                      className={`subfault-option ${selectedSubFaults.includes(f) ? 'selected' : ''}`}
                      onClick={() => toggleSubFault(f)}
                    >
                      {f} {selectedSubFaults.includes(f) && '✓'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="form-group mb-4">
              <label className="form-label">¿Requiere Presupuesto?</label>
              <div className="flex gap-3 mb-3">
                <button 
                  type="button" 
                  className={`btn flex-1 btn-touch ${needsBudget === true ? 'btn-active-amber' : 'btn-ghost border'}`}
                  onClick={() => setNeedsBudget(true)}
                >SÍ</button>
                <button 
                  type="button" 
                  className={`btn flex-1 btn-touch ${needsBudget === false ? 'btn-active-blue' : 'btn-ghost border'}`}
                  onClick={() => setNeedsBudget(false)}
                >NO</button>
              </div>
              
              {needsBudget === true && (
                <div className="fade-in">
                  <label className="form-label text-xs">Materiales / Tareas a presupuestar</label>
                  <textarea 
                    className="form-textarea" 
                    placeholder="Ej: Cambio de pulsador 1er piso, cable de acero 10mm..."
                    style={{ minHeight: 60 }}
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                  />
                </div>
              )}
            </div>

            <button className="btn btn-primary w-full btn-touch" disabled={!canProceed1} onClick={() => setStep(2)}>
              Siguiente: Evidencia Visual →
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="fade-in">
            <div className="modal-title mb-1">Fotos del Servicio</div>
            <p className="text-secondary text-sm mb-4">Mínimo una foto de la reparación.</p>
            <div className="photos-area">
              {photos.map((p, i) => (
                <div key={i} className="photo-thumb">
                  <img src={p.url} alt={p.label} />
                </div>
              ))}
              {photos.length < 4 && (
                <label className="photo-upload-btn">
                  <Camera size={32} />
                  <span className="text-xs font-bold">CARGAR FOTO</span>
                  <input type="file" accept="image/*" capture="environment" onChange={handlePhotoUpload} style={{ display: 'none' }} multiple />
                </label>
              )}
            </div>
            
            <div className="form-group">
               <label className="form-label">Notas rápidas</label>
               <textarea 
                className="form-textarea" 
                value={notes} 
                onChange={e => setNotes(e.target.value)} 
                placeholder="Ej: Se ajustó el contacto, el equipo quedó OK." 
              />
            </div>

            <div className="flex gap-3">
              <button className="btn btn-ghost" onClick={() => setStep(1)}>← Atrás</button>
              <button className="btn btn-primary flex-1 btn-touch" disabled={photos.length === 0} onClick={() => setStep(3)}>
                Siguiente: Firma →
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="fade-in">
            <div className="modal-title mb-1">Remito Digital</div>
            <p className="text-secondary text-sm mb-4">Firma del encargado o propietario.</p>
            
            <div className="signature-container">
              <SignaturePad
                onSign={sig => setSignature(sig)}
                onNoSign={reason => setNoSignReason(reason)}
              />
            </div>

            <div className="flex gap-3 mt-6">
              <button className="btn btn-ghost" onClick={() => setStep(2)}>← Atrás</button>
              <button
                className="btn btn-primary flex-1 btn-touch"
                disabled={!canFinish}
                onClick={handleFinish}
              >
                ✓ FINALIZAR Y ENVIAR
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .tech-report-modal { maxWidth: 480px; width: 95%; padding: 24px; }
        .report-steps { display: flex; justify-content: center; margin-bottom: 30px; }
        .report-step { flex: 1; text-align: center; position: relative; }
        .report-step::after { content: ''; position: absolute; top: 14px; left: 50%; width: 100%; height: 2px; background: var(--border); z-index: -1; }
        .report-step:last-child::after { display: none; }
        .report-step-dot { width: 30px; height: 30px; background: var(--bg-card); border: 2px solid var(--border); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 4px; font-weight: bold; font-size: 0.8rem; }
        .report-step.active .report-step-dot { border-color: var(--amber); color: var(--amber); box-shadow: 0 0 0 4px var(--amber-dim); }
        .report-step.done .report-step-dot { background: var(--green); border-color: var(--green); color: white; }
        .report-step span { font-size: 0.65rem; font-weight: 700; text-transform: uppercase; color: var(--text-muted); }
        .report-step.active span { color: var(--text-primary); }

        .fault-category-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .category-btn { 
          padding: 20px 10px; 
          background: white; 
          border: 1px solid var(--border); 
          border-radius: 12px; 
          font-family: var(--font-display); 
          font-weight: 800; 
          font-size: 0.8rem;
          color: var(--text-primary);
          box-shadow: var(--shadow-sm);
          transition: all 0.2s;
        }
        .category-btn.active { 
          background: var(--amber); 
          color: white; 
          border-color: var(--amber); 
          transform: scale(1.02);
          box-shadow: 0 4px 12px rgba(245,158,11,0.3);
        }

        .subfault-list { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
        .subfault-option { 
          padding: 14px; 
          background: var(--bg-input); 
          border: 1px solid var(--border); 
          border-radius: 8px; 
          text-align: left; 
          font-size: 0.85rem;
          font-weight: 500;
        }
        .subfault-option.selected { 
          background: var(--amber-dim); 
          border-color: var(--amber); 
          color: var(--amber);
          font-weight: 700;
        }

        .btn-active-amber { background: var(--amber); color: white; border: none; }
        .btn-active-blue { background: var(--blue); color: white; border: none; }

        .photos-area { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 20px; }
        .photo-thumb { aspect-ratio: 4/3; border-radius: 8px; overflow: hidden; background: #000; }
        .photo-thumb img { width: 100%; height: 100%; object-fit: cover; }
        .photo-upload-btn { 
          aspect-ratio: 4/3; 
          background: var(--bg-raised); 
          border: 2px dashed var(--border); 
          border-radius: 8px; 
          display: flex; 
          flex-direction: column; 
          align-items: center; 
          justify-content: center; 
          gap: 8px; 
          color: var(--text-muted); 
        }
        
        .signature-container {
          background: white;
          border: 1px solid var(--border);
          border-radius: 12px;
          overflow: hidden;
        }

        .report-done-icon { font-size: 4rem; margin-bottom: 16px; }
      `}</style>
    </div>
  );
}
