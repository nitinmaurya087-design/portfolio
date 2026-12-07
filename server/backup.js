'use strict';

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { getDb } = require('./db');

const db = getDb();
const backupDir = path.resolve(process.cwd(), 'data', 'backups');
fs.mkdirSync(backupDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const outPath = path.join(backupDir, `portfolio-${stamp}.db`);

db.exec(`VACUUM INTO '${outPath.replace(/'/g, "''")}'`);
console.log(`Database backup created: ${outPath}`);
