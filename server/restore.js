'use strict';

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { closeDb } = require('./db');

const srcArg = process.argv[2];
if (!srcArg) {
  console.error('Usage: npm run restore -- <path-to-backup.db>');
  process.exit(1);
}

const srcPath = path.resolve(process.cwd(), srcArg);
if (!fs.existsSync(srcPath)) {
  console.error(`Backup file not found: ${srcPath}`);
  process.exit(1);
}

const checkDb = new DatabaseSync(srcPath, { readOnly: true });
const integrity = checkDb.prepare('PRAGMA integrity_check').get();
checkDb.close();
if (!integrity || integrity.integrity_check !== 'ok') {
  console.error('Backup integrity check failed.');
  process.exit(1);
}

const targetConfigured = process.env.DATABASE_PATH || './data/portfolio.db';
const targetPath = path.isAbsolute(targetConfigured)
  ? targetConfigured
  : path.resolve(process.cwd(), targetConfigured);

closeDb();
fs.mkdirSync(path.dirname(targetPath), { recursive: true });
fs.copyFileSync(srcPath, targetPath);
for (const suffix of ['-wal', '-shm']) {
  if (fs.existsSync(targetPath + suffix)) fs.unlinkSync(targetPath + suffix);
}
console.log(`Database restored cleanly from ${srcPath} to ${targetPath}`);
