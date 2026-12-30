import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb, initDb, runInTransaction } from '../config/db.js';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const migrationsDir = path.join(__dirname, 'migrations');

export async function runMigrations(db = getDb()) {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);

  const applied = new Set(
    (await db.prepare('SELECT filename FROM schema_migrations').all()).map((row) => row.filename)
  );

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const newlyApplied = [];

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    await runInTransaction(db, async () => {
      await db.exec(sql);
      await db.prepare('INSERT INTO schema_migrations (filename) VALUES (?)').run(file);
    });
    newlyApplied.push(file);
  }

  return newlyApplied;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const db = await initDb();
  const applied = await runMigrations(db);
  console.log(`[Migrate] Mode: ${db.mode}`);
  if (applied.length === 0) {
    console.log('[Migrate] Already up to date.');
  } else {
    console.log(`[Migrate] Applied migrations: ${applied.join(', ')}`);
  }
}
