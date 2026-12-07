'use strict';

require('dotenv').config();
const { runMigrations, closeDb } = require('./db');
const { seedAdminFromEnv } = require('./auth');

(async () => {
  try {
    await runMigrations();
    const ok = await seedAdminFromEnv();
    if (ok) {
      console.log('Admin account ensured from ADMIN_EMAIL / ADMIN_PASSWORD.');
    } else {
      console.log('Skipped admin seed: set ADMIN_EMAIL and ADMIN_PASSWORD in environment.');
    }
  } finally {
    await closeDb();
  }
})();
