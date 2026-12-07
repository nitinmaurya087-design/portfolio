'use strict';

require('dotenv').config();

const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { isPostgres, queryAll, queryGet, execRun, runMigrations, checkDbHealth, closeDb } = require('./db');
const {
  verifyPassword,
  setSessionCookie,
  clearSessionCookie,
  revokeSessionFromRequest,
  getAuthenticatedAdmin,
  requireAdmin,
  ensureAdminSeededIfEmpty
} = require('./auth');
const { isEmailConfigured, sendNotificationEmail } = require('./mailer');
const {
  validateContact,
  validateCollaboration,
  validateSubscribe,
  validateAnalytics,
  validateStatus
} = require('./validate');

function hashIp(ip) {
  if (!ip) return '';
  return crypto.createHash('sha256').update(String(ip)).digest('hex').slice(0, 16);
}

function toCsvCell(val) {
  const s = String(val == null ? '' : val);
  const safe = /^[\s\u00A0]*[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function buildCsv(headers, rows) {
  const lines = [headers.map(toCsvCell).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => toCsvCell(row[h])).join(','));
  }
  return lines.join('\r\n');
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function createApp() {
  let initPromise = null;
  function ensureReady() {
    if (!initPromise) {
      initPromise = (async () => {
        await runMigrations();
        await ensureAdminSeededIfEmpty();
      })().catch((err) => {
        initPromise = null;
        throw err;
      });
    }
    return initPromise;
  }

  // Trigger initial migration eagerly in long-running Node processes
  ensureReady().catch(() => {});

  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'", ...allowedOrigins]
        }
      },
      crossOriginEmbedderPolicy: false
    })
  );

  app.use(
    cors({
      origin(origin, cb) {
        if (!origin || allowedOrigins.includes(origin) || /\.vercel\.app$/i.test(origin)) {
          return cb(null, true);
        }
        return cb(new Error('CORS origin not allowed'));
      },
      credentials: true
    })
  );

  app.use(express.json({ limit: '32kb' }));
  app.use(express.urlencoded({ extended: false, limit: '32kb' }));

  const isTest = process.env.NODE_ENV === 'test';
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isTest ? 500 : 120,
    standardHeaders: true,
    legacyHeaders: false
  });
  const formLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isTest ? 100 : 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: { ok: false, error: 'Too many submissions. Please wait a few minutes.' }
  });
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isTest ? 100 : 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { ok: false, error: 'Too many login attempts. Please try again later.' }
  });

  app.use('/api', apiLimiter);
  app.use('/api', asyncHandler(async (_req, _res, next) => {
    await ensureReady();
    next();
  }));

  /* Health */
  app.get('/api/health', asyncHandler(async (_req, res) => {
    const dbOk = await checkDbHealth();
    res.status(dbOk ? 200 : 503).json({
      ok: dbOk,
      status: dbOk ? 'healthy' : 'degraded',
      database: dbOk ? 'connected' : 'unavailable',
      storage: isPostgres() ? 'postgresql' : 'sqlite',
      emailConfigured: isEmailConfigured(),
      timestamp: new Date().toISOString()
    });
  }));

  /* A. Contact Form API */
  app.post('/api/contact', formLimiter, asyncHandler(async (req, res) => {
    const parsed = validateContact(req.body);
    if (parsed.spam) {
      return res.status(200).json({ ok: true, message: 'Submission received.' });
    }
    if (parsed.errors) {
      return res.status(400).json({ ok: false, error: 'Validation failed.', errors: parsed.errors });
    }

    const { name, email, subject, projectType, message } = parsed.data;
    const info = await execRun(
      'INSERT INTO contacts (name, email, subject, project_type, message, ip_hash) VALUES (?, ?, ?, ?, ?, ?)',
      [name, email, subject, projectType, message, hashIp(req.ip)],
      { returningId: true }
    );

    let emailResult = { sent: false, configured: isEmailConfigured() };
    try {
      emailResult = await sendNotificationEmail({
        type: 'Contact Enquiry',
        details: {
          Name: name,
          Email: email,
          Subject: subject,
          'Project Type': projectType || 'Not specified',
          Message: message
        }
      });
    } catch (err) {
      console.error('Contact email notification failed:', err.message);
    }

    return res.status(201).json({
      ok: true,
      id: Number(info.lastInsertRowid),
      emailSent: emailResult.sent,
      message: 'Thank you. Your message has been received and I will reply soon.'
    });
  }));

  /* B. Collaboration / Freelance Enquiry API */
  app.post('/api/collaboration', formLimiter, asyncHandler(async (req, res) => {
    const parsed = validateCollaboration(req.body);
    if (parsed.spam) {
      return res.status(200).json({ ok: true, message: 'Enquiry received.' });
    }
    if (parsed.errors) {
      return res.status(400).json({ ok: false, error: 'Validation failed.', errors: parsed.errors });
    }

    const { name, email, company, serviceRequired, budgetRange, timeline, description } = parsed.data;
    const info = await execRun(
      'INSERT INTO collaborations (name, email, company, service_required, budget_range, timeline, description, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, email, company, serviceRequired, budgetRange, timeline, description, hashIp(req.ip)],
      { returningId: true }
    );

    let emailResult = { sent: false, configured: isEmailConfigured() };
    try {
      emailResult = await sendNotificationEmail({
        type: 'Collaboration / Freelance Enquiry',
        details: {
          Name: name,
          Email: email,
          'Company / Brand': company,
          'Service Required': serviceRequired,
          'Budget Range': budgetRange || 'Not specified',
          'Expected Timeline': timeline || 'Not specified',
          'Project Description': description
        }
      });
    } catch (err) {
      console.error('Collaboration email notification failed:', err.message);
    }

    return res.status(201).json({
      ok: true,
      id: Number(info.lastInsertRowid),
      emailSent: emailResult.sent,
      message: 'Thank you. Your collaboration enquiry has been saved and I will respond shortly.'
    });
  }));

  /* C. Newsletter Subscription API */
  app.post('/api/subscribe', formLimiter, asyncHandler(async (req, res) => {
    const parsed = validateSubscribe(req.body);
    if (parsed.spam) {
      return res.status(200).json({ ok: true, message: 'Subscribed.' });
    }
    if (parsed.errors) {
      return res.status(400).json({
        ok: false,
        error: parsed.errors.email || parsed.errors.consent || 'Invalid subscription request.',
        errors: parsed.errors
      });
    }

    const { email, consent } = parsed.data;
    const existing = await queryGet('SELECT id FROM subscribers WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({
        ok: false,
        error: 'This email address is already subscribed.'
      });
    }

    const info = await execRun(
      'INSERT INTO subscribers (email, consent) VALUES (?, ?)',
      [email, consent],
      { returningId: true }
    );
    return res.status(201).json({
      ok: true,
      id: Number(info.lastInsertRowid),
      message: 'Thank you. You are subscribed to updates.'
    });
  }));

  /* D. Project Analytics API */
  app.post('/api/analytics', asyncHandler(async (req, res) => {
    const parsed = validateAnalytics(req.body);
    if (parsed.errors) {
      return res.status(400).json({ ok: false, error: 'Invalid analytics event.' });
    }
    const { eventType, projectName, targetUrl } = parsed.data;
    await execRun(
      'INSERT INTO analytics_events (event_type, project_name, target_url) VALUES (?, ?, ?)',
      [eventType, projectName, targetUrl]
    );
    return res.status(201).json({ ok: true });
  }));

  /* E. Admin Authentication */
  app.post('/api/auth/login', authLimiter, asyncHandler(async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      return res.status(400).json({ ok: false, error: 'Email and password are required.' });
    }
    const admin = await queryGet('SELECT id, email, password_hash FROM admins WHERE email = ?', [email]);
    if (!admin || !verifyPassword(password, admin.password_hash)) {
      return res.status(401).json({ ok: false, error: 'Invalid email or password.' });
    }
    await setSessionCookie(req, res, admin.email);
    return res.json({ ok: true, admin: { email: admin.email } });
  }));

  function requireSameOrAllowedOrigin(req, res, next) {
    const origin = req.get('origin');
    const secSite = req.get('sec-fetch-site');
    const hostOrigin = req.get('host') ? `${req.protocol}://${req.get('host')}` : '';
    if (origin && origin !== hostOrigin && !allowedOrigins.includes(origin) && !/\.vercel\.app$/i.test(origin)) {
      return res.status(403).json({ ok: false, error: 'Cross-origin request blocked.' });
    }
    if (secSite === 'cross-site' && (!origin || !allowedOrigins.includes(origin))) {
      return res.status(403).json({ ok: false, error: 'Cross-site state change blocked.' });
    }
    return next();
  }

  app.post('/api/auth/logout', requireSameOrAllowedOrigin, asyncHandler(async (req, res) => {
    await revokeSessionFromRequest(req);
    clearSessionCookie(req, res);
    return res.json({ ok: true });
  }));

  app.get('/api/auth/me', asyncHandler(async (req, res) => {
    const admin = await getAuthenticatedAdmin(req);
    if (!admin) return res.status(401).json({ ok: false, authenticated: false });
    return res.json({ ok: true, authenticated: true, admin: { email: admin.email } });
  }));

  /* Protected Admin Routes */
  app.get('/api/admin/overview', requireAdmin, asyncHandler(async (_req, res) => {
    const contacts = await queryAll(
      'SELECT id, name, email, subject, project_type, message, status, created_at, updated_at FROM contacts ORDER BY id DESC'
    );
    const collaborations = await queryAll(
      'SELECT id, name, email, company, service_required, budget_range, timeline, description, status, created_at, updated_at FROM collaborations ORDER BY id DESC'
    );
    const subscribers = await queryAll(
      'SELECT id, email, consent, created_at FROM subscribers ORDER BY id DESC'
    );
    const eventSummary = await queryAll(
      'SELECT event_type, COUNT(*)::int AS count FROM analytics_events GROUP BY event_type'.replace(
        isPostgres() ? '' : '::int',
        ''
      )
    );
    const byProject = await queryAll(
      "SELECT project_name, SUM(CASE WHEN event_type='project_view' THEN 1 ELSE 0 END) AS views, SUM(CASE WHEN event_type='demo_click' THEN 1 ELSE 0 END) AS demo_clicks, SUM(CASE WHEN event_type='github_click' THEN 1 ELSE 0 END) AS github_clicks FROM analytics_events WHERE project_name != '' GROUP BY project_name ORDER BY (SUM(CASE WHEN event_type='project_view' THEN 1 ELSE 0 END) + SUM(CASE WHEN event_type='demo_click' THEN 1 ELSE 0 END) + SUM(CASE WHEN event_type='github_click' THEN 1 ELSE 0 END)) DESC"
    );

    res.json({
      ok: true,
      emailConfigured: isEmailConfigured(),
      counts: {
        contacts: contacts.length,
        collaborations: collaborations.length,
        subscribers: subscribers.length
      },
      contacts,
      collaborations,
      subscribers,
      analytics: {
        summary: eventSummary.map((r) => ({ event_type: r.event_type, count: Number(r.count) })),
        byProject: byProject.map((r) => ({
          project_name: r.project_name,
          views: Number(r.views),
          demo_clicks: Number(r.demo_clicks),
          github_clicks: Number(r.github_clicks)
        }))
      }
    });
  }));

  app.patch('/api/admin/enquiries/:type/:id', requireSameOrAllowedOrigin, requireAdmin, asyncHandler(async (req, res) => {
    const { type, id } = req.params;
    const status = validateStatus(req.body?.status);
    const numId = Number(id);
    if (!status || !Number.isInteger(numId) || numId <= 0) {
      return res.status(400).json({ ok: false, error: 'Invalid status or enquiry ID.' });
    }
    const table = type === 'contact' ? 'contacts' : type === 'collaboration' ? 'collaborations' : null;
    if (!table) return res.status(400).json({ ok: false, error: 'Invalid enquiry type.' });

    const nowExpr = isPostgres() ? 'NOW()' : "datetime('now')";
    const info = await execRun(`UPDATE ${table} SET status = ?, updated_at = ${nowExpr} WHERE id = ?`, [status, numId]);
    if (info.changes === 0) return res.status(404).json({ ok: false, error: 'Enquiry not found.' });
    return res.json({ ok: true, id: numId, status });
  }));

  app.delete('/api/admin/enquiries/:type/:id', requireSameOrAllowedOrigin, requireAdmin, asyncHandler(async (req, res) => {
    const { type, id } = req.params;
    const numId = Number(id);
    if (!Number.isInteger(numId) || numId <= 0) {
      return res.status(400).json({ ok: false, error: 'Invalid enquiry ID.' });
    }
    const table =
      type === 'contact'
        ? 'contacts'
        : type === 'collaboration'
          ? 'collaborations'
          : type === 'subscriber'
            ? 'subscribers'
            : null;
    if (!table) return res.status(400).json({ ok: false, error: 'Invalid enquiry type.' });

    const info = await execRun(`DELETE FROM ${table} WHERE id = ?`, [numId]);
    if (info.changes === 0) return res.status(404).json({ ok: false, error: 'Record not found.' });
    return res.json({ ok: true, deletedId: numId });
  }));

  app.get('/api/admin/export/:type', requireAdmin, asyncHandler(async (req, res) => {
    const { type } = req.params;
    let csv = '';
    let filename = 'export.csv';
    if (type === 'contacts') {
      const rows = await queryAll('SELECT id, name, email, subject, project_type, message, status, created_at FROM contacts ORDER BY id DESC');
      csv = buildCsv(['id', 'name', 'email', 'subject', 'project_type', 'message', 'status', 'created_at'], rows);
      filename = 'portfolio-contacts.csv';
    } else if (type === 'collaborations') {
      const rows = await queryAll('SELECT id, name, email, company, service_required, budget_range, timeline, description, status, created_at FROM collaborations ORDER BY id DESC');
      csv = buildCsv(['id', 'name', 'email', 'company', 'service_required', 'budget_range', 'timeline', 'description', 'status', 'created_at'], rows);
      filename = 'portfolio-collaborations.csv';
    } else if (type === 'subscribers') {
      const rows = await queryAll('SELECT id, email, consent, created_at FROM subscribers ORDER BY id DESC');
      csv = buildCsv(['id', 'email', 'consent', 'created_at'], rows);
      filename = 'portfolio-subscribers.csv';
    } else {
      return res.status(400).json({ ok: false, error: 'Invalid export type.' });
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(csv);
  }));

  /* Static Portfolio & Admin Frontend */
  const rootDir = path.resolve(__dirname, '..');
  app.use('/assets', express.static(path.join(rootDir, 'assets'), { maxAge: '1d' }));
  app.get('/admin', (_req, res) => res.sendFile(path.join(rootDir, 'admin.html')));
  app.get('/admin.html', (_req, res) => res.sendFile(path.join(rootDir, 'admin.html')));
  app.get('/', (_req, res) => res.sendFile(path.join(rootDir, 'index.html')));

  app.use((err, _req, res, _next) => {
    if (err && err.message === 'CORS origin not allowed') {
      return res.status(403).json({ ok: false, error: 'Origin not allowed.' });
    }
    if (err && (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400))) {
      return res.status(400).json({ ok: false, error: 'Invalid JSON payload.' });
    }
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ ok: false, error: 'Payload too large.' });
    }
    console.error('Unhandled server error:', err);
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  });

  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const app = createApp();
  const server = app.listen(port, () => {
    console.log(`Portfolio backend & preview listening on http://localhost:${port}`);
  });
  const shutdown = () => {
    server.close(async () => {
      await closeDb();
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

module.exports = { createApp };
