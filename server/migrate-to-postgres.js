'use strict';

require('dotenv').config();
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { Pool } = require('pg');
const { runMigrations, closeDb } = require('./db');

(async () => {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is required to migrate SQLite data to PostgreSQL.');
    process.exit(1);
  }

  const sqlitePath = path.resolve(process.cwd(), process.env.DATABASE_PATH || './data/portfolio.db');
  const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false }
  });

  try {
    await runMigrations();

    const admins = sqlite.prepare('SELECT id, email, password_hash, created_at FROM admins').all();
    for (const r of admins) {
      await pool.query(
        'INSERT INTO admins (id, email, password_hash, created_at) VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO NOTHING',
        [r.id, r.email, r.password_hash, r.created_at]
      );
    }

    const contacts = sqlite.prepare('SELECT id, name, email, subject, project_type, message, status, ip_hash, created_at, updated_at FROM contacts').all();
    for (const r of contacts) {
      await pool.query(
        'INSERT INTO contacts (id, name, email, subject, project_type, message, status, ip_hash, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) ON CONFLICT (id) DO NOTHING',
        [r.id, r.name, r.email, r.subject, r.project_type, r.message, r.status, r.ip_hash, r.created_at, r.updated_at]
      );
    }

    const collabs = sqlite.prepare('SELECT id, name, email, company, service_required, budget_range, timeline, description, status, ip_hash, created_at, updated_at FROM collaborations').all();
    for (const r of collabs) {
      await pool.query(
        'INSERT INTO collaborations (id, name, email, company, service_required, budget_range, timeline, description, status, ip_hash, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) ON CONFLICT (id) DO NOTHING',
        [r.id, r.name, r.email, r.company, r.service_required, r.budget_range, r.timeline, r.description, r.status, r.ip_hash, r.created_at, r.updated_at]
      );
    }

    const subs = sqlite.prepare('SELECT id, email, consent, created_at FROM subscribers').all();
    for (const r of subs) {
      await pool.query(
        'INSERT INTO subscribers (id, email, consent, created_at) VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO NOTHING',
        [r.id, r.email, r.consent, r.created_at]
      );
    }

    const events = sqlite.prepare('SELECT id, event_type, project_name, target_url, created_at FROM analytics_events').all();
    for (const r of events) {
      await pool.query(
        'INSERT INTO analytics_events (id, event_type, project_name, target_url, created_at) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING',
        [r.id, r.event_type, r.project_name, r.target_url, r.created_at]
      );
    }

    const sessions = sqlite.prepare('SELECT id, admin_email, expires_at, revoked, created_at FROM sessions').all();
    for (const r of sessions) {
      await pool.query(
        'INSERT INTO sessions (id, admin_email, expires_at, revoked, created_at) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING',
        [r.id, r.admin_email, r.expires_at, r.revoked, r.created_at]
      );
    }

    for (const tbl of ['admins', 'contacts', 'collaborations', 'subscribers', 'analytics_events']) {
      await pool.query(
        `SELECT setval(pg_get_serial_sequence('${tbl}', 'id'), COALESCE((SELECT MAX(id) FROM ${tbl}), 1), true)`
      );
    }

    console.log('Migration to PostgreSQL complete. Verification counts:');
    for (const tbl of ['admins', 'contacts', 'collaborations', 'subscribers', 'analytics_events', 'sessions']) {
      const pgCount = (await pool.query(`SELECT COUNT(*)::int AS c FROM ${tbl}`)).rows[0].c;
      const sqCount = sqlite.prepare(`SELECT COUNT(*) AS c FROM ${tbl}`).get().c;
      console.log(`- ${tbl}: SQLite=${sqCount}, PostgreSQL=${pgCount}`);
    }
  } finally {
    sqlite.close();
    await pool.end();
    await closeDb();
  }
})();
