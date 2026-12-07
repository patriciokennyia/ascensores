import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Printer, X } from 'lucide-react';
import { getBuildingById } from '../data/buildings';
import { getTechById } from '../data/technicians';

const money = (n) => `$${Number(n || 0).toLocaleString('es-AR')}`;
const fmt = (iso, pattern = 'dd/MM/yyyy HH:mm') =>
  iso ? format(new Date(iso), pattern, { locale: es }) : '—';

export default function PrintDocument({ type, claim, quote, onClose }) {
  useEffect(() => {
    document.body.classList.add('print-doc-open');
    return () => document.body.classList.remove('print-doc-open');
  }, []);

  const building = getBuildingById(claim?.buildingId);
  const tech = getTechById(claim?.technicianId);
  const isRemito = type === 'remito';
  const number = isRemito ? claim?.remito?.number : quote?.number;
  const date = isRemito ? claim?.remito?.generatedAt : quote?.generatedAt;

  return createPortal(
    <div className="print-root">
      <div className="print-toolbar">
        <button className="btn btn-primary" onClick={() => window.print()}>
          <Printer size={16} /> Imprimir / Guardar PDF
        </button>
        <button className="btn btn-ghost border" onClick={onClose}>
          <X size={16} /> Cerrar
        </button>
      </div>

      <div className="print-page">
        <header className="doc-head">
          <div className="doc-brand">
            <div className="doc-logo">DRP</div>
            <div>
              <div className="doc-company">DRP Ascensores</div>
              <div className="doc-tagline">Servicio técnico · Mantenimiento · Reparación</div>
            </div>
          </div>
          <div className="doc-meta">
            <div className="doc-type">{isRemito ? 'REMITO DE SERVICIO' : 'PRESUPUESTO'}</div>
            <div className="doc-number">N° {number || '—'}</div>
            <div className="doc-date">{fmt(date, 'dd/MM/yyyy')}</div>
          </div>
        </header>

        <section className="doc-grid">
          <div>
            <div className="doc-label">Cliente / Edificio</div>
            <div className="doc-strong">{building?.name || '—'}</div>
            <div className="doc-muted">
              {building?.neighborhood || '—'} · {building?.floors ?? '—'} pisos · {building?.units ?? '—'} unidades
            </div>
          </div>
          <div>
            <div className="doc-label">Equipo</div>
            <div className="doc-strong">{claim?.unit || '—'}</div>
            <div className="doc-muted">{claim?.problem || '—'}</div>
          </div>
        </section>

        {isRemito ? (
          <>
            <section className="doc-section">
              <div className="doc-label">Detalle del trabajo</div>
              <table className="doc-table">
                <tbody>
                  <tr>
                    <th>Categoría</th>
                    <td>{claim?.report?.category || '—'}</td>
                  </tr>
                  <tr>
                    <th>Tarea realizada</th>
                    <td>{claim?.report?.fault || '—'}</td>
                  </tr>
                  <tr>
                    <th>Observaciones</th>
                    <td>{claim?.report?.notes || 'Sin observaciones.'}</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="doc-grid">
              <div>
                <div className="doc-label">Técnico responsable</div>
                <div className="doc-strong">
                  {tech ? `${tech.name} ${tech.lastName}` : '—'}
                </div>
                <div className="doc-muted">{tech?.phone || ''}</div>
              </div>
              <div>
                <div className="doc-label">Fechas</div>
                <div className="doc-muted doc-dates">
                  <span>Asignado: {fmt(claim?.timestamps?.assigned)}</span>
                  <span>Llegada: {fmt(claim?.timestamps?.arrived)}</span>
                  <span>Salida: {fmt(claim?.timestamps?.left)}</span>
                </div>
              </div>
            </section>

            <section className="doc-sign">
              <div className="doc-sign-box">
                {claim?.report?.signature ? (
                  <img src={claim.report.signature} alt="Firma" className="doc-sign-img" />
                ) : (
                  <div className="doc-sign-empty">
                    {claim?.report?.noSignatureReason
                      ? `Sin firma: ${claim.report.noSignatureReason}`
                      : 'Sin firma registrada'}
                  </div>
                )}
                <div className="doc-sign-line" />
                <div className="doc-sign-caption">
                  {claim?.report?.signedBy || 'Firma del encargado'}
                </div>
              </div>
              <div className="doc-total-box">
                <div className="doc-label">Importe</div>
                <div className="doc-total">
                  {claim?.remito?.amount ? money(claim.remito.amount) : claim?.remito?.billed ? '—' : 'A facturar'}
                </div>
                <div className={`doc-status ${claim?.remito?.billed ? 'is-ok' : 'is-pending'}`}>
                  {claim?.remito?.billed ? 'FACTURADO' : 'PENDIENTE DE FACTURACIÓN'}
                </div>
              </div>
            </section>
          </>
        ) : (
          <>
            <section className="doc-section">
              <div className="doc-label">Detalle del presupuesto</div>
              <table className="doc-table doc-table-items">
                <thead>
                  <tr>
                    <th>Descripción</th>
                    <th className="ta-r">Importe</th>
                  </tr>
                </thead>
                <tbody>
                  {(quote?.items || []).map((item, i) => (
                    <tr key={i}>
                      <td>{item.desc}</td>
                      <td className="ta-r">{money(item.price)}</td>
                    </tr>
                  ))}
                  <tr className="doc-total-row">
                    <td>TOTAL ESTIMADO</td>
                    <td className="ta-r">{money(quote?.total)}</td>
                  </tr>
                </tbody>
              </table>
            </section>

            {quote?.terms && (
              <section className="doc-section">
                <div className="doc-label">Términos y condiciones</div>
                <p className="doc-notes">{quote.terms}</p>
              </section>
            )}

            <section className="doc-sign">
              <div className="doc-sign-box">
                <div className="doc-sign-line" />
                <div className="doc-sign-caption">Conformidad del cliente</div>
              </div>
              <div className="doc-total-box">
                <div className="doc-label">Total estimado</div>
                <div className="doc-total">{money(quote?.total)}</div>
                <div className="doc-muted">{quote?.templateName}</div>
              </div>
            </section>
          </>
        )}

        <footer className="doc-footer">
          Documento generado por DRP Ascensores · {fmt(new Date().toISOString())}
        </footer>
      </div>

      <style>{`
        .print-root {
          position: fixed;
          inset: 0;
          z-index: 10000;
          background: rgba(15, 23, 42, 0.6);
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 24px;
          overflow: auto;
          -webkit-backdrop-filter: blur(3px);
          backdrop-filter: blur(3px);
        }
        .print-toolbar { display: flex; gap: 10px; margin-bottom: 16px; }
        .print-page {
          width: 100%;
          max-width: 740px;
          background: #ffffff;
          color: #111827;
          padding: 48px;
          border-radius: 10px;
          box-shadow: 0 24px 70px rgba(0, 0, 0, 0.4);
          font-family: 'Helvetica Neue', Arial, sans-serif;
          font-size: 13px;
          line-height: 1.5;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        .doc-head {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 24px;
          padding-bottom: 18px;
          border-bottom: 3px solid #0f172a;
          margin-bottom: 24px;
        }
        .doc-brand { display: flex; gap: 12px; align-items: center; }
        .doc-logo {
          width: 44px; height: 44px; border-radius: 10px;
          background: #0f172a; color: #fff;
          display: flex; align-items: center; justify-content: center;
          font-weight: 900; letter-spacing: 0.05em;
        }
        .doc-company { font-size: 18px; font-weight: 800; letter-spacing: 0.02em; }
        .doc-tagline { font-size: 11px; color: #64748b; }
        .doc-meta { text-align: right; }
        .doc-type { font-size: 15px; font-weight: 900; letter-spacing: 0.08em; color: #0f172a; }
        .doc-number { font-size: 13px; font-weight: 700; color: #b45309; }
        .doc-date { font-size: 12px; color: #64748b; }
        .doc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
        .doc-label {
          font-size: 9.5px; font-weight: 800; letter-spacing: 0.12em;
          text-transform: uppercase; color: #64748b; margin-bottom: 4px;
        }
        .doc-strong { font-weight: 700; font-size: 14px; }
        .doc-muted { color: #475569; font-size: 12px; }
        .doc-dates { display: flex; flex-direction: column; gap: 2px; }
        .doc-section { margin-bottom: 20px; }
        .doc-table { width: 100%; border-collapse: collapse; }
        .doc-table th, .doc-table td {
          text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0;
          font-size: 12.5px; vertical-align: top;
        }
        .doc-table th { width: 34%; color: #475569; font-weight: 600; }
        .doc-table-items thead th {
          background: #f1f5f9; color: #0f172a; font-weight: 800;
          border-bottom: 2px solid #cbd5e1;
        }
        .doc-table-items th { width: auto; }
        .ta-r { text-align: right !important; }
        .doc-total-row td {
          font-weight: 900; font-size: 14px; padding-top: 12px;
          border-top: 2px solid #0f172a; border-bottom: none;
        }
        .doc-notes { margin: 0; color: #334155; font-size: 12.5px; white-space: pre-wrap; }
        .doc-sign {
          display: flex; justify-content: space-between; gap: 32px;
          margin-top: 36px; page-break-inside: avoid;
        }
        .doc-sign-box { flex: 1; min-height: 90px; display: flex; flex-direction: column; justify-content: flex-end; }
        .doc-sign-img { max-height: 70px; max-width: 220px; object-fit: contain; margin-bottom: -4px; }
        .doc-sign-empty { font-size: 11.5px; color: #94a3b8; font-style: italic; }
        .doc-sign-line { border-top: 1px solid #0f172a; margin-top: 8px; }
        .doc-sign-caption { font-size: 11px; color: #475569; margin-top: 4px; }
        .doc-total-box { text-align: right; min-width: 180px; }
        .doc-total { font-size: 22px; font-weight: 900; color: #0f172a; }
        .doc-status { display: inline-block; margin-top: 6px; padding: 3px 10px; border-radius: 999px; font-size: 10px; font-weight: 800; letter-spacing: 0.06em; }
        .doc-status.is-ok { background: #dcfce7; color: #15803d; }
        .doc-status.is-pending { background: #fef3c7; color: #b45309; }
        .doc-footer {
          margin-top: 32px; padding-top: 12px; border-top: 1px solid #e2e8f0;
          font-size: 10.5px; color: #94a3b8; text-align: center;
        }
        @media (max-width: 640px) {
          .print-root { padding: 10px; }
          .print-page { padding: 24px; }
          .doc-grid { grid-template-columns: 1fr; }
          .doc-sign { flex-direction: column; gap: 24px; }
          .doc-total-box { text-align: left; }
        }
        @media print {
          body.print-doc-open > *:not(.print-root) { display: none !important; }
          body.print-doc-open { background: #fff !important; }
          .print-root {
            position: static !important; inset: auto !important; z-index: auto !important;
            background: #fff !important; display: block !important;
            padding: 0 !important; overflow: visible !important;
            -webkit-backdrop-filter: none !important; backdrop-filter: none !important;
          }
          .print-toolbar { display: none !important; }
          .print-page {
            box-shadow: none !important; border-radius: 0 !important;
            max-width: 100% !important; width: 100% !important; padding: 0 !important;
          }
          @page { margin: 16mm; }
        }
      `}</style>
    </div>,
    document.body,
  );
}
