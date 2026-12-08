import { list, get, insert, update, setOrder } from './store.js';

const LOC = { TECNICO: 'tecnico', EDIFICIO: 'edificio', OFICINA: 'oficina' };

export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

const uid = (prefix) => `${prefix}${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

function sortedMovements() {
  return list('toolMovements').sort((a, b) => new Date(b.date) - new Date(a.date));
}

function sortedInspections() {
  return list('inspections').sort((a, b) => new Date(b.date) - new Date(a.date));
}

export function toolsState() {
  return { tools: list('tools'), toolMovements: sortedMovements() };
}

export function buildState() {
  return {
    claims: list('claims'),
    tools: list('tools'),
    toolMovements: sortedMovements(),
    problems: list('problems'),
    inspections: sortedInspections(),
  };
}

function moveToolInternal(toolId, toType, toId, user) {
  const tool = get('tools', toolId);
  if (!tool) return null;

  const now = new Date().toISOString();
  const movement = {
    id: uid('tm'),
    toolId,
    date: now,
    from: { ...tool.location },
    to: { type: toType, id: toId },
    user: user || 'SISTEMA',
  };

  tool.location = { type: toType, id: toId, since: now };
  update('tools', tool);
  insert('toolMovements', movement, movement.id);
  return { tool, movement };
}

function returnTools(claim, technicianId, reason) {
  if (!claim.toolIds?.length || !technicianId) return;
  claim.toolIds.forEach((toolId) => {
    const tool = get('tools', toolId);
    if (tool && tool.location?.type === LOC.TECNICO && tool.location?.id === technicianId) {
      moveToolInternal(toolId, LOC.OFICINA, 'oficina', reason);
    }
  });
}

export function createClaim(fields) {
  if (!fields.buildingId || !fields.problem) {
    throw httpError(400, 'buildingId y problem son obligatorios');
  }
  const now = new Date().toISOString();
  const claim = {
    id: uid('c'),
    buildingId: fields.buildingId,
    problem: fields.problem,
    priority: fields.priority || 'normal',
    status: 'pending',
    technicianId: null,
    unit: fields.unit || 'Ascensor 1',
    timestamps: { assigned: null, arrived: null, left: null },
    toolIds: Array.isArray(fields.toolIds) ? fields.toolIds : [],
    report: null,
    remito: null,
    createdAt: now,
    notes: fields.notes || '',
  };
  insert('claims', claim, claim.id, -Date.now());
  return { claim };
}

function getClaimOrThrow(id) {
  const claim = get('claims', id);
  if (!claim) throw httpError(404, 'Reclamo no encontrado');
  return claim;
}

export function getClaim(id) {
  return get('claims', id);
}

export function updateClaimFields(id, updates) {
  const claim = getClaimOrThrow(id);
  const allowed = ['buildingId', 'problem', 'priority', 'unit', 'notes', 'toolIds'];
  for (const key of allowed) {
    if (key in updates) claim[key] = updates[key];
  }
  update('claims', claim);
  return { claim };
}

export function assignClaim(id, technicianId, order) {
  const claim = getClaimOrThrow(id);
  const previousTech = claim.technicianId;
  const isNewAssignment = Boolean(technicianId) && previousTech !== technicianId;
  const now = new Date().toISOString();

  if (technicianId) {
    claim.technicianId = technicianId;
    claim.status = isNewAssignment || claim.status === 'pending' ? 'assigned' : claim.status;
    claim.timestamps = {
      ...claim.timestamps,
      assigned: isNewAssignment ? now : claim.timestamps.assigned || now,
      arrived: isNewAssignment ? null : claim.timestamps.arrived,
      left: isNewAssignment ? null : claim.timestamps.left,
    };
  } else {
    claim.technicianId = null;
    claim.status = 'pending';
    claim.timestamps = { ...claim.timestamps, assigned: null, arrived: null };
  }
  update('claims', claim);

  if (claim.toolIds?.length) {
    if (isNewAssignment) {
      claim.toolIds.forEach((toolId) =>
        moveToolInternal(toolId, LOC.TECNICO, technicianId, 'ASIGNACION_RECLAMO'),
      );
    } else if (!technicianId && previousTech) {
      returnTools(claim, previousTech, 'LIBERACION_RECLAMO');
    }
  }

  if (Array.isArray(order) && order.length) {
    setOrder('claims', order);
  }

  return { claim, ...toolsState() };
}

export function transitClaim(id) {
  const claim = getClaimOrThrow(id);
  if (claim.status === 'assigned' || claim.status === 'transit') {
    claim.status = 'transit';
    update('claims', claim);
  }
  return { claim };
}

export function arriveClaim(id) {
  const claim = getClaimOrThrow(id);
  claim.status = 'onsite';
  claim.timestamps = { ...claim.timestamps, arrived: new Date().toISOString() };
  update('claims', claim);
  return { claim };
}

export function releaseClaim(id) {
  const claim = getClaimOrThrow(id);
  const previousTech = claim.technicianId;
  claim.technicianId = null;
  claim.status = 'pending';
  claim.timestamps = { ...claim.timestamps, assigned: null, arrived: null };
  update('claims', claim);
  returnTools(claim, previousTech, 'LIBERACION_RECLAMO');
  return { claim, ...toolsState() };
}

export function scheduleClaim(id) {
  const claim = getClaimOrThrow(id);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  claim.status = 'pending';
  claim.technicianId = null;
  claim.scheduledFor = tomorrow.toISOString();
  claim.timestamps = { ...claim.timestamps, assigned: null, arrived: null };
  update('claims', claim);
  return { claim };
}

export function completeClaim(id, report) {
  const claim = getClaimOrThrow(id);
  const previousTech = claim.technicianId;
  const now = new Date().toISOString();
  const year = new Date().getFullYear();
  const number = `R-${year}-${Math.floor(1000 + Math.random() * 9000)}`;

  claim.status = 'done';
  claim.timestamps = { ...claim.timestamps, left: now };
  claim.report = report || claim.report || null;
  claim.remito = {
    id: uid('r'),
    number,
    generatedAt: now,
    billed: false,
    amount: null,
  };
  update('claims', claim);
  returnTools(claim, previousTech, 'CIERRE_SERVICIO');
  return { claim, ...toolsState() };
}

export function billClaim(id, amount) {
  const claim = getClaimOrThrow(id);
  if (!claim.remito) throw httpError(400, 'El reclamo no tiene remito');
  claim.remito = { ...claim.remito, billed: true, amount };
  update('claims', claim);
  return { claim };
}

export function setQuoteClaim(id, quoteId, quote) {
  const claim = getClaimOrThrow(id);
  claim.quoteId = quoteId;
  claim.quote = quote;
  update('claims', claim);
  return { claim };
}

export function addProblem(problem) {
  if (!problem?.value) throw httpError(400, 'El tipo de problema necesita un nombre');
  const record = {
    value: problem.value,
    priority: problem.priority || 'normal',
    icon: problem.icon || '📋',
  };
  insert('problems', record, record.value);
  return { problems: list('problems') };
}

export function createInspection(record) {
  if (!record?.buildingId) throw httpError(400, 'buildingId es obligatorio');
  const now = new Date();
  const year = now.getFullYear();
  const inspection = {
    id: record.id || uid('insp'),
    buildingId: record.buildingId,
    date: record.date || now.toISOString(),
    engineer: record.engineer || 'Ing. Roberto M.',
    certificate: record.certificate || `CERT-${year}-${Math.floor(1000 + Math.random() * 9000)}`,
    notes: record.notes || '',
  };
  insert('inspections', inspection, inspection.id, -Date.now());
  return { inspection, inspections: sortedInspections() };
}

export function moveTool(toolId, type, locationId, user) {
  const result = moveToolInternal(toolId, type, locationId, user);
  if (!result) throw httpError(404, 'Herramienta no encontrada');
  return { tool: result.tool, ...toolsState() };
}
