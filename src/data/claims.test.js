import { describe, expect, it } from 'vitest';
import { initialClaims } from './claims';
import { buildings } from './buildings';
import { initialTools } from './tools';
import { technicians } from './technicians';

const buildingIds = new Set(buildings.map((b) => b.id));
const techIds = new Set(technicians.map((t) => t.id));
const toolIds = new Set(initialTools.map((t) => t.id));

describe('datos semilla de reclamos', () => {
  it('tiene ids únicos', () => {
    const ids = initialClaims.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('referencia edificios, técnicos y herramientas existentes', () => {
    initialClaims.forEach((c) => {
      expect(buildingIds.has(c.buildingId)).toBe(true);
      if (c.technicianId) expect(techIds.has(c.technicianId)).toBe(true);
      (c.toolIds || []).forEach((id) => expect(toolIds.has(id)).toBe(true));
    });
  });

  it('los reclamos cerrados tienen remito', () => {
    initialClaims
      .filter((c) => c.status === 'done')
      .forEach((c) => expect(c.remito).not.toBeNull());
  });

  it('cubre estados y casos clave para la demo', () => {
    const statuses = new Set(initialClaims.map((c) => c.status));
    expect(statuses.has('pending')).toBe(true);
    expect(statuses.has('assigned')).toBe(true);
    expect(statuses.has('transit')).toBe(true);
    expect(statuses.has('onsite')).toBe(true);
    expect(statuses.has('done')).toBe(true);

    expect(initialClaims.some((c) => c.priority === 'critical')).toBe(true);
    expect(initialClaims.some((c) => c.report?.needsBudget)).toBe(true);
    expect(initialClaims.some((c) => c.report?.noSignatureReason)).toBe(true);
    expect(initialClaims.some((c) => (c.toolIds || []).length > 0)).toBe(true);
    expect(initialClaims.some((c) => c.remito?.billed === true)).toBe(true);
    expect(initialClaims.some((c) => c.remito && c.remito.billed === false)).toBe(true);
  });
});
