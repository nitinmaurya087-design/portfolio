'use strict';

const fs = require('node:fs');
const path = require('node:path');

let sqliteDb = null;
let pgPool = null;
let migrationsPromise = null;

function isPostgres() {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
}

function getDatabasePath() {
  const configured = process.env.DATABASE_PATH || './data/portfolio.db';
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(process.cwd(), configured);
}

function getSqliteDb() {
  if (sqliteDb) return sqliteDb;
  const { DatabaseSync } = require('node:sqlite');
  const dbPath = getDatabasePath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  sqliteDb = new DatabaseSync(dbPath);
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  return sqliteDb;
}

function getPgPool() {
  if (pgPool) return pgPool;
  const { Pool } = require('pg');
  const rawConn = (process.env.DATABASE_URL || '').trim();
  const needsSsl = !/localhost|127\.0\.0\.1/.test(rawConn);
  const cleanConn = rawConn.replace(/([?&])sslmode=[^&]*(&|$)/i, '$1').replace(/[?&]$/, '');
  pgPool = new Pool({
    connectionString: cleanConn,
    ssl: needsSsl ? { rejectUnauthorized: false } : false,
    max: 5,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 15000
  });
  pgPool.on('error', () => {
    pgPool = null;
  });
  return pgPool;
}

function toPgSql(sql) {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

async function queryAll(sql, params = []) {
  if (isPostgres()) {
    const res = await getPgPool().query(toPgSql(sql), params);
    return res.rows;
  }
  return getSqliteDb().prepare(sql).all(...params);
}

async function queryGet(sql, params = []) {
  if (isPostgres()) {
    const res = await getPgPool().query(toPgSql(sql), params);
    return res.rows[0];
  }
  return getSqliteDb().prepare(sql).get(...params);
}

async function execRun(sql, params = [], { returningId = false } = {}) {
  if (isPostgres()) {
    const pgSql = returningId && !/RETURNING\s+id/i.test(sql)
      ? `${toPgSql(sql)} RETURNING id`
      : toPgSql(sql);
    const res = await getPgPool().query(pgSql, params);
    return {
      changes: res.rowCount || 0,
      lastInsertRowid: res.rows && res.rows[0] && res.rows[0].id != null ? Number(res.rows[0].id) : 0
    };
  }
  const info = getSqliteDb().prepare(sql).run(...params);
  return {
    changes: Number(info.changes || 0),
    lastInsertRowid: Number(info.lastInsertRowid || 0)
  };
}

async function runMigrations() {
  if (migrationsPromise) return migrationsPromise;
  migrationsPromise = (async () => {
    if (isPostgres()) {
      const pool = getPgPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS contacts (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          subject TEXT NOT NULL,
          project_type TEXT NOT NULL DEFAULT '',
          message TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Completed')),
          ip_hash TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS collaborations (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          company TEXT NOT NULL,
          service_required TEXT NOT NULL,
          budget_range TEXT NOT NULL DEFAULT '',
          timeline TEXT NOT NULL DEFAULT '',
          description TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Completed')),
          ip_hash TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS subscribers (
          id SERIAL PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          consent INTEGER NOT NULL DEFAULT 1,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS analytics_events (
          id SERIAL PRIMARY KEY,
          event_type TEXT NOT NULL CHECK (event_type IN ('project_view', 'demo_click', 'github_click', 'contact_cta')),
          project_name TEXT NOT NULL DEFAULT '',
          target_url TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS admins (
          id SERIAL PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS sessions (
          id TEXT PRIMARY KEY,
          admin_email TEXT NOT NULL,
          expires_at BIGINT NOT NULL,
          revoked INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_contacts_created ON contacts(created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_collab_created ON collaborations(created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_analytics_type ON analytics_events(event_type, project_name);
        CREATE INDEX IF NOT EXISTS idx_sessions_exp ON sessions(expires_at);
      `);
      return;
    }

    const db = getSqliteDb();
    db.exec(`
      CREATE TABLE IF NOT EXISTS contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        subject TEXT NOT NULL,
        project_type TEXT NOT NULL DEFAULT '',
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Completed')),
        ip_hash TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS collaborations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        company TEXT NOT NULL,
        service_required TEXT NOT NULL,
        budget_range TEXT NOT NULL DEFAULT '',
        timeline TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Completed')),
        ip_hash TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS subscribers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE,
        consent INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS analytics_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_type TEXT NOT NULL CHECK (event_type IN ('project_view', 'demo_click', 'github_click', 'contact_cta')),
        project_name TEXT NOT NULL DEFAULT '',
        target_url TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        admin_email TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        revoked INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE INDEX IF NOT EXISTS idx_contacts_created ON contacts(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_collab_created ON collaborations(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_analytics_type ON analytics_events(event_type, project_name);
      CREATE INDEX IF NOT EXISTS idx_sessions_exp ON sessions(expires_at);
    `);
  })().catch((err) => {
    migrationsPromise = null;
    pgPool = null;
    throw err;
  });
  return migrationsPromise;
}

async function checkDbHealth() {
  try {
    const row = await queryGet('SELECT 1 AS ok');
    return Boolean(row && Number(row.ok) === 1);
  } catch {
    return false;
  }
}

function getDb() {
  return getSqliteDb();
}

async function closeDb() {
  migrationsPromise = null;
  if (pgPool) {
    try {
      await pgPool.end();
    } catch {
      // ignore pool close errors
    } finally {
      pgPool = null;
    }
  }
  if (sqliteDb) {
    try {
      sqliteDb.exec('PRAGMA wal_checkpoint(TRUNCATE);');
      sqliteDb.close();
    } catch {
      // ignore close errors during shutdown
    } finally {
      sqliteDb = null;
    }
  }
}

module.exports = {
  isPostgres,
  getDb,
  queryAll,
  queryGet,
  execRun,
  runMigrations,
  checkDbHealth,
  closeDb
};
