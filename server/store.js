import { db } from './db.js';
import { initialClaims } from '../src/data/claims.js';
import { initialTools, initialToolMovements } from '../src/data/tools.js';

export const DEFAULT_PROBLEMS = [
  { value: 'Gente encerrada', priority: 'critical', icon: '🚨' },
  { value: 'Ascensor parado', priority: 'normal', icon: '🛗' },
  { value: 'Ruido en hueco', priority: 'normal', icon: '🔊' },
  { value: 'Puerta trabada', priority: 'normal', icon: '🚪' },
  { value: 'Sin luz en cabina', priority: 'normal', icon: '💡' },
  { value: 'Pulsador', priority: 'normal', icon: '🔘' },
  { value: 'Otros', priority: 'normal', icon: '📋' },
];

db.exec(`
  CREATE TABLE IF NOT EXISTS documents (
    collection TEXT NOT NULL,
    id         TEXT NOT NULL,
    data       TEXT NOT NULL,
    ord        INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (collection, id)
  );
`);

export function list(collection) {
  return db
    .prepare('SELECT data FROM documents WHERE collection = ? ORDER BY ord ASC, id ASC')
    .all(collection)
    .map((row) => JSON.parse(row.data));
}

export function get(collection, id) {
  const row = db
    .prepare('SELECT data FROM documents WHERE collection = ? AND id = ?')
    .get(collection, id);
  return row ? JSON.parse(row.data) : null;
}

function nextOrd(collection) {
  const row = db
    .prepare('SELECT MAX(ord) AS m FROM documents WHERE collection = ?')
    .get(collection);
  return (row?.m ?? -1) + 1;
}

export function insert(collection, obj, id = obj.id, ord = nextOrd(collection)) {
  db.prepare(
    `INSERT INTO documents (collection, id, data, ord, updated_at)
     VALUES (?, ?, ?, ?, datetime('now'))`,
  ).run(collection, id, JSON.stringify(obj), ord);
  return obj;
}

export function update(collection, obj, id = obj.id) {
  const info = db
    .prepare(
      `UPDATE documents SET data = ?, updated_at = datetime('now')
       WHERE collection = ? AND id = ?`,
    )
    .run(JSON.stringify(obj), collection, id);
  if (info.changes === 0) insert(collection, obj, id);
  return obj;
}

export function remove(collection, id) {
  db.prepare('DELETE FROM documents WHERE collection = ? AND id = ?').run(collection, id);
}

export function setOrder(collection, ids) {
  const stmt = db.prepare('UPDATE documents SET ord = ? WHERE collection = ? AND id = ?');
  const run = db.transaction((list) => {
    list.forEach((id, index) => stmt.run(index, collection, id));
  });
  run(ids);
}

function count(collection) {
  return db.prepare('SELECT COUNT(*) AS n FROM documents WHERE collection = ?').get(collection).n;
}

function seedCollection(name, items, idOf) {
  if (count(name) > 0) return;
  const insertAll = db.transaction((rows) => {
    rows.forEach((item, i) => insert(name, item, idOf(item), i));
  });
  insertAll(items);
}

export function seedIfEmpty() {
  seedCollection('claims', initialClaims, (c) => c.id);
  seedCollection('tools', initialTools, (t) => t.id);
  seedCollection('toolMovements', initialToolMovements, (m) => m.id);
  seedCollection('problems', DEFAULT_PROBLEMS, (p) => p.value);
  seedCollection('inspections', [], (i) => i.id);
}

seedIfEmpty();
