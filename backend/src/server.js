import fs from 'node:fs';
import path from 'node:path';
import { env } from './config/env.js';
import { getDb, closeDb } from './config/db.js';
import { runMigrations } from './db/migrate.js';
import { createApp } from './app.js';

// Safety guard: never silently create an empty SQLite database in production
if (env.isProduction && process.env.DB_PATH && !fs.existsSync(env.dbPath)) {
  console.error(
    `[Calliro India API] Refusing to start: configured production DB_PATH does not exist at "${env.dbPath}". Mount your Render Persistent Disk and copy calliro_india.db there (or update DB_PATH) before starting.`
  );
  process.exit(1);
}

// Ensure uploads directory tree exists on fresh container/disk mounts
fs.mkdirSync(path.join(env.uploadsDir, 'media'), { recursive: true });

const db = getDb();
const appliedMigrations = runMigrations(db);
if (appliedMigrations.length > 0) {
  console.log(`[Calliro India API] Applied migrations: ${appliedMigrations.join(', ')}`);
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
