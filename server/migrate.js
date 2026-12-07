'use strict';

require('dotenv').config();
const { runMigrations, closeDb } = require('./db');

(async () => {
  try {
    await runMigrations();
    console.log('Database migrations applied successfully.');
  } finally {
    await closeDb();
  }
})();
