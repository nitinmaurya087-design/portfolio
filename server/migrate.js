'use strict';

require('dotenv').config();
const { runMigrations } = require('./db');

runMigrations();
console.log('Database migrations applied successfully.');
