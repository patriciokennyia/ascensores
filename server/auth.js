import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db, toPublicUser } from './db.js';
import { config } from './config.js';

export const authRouter = Router();

authRouter.post('/login', (req, res) => {
  const { userId, password } = req.body || {};
  if (!userId || !password) {
    return res.status(400).json({ error: 'userId y password son obligatorios' });
  }

  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }

  const user = toPublicUser(row);
  const token = jwt.sign(
    { sub: user.id, role: user.role, technicianId: user.technicianId },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn },
  );

  return res.json({ token, user });
});

export function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Token requerido' });
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
    if (!row) return res.status(401).json({ error: 'Usuario no encontrado' });
    req.user = toPublicUser(row);
    return next();
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'No autenticado' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }
    return next();
  };
}

authRouter.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});
