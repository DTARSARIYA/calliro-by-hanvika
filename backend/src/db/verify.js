import assert from 'node:assert/strict';
import { getDb, closeDb } from '../config/db.js';
import { runMigrations } from './migrate.js';
import { seedDemoData } from './seed.js';

const db = getDb();

// 1. Verify pragmas
const journal = db.prepare('PRAGMA journal_mode').get().journal_mode;
const fk = db.prepare('PRAGMA foreign_keys').get().foreign_keys;
assert.equal(journal, 'wal', 'SQLite must run in WAL mode');
assert.equal(fk, 1, 'SQLite foreign_keys must be ON');

// 2. Verify idempotent migrations
runMigrations(db);
const secondRun = runMigrations(db);
assert.equal(secondRun.length, 0, 'Running migrations twice must be idempotent');

// 3. Seed demo data & verify invariants
seedDemoData(db);

const roleCount = db.prepare('SELECT COUNT(*) AS c FROM admin_roles').get().c;
assert.equal(roleCount, 4, 'Expected 4 RBAC admin roles');

const categoryCount = db.prepare('SELECT COUNT(*) AS c FROM categories').get().c;
assert.equal(categoryCount, 11, 'Expected all 11 P0 India categories');

const demoCount = db.prepare('SELECT COUNT(*) AS c FROM products WHERE is_demo = 1').get().c;
assert.equal(demoCount, 11, 'Expected 11 DEMO DATA sample products');

const fakeCertCount = db
  .prepare(
    'SELECT COUNT(*) AS c FROM products WHERE is_demo = 1 AND (has_igi_cert = 1 OR has_sgl_cert = 1 OR bis_hallmark_code IS NOT NULL)'
  )
  .get().c;
assert.equal(fakeCertCount, 0, 'Demo products must have ZERO fake certificates');

const publishedDemoCount = db
  .prepare("SELECT COUNT(*) AS c FROM products WHERE is_demo = 1 AND status = 'active'")
  .get().c;
assert.equal(publishedDemoCount, 0, 'Demo products must NOT be published (status=draft)');

const pendingSettingsCount = db
  .prepare("SELECT COUNT(*) AS c FROM store_settings WHERE approval_status = 'Pending Client Approval'")
  .get().c;
assert.ok(pendingSettingsCount >= 12, 'Pending client approval settings must be recorded');

const tables = db
  .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
  .all()
  .map((r) => r.name);

console.log(`[VerifyDB] OK — ${tables.length} tables, WAL mode, FK=ON, idempotent migrations.`);
console.log(`[VerifyDB] Tables: ${tables.join(', ')}`);
closeDb();
