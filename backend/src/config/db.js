import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { env } from './env.js';

let dbInstance = null;

/**
 * Returns the singleton SQLite connection for calliro_india.db.
 * Uses Node.js built-in node:sqlite (DatabaseSync) for zero native addon build friction
 * across Node 22 LTS, Node 24 LTS, and Node 25+.
 */
export function getDb(customPath) {
  if (customPath) {
    const dir = path.dirname(customPath);
    fs.mkdirSync(dir, { recursive: true });
    const db = new DatabaseSync(customPath);
    applyPragmas(db);
    return db;
  }

  if (!dbInstance) {
    const dir = path.dirname(env.dbPath);
    fs.mkdirSync(dir, { recursive: true });
    dbInstance = new DatabaseSync(env.dbPath);
    applyPragmas(dbInstance);
  }
  return dbInstance;
}

function applyPragmas(db) {
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA synchronous = NORMAL;');
}

export function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export function runInTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn();
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}
