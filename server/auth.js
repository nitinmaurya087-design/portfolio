'use strict';

const crypto = require('node:crypto');
const { queryGet, execRun } = require('./db');

const COOKIE_NAME = 'nm_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('SESSION_SECRET must be configured with at least 16 characters.');
  }
  return secret;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

async function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed || !parsed.email || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    if (parsed.jti) {
      const row = await queryGet(
        'SELECT admin_email, expires_at, revoked FROM sessions WHERE id = ?',
        [parsed.jti]
      );
      if (!row || Number(row.revoked) !== 0 || Date.now() > Number(row.expires_at)) return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(rawVal);
    } catch {
      out[key] = rawVal;
    }
  });
  return out;
}

function getCookieOptions(req) {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const origin = req && req.get ? req.get('origin') : '';
  const hostOrigin = req && req.get && req.get('host') ? `${req.protocol}://${req.get('host')}` : '';
  const isCrossOrigin = Boolean(origin && hostOrigin && origin !== hostOrigin);
  return {
    httpOnly: true,
    sameSite: isProd && isCrossOrigin ? 'none' : 'lax',
    secure: isProd,
    path: '/'
  };
}

async function setSessionCookie(req, res, email) {
  const jti = crypto.randomBytes(16).toString('hex');
  const exp = Date.now() + SESSION_TTL_MS;
  await execRun('DELETE FROM sessions WHERE expires_at < ? OR revoked = 1', [Date.now()]);
  await execRun('INSERT INTO sessions (id, admin_email, expires_at) VALUES (?, ?, ?)', [
    jti,
    email,
    exp
  ]);
  const token = signToken({ jti, email, exp });
  res.cookie(COOKIE_NAME, token, {
    ...getCookieOptions(req),
    maxAge: SESSION_TTL_MS
  });
}

function clearSessionCookie(req, res) {
  res.clearCookie(COOKIE_NAME, getCookieOptions(req));
}

async function getAuthenticatedAdmin(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  return verifyToken(cookies[COOKIE_NAME]);
}

async function revokeSessionFromRequest(req) {
  const admin = await getAuthenticatedAdmin(req);
  if (admin && admin.jti) {
    await execRun('UPDATE sessions SET revoked = 1 WHERE id = ?', [admin.jti]);
  }
}

async function requireAdmin(req, res, next) {
  try {
    const admin = await getAuthenticatedAdmin(req);
    if (!admin) {
      return res.status(401).json({ ok: false, error: 'Authentication required.' });
    }
    req.admin = admin;
    return next();
  } catch (err) {
    return next(err);
  }
}

async function seedAdminFromEnv() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !password || password.length < 8) return false;
  const existing = await queryGet('SELECT id FROM admins WHERE email = ?', [email]);
  const passwordHash = hashPassword(password);
  if (existing) {
    await execRun('UPDATE admins SET password_hash = ? WHERE id = ?', [passwordHash, existing.id]);
  } else {
    await execRun('INSERT INTO admins (email, password_hash) VALUES (?, ?)', [email, passwordHash]);
  }
  return true;
}

async function ensureAdminSeededIfEmpty() {
  const countRow = await queryGet('SELECT COUNT(*) AS count FROM admins');
  if (countRow && Number(countRow.count) === 0) {
    await seedAdminFromEnv();
  }
}

module.exports = {
  COOKIE_NAME,
  hashPassword,
  verifyPassword,
  setSessionCookie,
  clearSessionCookie,
  revokeSessionFromRequest,
  getAuthenticatedAdmin,
  requireAdmin,
  seedAdminFromEnv,
  ensureAdminSeededIfEmpty
};
