'use strict';

require('dotenv').config();
const { runMigrations } = require('./db');
const { seedAdminFromEnv } = require('./auth');

runMigrations();
const seeded = seedAdminFromEnv();
if (seeded) {
  console.log('Admin account ensured from ADMIN_EMAIL / ADMIN_PASSWORD.');
} else {
  console.log('Skipped admin seed: set ADMIN_EMAIL and ADMIN_PASSWORD in environment.');
}
