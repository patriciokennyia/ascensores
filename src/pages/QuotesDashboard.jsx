import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { getBuildingById } from '../data/buildings';
import { quoteTemplates } from '../data/quoteTemplates';
import { FileText, Search, ArrowRight, Printer } from 'lucide-react';
import { format } from 'date-fns';
import PrintDocument from '../components/PrintDocument';

export default function QuotesDashboard() {
  const { claims, updateClaim } = useApp();
  const [search, setSearch] = useState('');
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [utility, setUtility] = useState(30); // 30% default
  const [printData, setPrintData] = useState(null);

  // Claims that need budget and are finished/onsite
  const pendingQuotes = claims.filter(c => c.report?.needsBudget && !c.quoteId);
  const emittedQuotes = claims
    .filter(c => c.quote)
    .sort((a, b) => new Date(b.quote.generatedAt) - new Date(a.quote.generatedAt));

  const filtered = pendingQuotes.filter(c => {
    const b = getBuildingById(c.buildingId);
    return b?.name.toLowerCase().includes(search.toLowerCase());
  });

  const buildQuote = (number) => {
    const items = selectedTemplate.items.map(item => ({
      desc: item.desc,
      price: Math.round(item.price * (1 + utility / 100)),
    }));
    return {
      number,
      generatedAt: new Date().toISOString(),
      templateName: selectedTemplate.name,
      items,
      utility,
      total: items.reduce((sum, item) => sum + item.price, 0),
      terms: selectedTemplate.terms,
    };
  };

  const handleGenerate = () => {
    if (!selectedClaim || !selectedTemplate) return;
    const number = `P-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const quote = buildQuote(number);
    updateClaim(selectedClaim.id, { quoteId: quote.number, quote });
    setPrintData({ claim: selectedClaim, quote });
    setSelectedClaim(null);
    setSelectedTemplate(null);
  };

  const handleDraft = () => {
    if (!selectedClaim || !selectedTemplate) return;
    setPrintData({ claim: selectedClaim, quote: buildQuote('BORRADOR') });
  };

  const calculateTotal = (items) => {
    const subtotal = items.reduce((sum, item) => sum + item.price, 0);
    return subtotal * (1 + utility / 100);
  };

  return (
    <div className="app-main">
      <div className="section-header mb-6">
        <div>
          <h1 className="page-title display">Gestión de Presupuestos</h1>
          <p className="text-secondary text-sm">Automatización de ofertas comerciales basadas en reportes técnicos.</p>
        </div>
        <div className="stats-mini">
          <div className="stat-pill">
            <span className="stat-label">Pendientes</span>
            <span className="stat-val text-amber">{pendingQuotes.length}</span>
          </div>
          <div className="stat-pill">
            <span className="stat-label">Emitidos</span>
            <span className="stat-val" style={{ color: 'var(--green)' }}>{emittedQuotes.length}</span>
          </div>
        </div>
      </div>

      <div className="grid-layout">
        {/* Left: List of pendings */}
        <div className="list-section">
          <div className="form-group mb-4" style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              className="form-input" 
              style={{ paddingLeft: 36 }}
              placeholder="Buscar edificio..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="quotes-list">
            {filtered.length === 0 ? (
              <div className="empty-state">Sin presupuestos pendientes.</div>
            ) : (
              filtered.map(c => {
                const b = getBuildingById(c.buildingId);
                return (
                  <div 
                    key={c.id} 
                    className={`quote-item-card ${selectedClaim?.id === c.id ? 'active' : ''}`}
                    onClick={() => setSelectedClaim(c)}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-bold">{b?.name}</div>
                        <div className="text-xs text-muted">{c.unit} · {format(new Date(c.createdAt), 'dd/MM/yy')}</div>
                      </div>
                      <ArrowRight size={14} className="arrow-icon" />
                    </div>
                    <div className="tech-notes mt-2 text-xs italic opacity-70">
                      "{c.report?.notes || 'Sin detalles'}"
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Assembly area */}
        <div className="editor-section">
          {selectedClaim ? (
            <div className="quote-editor fade-in">
              <h2 className="editor-title">Configurar Presupuesto</h2>
              
              <div className="editor-group">
                <label className="form-label">1. Seleccionar Modelo Predefinido</label>
                <div className="template-grid">
                  {quoteTemplates.map(t => (
                    <button 
                      key={t.id} 
                      className={`template-btn ${selectedTemplate?.id === t.id ? 'active' : ''}`}
                      onClick={() => setSelectedTemplate(t)}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>

              {selectedTemplate && (
                <div className="fade-in">
                  <div className="editor-group">
                    <label className="form-label">2. Ajuste de Utilidad (%)</label>
                    <div className="flex items-center gap-4">
                      <input 
                        type="range" min="10" max="100" step="5" 
                        value={utility} 
                        onChange={e => setUtility(parseInt(e.target.value))}
                        className="flex-1"
                      />
                      <span className="font-bold text-amber">{utility}%</span>
                    </div>
                  </div>

                  <div className="quote-preview-box">
                    <div className="preview-header">
                      <div className="preview-title">PREVISUALIZACIÓN</div>
                      <div className="preview-address">{getBuildingById(selectedClaim.buildingId)?.name}</div>
                    </div>
                    <div className="preview-body">
                      {selectedTemplate.items.map((item, i) => (
                        <div key={i} className="flex justify-between py-1 border-b text-sm">
                          <span>{item.desc}</span>
                          <span className="font-mono">${(item.price * (1 + utility/100)).toLocaleString()}</span>
                        </div>
                      ))}
                      <div className="flex justify-between mt-4 font-bold text-base border-t pt-2">
                        <span>TOTAL ESTIMADO</span>
                        <span className="text-amber">${calculateTotal(selectedTemplate.items).toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="preview-footer text-xs text-muted mt-3">
                      {selectedTemplate.terms}
                    </div>
                  </div>

                  <div className="quote-actions">
                    <button className="btn btn-ghost border" onClick={handleDraft}>
                      <Printer size={16} /> Imprimir borrador
                    </button>
                    <button className="btn btn-primary flex-1" onClick={handleGenerate}>
                      Generar presupuesto
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="editor-placeholder">
              <FileText size={48} opacity={0.2} />
              <p>Seleccioná un reclamo pendiente para generar su presupuesto.</p>
            </div>
          )}
        </div>
      </div>

      {emittedQuotes.length > 0 && (
        <div className="mt-6">
          <div className="section-title mb-3">Presupuestos emitidos</div>
          <div className="billing-done-table">
            <table className="history-table">
              <thead>
                <tr>
                  <th>N°</th>
                  <th>Edificio</th>
                  <th>Modelo</th>
                  <th>Fecha</th>
                  <th>Total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {emittedQuotes.map(c => {
                  const b = getBuildingById(c.buildingId);
                  return (
                    <tr key={c.id} className="history-row">
                      <td className="history-date">{c.quote.number}</td>
                      <td className="history-problem">{b?.name || '—'}</td>
                      <td className="text-secondary text-sm">{c.quote.templateName}</td>
                      <td className="history-date">
                        {format(new Date(c.quote.generatedAt), 'dd/MM/yy')}
                      </td>
                      <td><span className="history-time">${c.quote.total.toLocaleString('es-AR')}</span></td>
                      <td>
                        <button
                          className="btn btn-ghost border"
                          style={{ padding: '6px 10px' }}
                          onClick={() => setPrintData({ claim: c, quote: c.quote })}
                          title="Imprimir presupuesto"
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
        </div>
      )}

      {printData && (
        <PrintDocument
          type="presupuesto"
          claim={printData.claim}
          quote={printData.quote}
          onClose={() => setPrintData(null)}
        />
      )}

      <style>{`
        .grid-layout { display: grid; grid-template-columns: 320px 1fr; gap: 24px; min-height: calc(100vh - 260px); }
        .list-section { display: flex; flex-direction: column; overflow-y: auto; padding-right: 8px; }
        .quotes-list { display: flex; flex-direction: column; gap: 12px; }
        .quote-item-card { 
          background: white; 
          border: 1px solid var(--border); 
          padding: 16px; 
          border-radius: 12px; 
          cursor: pointer; 
          transition: all 0.2s;
        }
        .quote-item-card:hover { border-color: var(--amber); box-shadow: var(--shadow-sm); }
        .quote-item-card.active { border-color: var(--amber); border-left: 4px solid var(--amber); background: var(--amber-dim); }
        .arrow-icon { opacity: 0; transition: 0.2s; transform: translateX(-4px); }
        .quote-item-card:hover .arrow-icon { opacity: 1; transform: translateX(0); color: var(--amber); }

        .editor-section { background: white; border-radius: 16px; border: 1px solid var(--border); padding: 32px; overflow-y: auto; position: relative; }
        .editor-placeholder { height: 100%; min-height: 220px; display: flex; flex-direction: column; align-items: center; justify-content: center; color: var(--text-muted); text-align: center; gap: 16px; }
        .editor-title { font-family: var(--font-display); font-weight: 800; font-size: 1.4rem; margin-bottom: 24px; }
        .editor-group { margin-bottom: 24px; }
        
        .template-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; }
        .template-btn { 
          padding: 12px; 
          background: var(--bg-input); 
          border: 1px solid var(--border); 
          border-radius: 8px; 
          font-size: 0.8rem; 
          font-weight: 700; 
          text-align: center;
          transition: 0.2s;
        }
        .template-btn:hover { border-color: var(--amber); }
        .template-btn.active { background: var(--amber); color: white; border-color: var(--amber); }

        .quote-preview-box { 
          background: #f8fafc; 
          border: 2px dashed #cbd5e1; 
          padding: 24px; 
          border-radius: 12px; 
          margin-top: 32px;
          font-family: var(--font-body);
        }
        .preview-header { border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 16px; }
        .preview-title { font-family: var(--font-display); font-weight: 900; font-size: 0.7rem; color: #64748b; letter-spacing: 0.1em; }
        .preview-address { font-weight: 800; font-size: 1.1rem; }
        
        .empty-state { text-align: center; padding: 40px; color: var(--text-muted); font-size: 0.9rem; }
        
        input[type="range"] { accent-color: var(--amber); }

        .stats-mini { display: flex; gap: 10px; flex-wrap: wrap; }
        .stat-pill { background: white; border: 1px solid var(--border); border-radius: 10px; padding: 10px 14px; min-width: 90px; text-align: center; }
        .stat-label { display: block; font-size: 0.65rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); }
        .stat-val { display: block; font-family: var(--font-display); font-size: 1.4rem; font-weight: 900; line-height: 1.1; margin-top: 4px; }
        .quote-actions { display: flex; gap: 12px; margin-top: 24px; }

        .billing-done-table { border: 1px solid var(--border); border-radius: var(--radius-lg); overflow-x: auto; background: white; }
        .history-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
        .history-table th { text-align: left; padding: 12px 14px; font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); background: var(--bg-raised); border-bottom: 1px solid var(--border); }
        .history-row td { padding: 12px 14px; border-bottom: 1px solid var(--border-light); vertical-align: middle; }
        .history-row:last-child td { border-bottom: none; }
        .history-date { white-space: nowrap; color: var(--text-secondary); font-size: 0.8rem; }
        .history-problem { font-weight: 600; }
        .history-time { font-weight: 700; color: var(--text-primary); }

        @media (max-width: 900px) {
          .grid-layout { grid-template-columns: 1fr; min-height: auto; }
          .list-section { padding-right: 0; max-height: 280px; }
          .editor-section { padding: 20px; }
        }
        @media (max-width: 640px) {
          .stats-mini { width: 100%; }
          .stat-pill { flex: 1; min-width: 0; }
          .editor-section { padding: 16px; }
          .quote-preview-box { padding: 16px; }
          .quote-actions { flex-direction: column; }
          .template-grid { grid-template-columns: 1fr 1fr; }
        }
      `}</style>
    </div>
  );
}
