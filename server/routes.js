import { Router } from 'express';
import { authenticate, requireRole } from './auth.js';
import { ROLES } from './roles.js';
import * as logic from './logic.js';

export const dataRouter = Router();

dataRouter.use(authenticate);

const adminOnly = requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN);

const handle = (fn) => (req, res) => {
  try {
    const result = fn(req, res);
    if (result !== undefined && !res.headersSent) res.json(result);
  } catch (err) {
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: err.message || 'Error interno' });
  }
};

function canOperateClaim(req, res, next) {
  const claim = logic.getClaim(req.params.id);
  if (!claim) return res.status(404).json({ error: 'Reclamo no encontrado' });
  const isAdmin = req.user.role === ROLES.SUPER_ADMIN || req.user.role === ROLES.ADMIN;
  if (!isAdmin && claim.technicianId !== req.user.technicianId) {
    return res.status(403).json({ error: 'No autorizado sobre este reclamo' });
  }
  return next();
}

dataRouter.get('/state', handle(() => logic.buildState()));

dataRouter.post('/claims', adminOnly, handle((req) => logic.createClaim(req.body || {})));

dataRouter.patch(
  '/claims/:id',
  adminOnly,
  handle((req) => logic.updateClaimFields(req.params.id, req.body || {})),
);

dataRouter.post(
  '/claims/:id/assign',
  adminOnly,
  handle((req) => logic.assignClaim(req.params.id, req.body?.technicianId ?? null, req.body?.order)),
);

dataRouter.post(
  '/claims/:id/transit',
  canOperateClaim,
  handle((req) => logic.transitClaim(req.params.id)),
);

dataRouter.post(
  '/claims/:id/arrive',
  canOperateClaim,
  handle((req) => logic.arriveClaim(req.params.id)),
);

dataRouter.post(
  '/claims/:id/release',
  canOperateClaim,
  handle((req) => logic.releaseClaim(req.params.id)),
);

dataRouter.post(
  '/claims/:id/schedule',
  canOperateClaim,
  handle((req) => logic.scheduleClaim(req.params.id)),
);

dataRouter.post(
  '/claims/:id/complete',
  canOperateClaim,
  handle((req) => logic.completeClaim(req.params.id, req.body?.report ?? null)),
);

dataRouter.post(
  '/claims/:id/bill',
  adminOnly,
  handle((req) => logic.billClaim(req.params.id, req.body?.amount ?? 0)),
);

dataRouter.post(
  '/claims/:id/quote',
  adminOnly,
  handle((req) => logic.setQuoteClaim(req.params.id, req.body?.quoteId, req.body?.quote)),
);

dataRouter.post('/problems', adminOnly, handle((req) => logic.addProblem(req.body || {})));

dataRouter.post(
  '/inspections',
  adminOnly,
  handle((req) => logic.createInspection(req.body || {})),
);

dataRouter.post(
  '/tools/:id/move',
  handle((req) => {
    const { type, locationId, user } = req.body || {};
    if (!type) throw logic.httpError(400, 'type es obligatorio');
    return logic.moveTool(req.params.id, type, locationId, user);
  }),
);
