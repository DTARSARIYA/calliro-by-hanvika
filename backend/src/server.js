import fs from 'node:fs';
import path from 'node:path';
import { env } from './config/env.js';
import { getDb, closeDb } from './config/db.js';
import { runMigrations } from './db/migrate.js';
import { runFreeTierBootstrap } from './db/freeTierBootstrap.js';
import { createApp } from './app.js';

// Safety guard: never silently create an empty SQLite database in production
// unless opt-in ephemeral Free-Tier mode (ALLOW_AUTO_SEED_DB=true) is enabled.
const dbExisted = fs.existsSync(env.dbPath);
if (env.isProduction && process.env.DB_PATH && !dbExisted) {
  if (!env.allowAutoSeedDb) {
    console.error(
      `[Calliro India API] Refusing to start: configured production DB_PATH does not exist at "${env.dbPath}". Mount your Render Persistent Disk and copy calliro_india.db there, update DB_PATH, or set ALLOW_AUTO_SEED_DB=true for ephemeral Free-Tier demo mode.`
    );
    process.exit(1);
  }
  console.log(
    `[Calliro India API] ALLOW_AUTO_SEED_DB=true: initializing fresh SQLite DB at "${env.dbPath}".`
  );
}

// Ensure DB parent dir & uploads directory tree exist on fresh container/disk mounts
fs.mkdirSync(path.dirname(env.dbPath), { recursive: true });
fs.mkdirSync(path.join(env.uploadsDir, 'media'), { recursive: true });

const db = getDb();
const appliedMigrations = runMigrations(db);
if (appliedMigrations.length > 0) {
  console.log(`[Calliro India API] Applied migrations: ${appliedMigrations.join(', ')}`);
}
if (env.allowAutoSeedDb) {
  runFreeTierBootstrap(db);
}
db.prepare('SELECT 1').get();

const app = createApp();
const server = app.listen(env.port, '0.0.0.0', () => {
  console.log(`[Calliro India API] Running on http://0.0.0.0:${env.port} (${env.nodeEnv})`);
  console.log(`[Calliro India API] Database: ${env.dbPath}`);
  console.log(`[Calliro India API] Uploads: ${env.uploadsDir}`);
  console.log(`[Calliro India API] Live checkout enabled: ${env.checkoutLiveEnabled}`);
});

function shutdown(signal) {
  console.log(`[Calliro India API] Received ${signal}. Shutting down cleanly...`);
  server.close(() => {
    closeDb();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
