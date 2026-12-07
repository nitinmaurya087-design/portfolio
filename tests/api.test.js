'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-test-'));
process.env.NODE_ENV = 'test';
process.env.DATABASE_PATH = path.join(tmpDir, 'test.db');
process.env.SESSION_SECRET = 'test-session-secret-0123456789abcdef';
process.env.ADMIN_EMAIL = 'admin@test.local';
process.env.ADMIN_PASSWORD = 'StrongTestPassword!123';
process.env.CORS_ORIGIN = 'http://localhost:3000';

const { createApp } = require('../server/index');

let server;
let baseUrl;
let adminCookie = '';

test.before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('GET /api/health reports healthy and connected database without secrets', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.status, 'healthy');
  assert.equal(body.database, 'connected');
  assert.equal(typeof body.emailConfigured, 'boolean');
  assert.equal(body.SESSION_SECRET, undefined);
});

test('POST /api/contact validates input and stores valid submission', async () => {
  const badRes = await fetch(`${baseUrl}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: '', email: 'not-an-email', subject: '', message: 'short' })
  });
  assert.equal(badRes.status, 400);

  const okRes = await fetch(`${baseUrl}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Aarav Mehta',
      email: 'aarav@example.com',
      subject: 'Website Redesign',
      projectType: 'Website design and development',
      message: 'We need a fast, modern website for our fitness studio.'
    })
  });
  assert.equal(okRes.status, 201);
  const okBody = await okRes.json();
  assert.equal(okBody.ok, true);
  assert.ok(okBody.id >= 1);
});

test('POST /api/collaboration validates service and stores valid enquiry', async () => {
  const badRes = await fetch(`${baseUrl}/api/collaboration`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Priya',
      email: 'priya@brand.com',
      company: 'FreshCart',
      serviceRequired: 'Invalid Service',
      description: 'Need automation'
    })
  });
  assert.equal(badRes.status, 400);

  const okRes = await fetch(`${baseUrl}/api/collaboration`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Priya Sharma',
      email: 'priya@brand.com',
      company: 'FreshCart Retail',
      serviceRequired: 'WhatsApp Automation',
      budgetRange: '$1,000 - $3,000',
      timeline: '3 weeks',
      description: 'Looking to automate customer order updates via WhatsApp AI agents.'
    })
  });
  assert.equal(okRes.status, 201);
  const okBody = await okRes.json();
  assert.equal(okBody.ok, true);
});

test('POST /api/subscribe stores subscriber and rejects duplicates', async () => {
  const res1 = await fetch(`${baseUrl}/api/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'reader@example.com', consent: true })
  });
  assert.equal(res1.status, 201);

  const resDup = await fetch(`${baseUrl}/api/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'reader@example.com', consent: true })
  });
  assert.equal(resDup.status, 409);

  const resNoConsent = await fetch(`${baseUrl}/api/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'second@example.com', consent: false })
  });
  assert.equal(resNoConsent.status, 400);
});

test('POST /api/analytics records valid events and rejects invalid ones', async () => {
  const okRes = await fetch(`${baseUrl}/api/analytics`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventType: 'demo_click',
      projectName: 'Real-Time Chat Application',
      targetUrl: 'https://realtime-web-flax.vercel.app'
    })
  });
  assert.equal(okRes.status, 201);

  const badRes = await fetch(`${baseUrl}/api/analytics`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ eventType: 'unknown_event' })
  });
  assert.equal(badRes.status, 400);
});

test('Admin auth protects routes, supports status update, CSV export, delete, and logout', async () => {
  const unauthRes = await fetch(`${baseUrl}/api/admin/overview`);
  assert.equal(unauthRes.status, 401);

  const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@test.local', password: 'wrong-password' })
  });
  assert.equal(badLogin.status, 401);

  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@test.local', password: 'StrongTestPassword!123' })
  });
  assert.equal(loginRes.status, 200);
  const setCookie = loginRes.headers.get('set-cookie');
  assert.ok(setCookie && setCookie.includes('nm_admin_session='));
  adminCookie = setCookie.split(';')[0];

  const overviewRes = await fetch(`${baseUrl}/api/admin/overview`, {
    headers: { Cookie: adminCookie }
  });
  assert.equal(overviewRes.status, 200);
  const overview = await overviewRes.json();
  assert.equal(overview.counts.contacts, 1);
  assert.equal(overview.counts.collaborations, 1);
  assert.equal(overview.counts.subscribers, 1);
  assert.equal(overview.analytics.byProject[0].project_name, 'Real-Time Chat Application');

  const contactId = overview.contacts[0].id;
  const patchRes = await fetch(`${baseUrl}/api/admin/enquiries/contact/${contactId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'Contacted' })
  });
  assert.equal(patchRes.status, 200);

  const csvRes = await fetch(`${baseUrl}/api/admin/export/contacts`, {
    headers: { Cookie: adminCookie }
  });
  assert.equal(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert.ok(csvText.includes('Aarav Mehta'));
  assert.ok(csvText.includes('Contacted'));

  const delRes = await fetch(`${baseUrl}/api/admin/enquiries/contact/${contactId}`, {
    method: 'DELETE',
    headers: { Cookie: adminCookie }
  });
  assert.equal(delRes.status, 200);

  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: adminCookie }
  });
  assert.equal(logoutRes.status, 200);
});

test('SQLite data persists on disk across independent connections', async () => {
  const { DatabaseSync } = require('node:sqlite');
  const postRes = await fetch(`${baseUrl}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Persistence Check',
      email: 'persist@example.com',
      subject: 'Restart Durability',
      message: 'Verifying SQLite WAL persistence on disk.'
    })
  });
  assert.equal(postRes.status, 201);

  const freshDb = new DatabaseSync(process.env.DATABASE_PATH);
  const row = freshDb.prepare('SELECT name, email, subject FROM contacts WHERE email = ?').get('persist@example.com');
  freshDb.close();
  assert.ok(row);
  assert.equal(row.name, 'Persistence Check');
  assert.equal(row.subject, 'Restart Durability');
});

test('Auth rate limiter blocks excessive login attempts with HTTP 429', async () => {
  const { spawn } = require('node:child_process');
  const childPort = 4199;
  const child = spawn(process.execPath, ['server/index.js'], {
    cwd: path.resolve(__dirname, '..'),
    env: {
      ...process.env,
      NODE_ENV: 'development',
      PORT: String(childPort),
      DATABASE_PATH: path.join(tmpDir, 'ratelimit.db')
    },
    stdio: 'ignore'
  });

  try {
    let ready = false;
    for (let i = 0; i < 20; i++) {
      try {
        const h = await fetch(`http://127.0.0.1:${childPort}/api/health`);
        if (h.ok) { ready = true; break; }
      } catch {}
      await new Promise((r) => setTimeout(r, 150));
    }
    assert.ok(ready, 'Rate-limit test server did not start in time');

    let got429 = false;
    for (let i = 0; i < 12; i++) {
      const res = await fetch(`http://127.0.0.1:${childPort}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@test.local', password: 'wrong' })
      });
      if (res.status === 429) { got429 = true; break; }
    }
    assert.ok(got429, 'Expected HTTP 429 from auth rate limiter');
  } finally {
    child.kill('SIGTERM');
  }
});

test('Database backup via VACUUM INTO passes SQLite integrity check', async () => {
  const { DatabaseSync } = require('node:sqlite');
  const { getDb } = require('../server/db');
  const backupFile = path.join(tmpDir, 'verify-backup.db');
  getDb().exec(`VACUUM INTO '${backupFile.replace(/'/g, "''")}'`);
  assert.ok(fs.existsSync(backupFile));

  const check = new DatabaseSync(backupFile, { readOnly: true });
  const res = check.prepare('PRAGMA integrity_check').get();
  const count = check.prepare('SELECT COUNT(*) AS c FROM contacts').get().c;
  check.close();
  assert.equal(res.integrity_check, 'ok');
  assert.ok(count >= 1);
});

test('Session is revoked on logout, CSRF cross-site writes are blocked, and malformed JSON returns 400', async () => {
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })
  });
  assert.equal(loginRes.status, 200);
  const cookie = loginRes.headers.get('set-cookie').split(';')[0];

  const csrfRes = await fetch(`${baseUrl}/api/admin/enquiries/contact/1`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookie,
      'Sec-Fetch-Site': 'cross-site',
      Origin: 'https://evil.example'
    },
    body: JSON.stringify({ status: 'Contacted' })
  });
  assert.equal(csrfRes.status, 403);

  const badJsonRes = await fetch(`${baseUrl}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad-json'
  });
  assert.equal(badJsonRes.status, 400);

  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookie }
  });
  assert.equal(logoutRes.status, 200);

  const reusedRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookie }
  });
  assert.equal(reusedRes.status, 401);
});
