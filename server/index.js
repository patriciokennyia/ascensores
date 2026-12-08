import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { db, toPublicUser } from './db.js';
import { authRouter, authenticate, requireRole } from './auth.js';
import { dataRouter } from './routes.js';
import { ROLES } from './roles.js';

const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

app.use('/api/auth', authRouter);
app.use('/api', dataRouter);

app.get(
  '/api/users',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  (req, res) => {
    const rows = db
      .prepare('SELECT id, name, role, technician_id, avatar, color, description FROM users ORDER BY id')
      .all();
    res.json({ users: rows.map(toPublicUser) });
  },
);

app.use((req, res) => {
  res.status(404).json({ error: 'No encontrado' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

app.listen(config.port, () => {
  console.log(`API DRP escuchando en http://localhost:${config.port}`);
});
