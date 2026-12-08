import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'drp-api-'));
process.env.DB_PATH = path.join(tmpDir, 'test.sqlite');
process.env.JWT_SECRET = 'test-secret';
process.env.DEMO_PASSWORD = 'demo1234';
process.env.CORS_ORIGIN = '*';

const { createApp } = await import('./app.js');

const app = createApp();
const server = app.listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

after(() => {
  server.close();
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    /* el archivo puede seguir abierto en Windows */
  }
});

async function req(method, url, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

async function login(userId, password = 'demo1234') {
  const { status, data } = await req('POST', '/api/auth/login', { body: { userId, password } });
  assert.equal(status, 200, `login ${userId} debería ser 200`);
  assert.ok(data.token, 'login devuelve token');
  return data.token;
}

test('API DRP', async (t) => {
  let adminToken;
  let tech1Token;
  let tech2Token;
  let pendingId;
  let order;

  await t.test('health responde ok', async () => {
    const { status, data } = await req('GET', '/api/health');
    assert.equal(status, 200);
    assert.equal(data.ok, true);
  });

  await t.test('login rechaza credenciales inválidas', async () => {
    const { status } = await req('POST', '/api/auth/login', {
      body: { userId: 'u001', password: 'incorrecta' },
    });
    assert.equal(status, 401);
  });

  await t.test('login admin devuelve token y rol', async () => {
    const { status, data } = await req('POST', '/api/auth/login', {
      body: { userId: 'u001', password: 'demo1234' },
    });
    assert.equal(status, 200);
    assert.equal(data.user.role, 'super_admin');
    adminToken = data.token;
    tech1Token = await login('u003');
    tech2Token = await login('u004');
  });

  await t.test('/api/state requiere autenticación', async () => {
    const { status } = await req('GET', '/api/state');
    assert.equal(status, 401);
    const bad = await req('GET', '/api/state', { token: 'no-es-un-token' });
    assert.equal(bad.status, 401);
  });

  await t.test('/api/users restringido a administradores', async () => {
    const asTech = await req('GET', '/api/users', { token: tech1Token });
    assert.equal(asTech.status, 403);

    const asAdmin = await req('GET', '/api/users', { token: adminToken });
    assert.equal(asAdmin.status, 200);
    assert.equal(asAdmin.data.users.length, 5);
    assert.ok(asAdmin.data.users.every((u) => !('password_hash' in u)));
  });

  await t.test('un técnico no puede crear reclamos', async () => {
    const { status } = await req('POST', '/api/claims', {
      token: tech1Token,
      body: { buildingId: 'b001', problem: 'Ascensor parado' },
    });
    assert.equal(status, 403);
  });

  await t.test('estado inicial trae reclamos y un pendiente', async () => {
    const { status, data } = await req('GET', '/api/state', { token: adminToken });
    assert.equal(status, 200);
    assert.ok(Array.isArray(data.claims));
    const pending =
      data.claims.find((c) => !c.technicianId && c.status === 'pending' && c.toolIds?.length) ||
      data.claims.find((c) => !c.technicianId && c.status === 'pending');
    assert.ok(pending, 'debe existir al menos un reclamo pendiente');
    pendingId = pending.id;
    order = [pendingId, ...data.claims.filter((c) => c.id !== pendingId).map((c) => c.id)];
  });

  await t.test('admin asigna y persiste el orden del tablero', async () => {
    const { status, data } = await req('POST', `/api/claims/${pendingId}/assign`, {
      token: adminToken,
      body: { technicianId: 'tech1', order },
    });
    assert.equal(status, 200);
    assert.equal(data.claim.technicianId, 'tech1');
    assert.equal(data.claim.status, 'assigned');

    const state = await req('GET', '/api/state', { token: adminToken });
    assert.deepEqual(
      state.data.claims.map((c) => c.id),
      order,
      'el orden del Kanban persiste en SQLite',
    );
  });

  await t.test('RBAC de propiedad sobre el reclamo', async () => {
    const other = await req('POST', `/api/claims/${pendingId}/transit`, { token: tech2Token });
    assert.equal(other.status, 403, 'otro técnico no puede operar el reclamo');

    const transit = await req('POST', `/api/claims/${pendingId}/transit`, { token: tech1Token });
    assert.equal(transit.status, 200);
    assert.equal(transit.data.claim.status, 'transit');
  });

  await t.test('flujo del técnico: llega y completa', async () => {
    const arrive = await req('POST', `/api/claims/${pendingId}/arrive`, { token: tech1Token });
    assert.equal(arrive.status, 200);
    assert.equal(arrive.data.claim.status, 'onsite');

    const other = await req('POST', `/api/claims/${pendingId}/complete`, {
      token: tech2Token,
      body: { report: { text: 'x' } },
    });
    assert.equal(other.status, 403);

    const done = await req('POST', `/api/claims/${pendingId}/complete`, {
      token: tech1Token,
      body: { report: { text: 'Servicio realizado', signature: 'data:image/png;base64,AAA' } },
    });
    assert.equal(done.status, 200);
    assert.equal(done.data.claim.status, 'done');
    assert.ok(done.data.claim.remito?.number, 'se genera remito al completar');
  });

  await t.test('admin factura el remito', async () => {
    const { status, data } = await req('POST', `/api/claims/${pendingId}/bill`, {
      token: adminToken,
      body: { amount: 15000 },
    });
    assert.equal(status, 200);
    assert.equal(data.claim.remito.billed, true);
    assert.equal(data.claim.remito.amount, 15000);
  });

  await t.test('admin crea un reclamo válido', async () => {
    const invalid = await req('POST', '/api/claims', { token: adminToken, body: {} });
    assert.equal(invalid.status, 400);

    const { status, data } = await req('POST', '/api/claims', {
      token: adminToken,
      body: { buildingId: 'b001', problem: 'Ruido en hueco', priority: 'critical' },
    });
    assert.equal(status, 200);
    assert.equal(data.claim.status, 'pending');
    assert.equal(data.claim.priority, 'critical');
  });
});
