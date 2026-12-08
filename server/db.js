import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { seedUsers } from './seed.js';

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });

export const db = new Database(config.dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            TEXT PRIMARY KEY,
      name          TEXT NOT NULL,
      role          TEXT NOT NULL,
      technician_id TEXT,
      avatar        TEXT,
      color         TEXT,
      description   TEXT,
      password_hash TEXT NOT NULL,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

function seed() {
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM users').get();
  if (n > 0) return;

  const insert = db.prepare(`
    INSERT INTO users (id, name, role, technician_id, avatar, color, description, password_hash)
    VALUES (@id, @name, @role, @technician_id, @avatar, @color, @description, @password_hash)
  `);
  const passwordHash = bcrypt.hashSync(config.demoPassword, 10);

  const insertAll = db.transaction((users) => {
    for (const u of users) {
      insert.run({
        id: u.id,
        name: u.name,
        role: u.role,
        technician_id: u.technicianId ?? null,
        avatar: u.avatar ?? null,
        color: u.color ?? null,
        description: u.description ?? null,
        password_hash: passwordHash,
      });
    }
  });

  insertAll(seedUsers);
}

migrate();
seed();

export function toPublicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    technicianId: row.technician_id,
    avatar: row.avatar,
    color: row.color,
    description: row.description,
  };
}
