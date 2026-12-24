import { env } from './config/env.js';
import { getDb, closeDb } from './config/db.js';
import { runMigrations } from './db/migrate.js';
import { createApp } from './app.js';

const db = getDb();
const appliedMigrations = runMigrations(db);
if (appliedMigrations.length > 0) {
  console.log(`[Calliro India API] Applied migrations: ${appliedMigrations.join(', ')}`);
}
db.prepare('SELECT 1').get();

const app = createApp();
const server = app.listen(env.port, () => {
  console.log(`[Calliro India API] Running on http://localhost:${env.port} (${env.nodeEnv})`);
  console.log(`[Calliro India API] Database: ${env.dbPath}`);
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
