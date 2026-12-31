import fs from 'node:fs';
import path from 'node:path';
import { env } from './config/env.js';
import { initDb, closeDb } from './config/db.js';
import { runMigrations } from './db/migrate.js';
import { runFreeTierBootstrap } from './db/freeTierBootstrap.js';
import { createApp } from './app.js';

async function start() {
  // Safety guard applies ONLY to local file SQLite when Turso is not configured
  if (!env.turso.isConfigured) {
    const dbExisted = fs.existsSync(env.dbPath);
    if (env.isProduction && process.env.DB_PATH && !dbExisted) {
      if (!env.allowAutoSeedDb) {
        console.error(
          `[Calliro India API] Refusing to start: configured production DB_PATH does not exist at "${env.dbPath}". Configure TURSO_DATABASE_URL, mount your Persistent Disk, or set ALLOW_AUTO_SEED_DB=true for ephemeral demo mode.`
        );
        process.exit(1);
      }
      console.log(
        `[Calliro India API] ALLOW_AUTO_SEED_DB=true: initializing fresh SQLite DB at "${env.dbPath}".`
      );
    }
    fs.mkdirSync(path.dirname(env.dbPath), { recursive: true });
  }

  // Ensure uploads directory tree exists as fallback when Cloudinary is unconfigured
  fs.mkdirSync(path.join(env.uploadsDir, 'media'), { recursive: true });

  const db = await initDb();
  const appliedMigrations = await runMigrations(db);
  if (appliedMigrations.length > 0) {
    console.log(`[Calliro India API] Applied migrations: ${appliedMigrations.join(', ')}`);
  }
  if (env.allowAutoSeedDb) {
    await runFreeTierBootstrap(db);
  }
  await db.prepare('SELECT 1').get();

  const app = createApp();
  const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(`[Calliro India API] Running on http://0.0.0.0:${env.port} (${env.nodeEnv})`);
    console.log(`[Calliro India API] DB mode: ${db.mode} (tursoConfigured=${env.turso.isConfigured})`);
    console.log(`[Calliro India API] Cloudinary configured: ${env.cloudinary.isConfigured}`);
    console.log(`[Calliro India API] Live checkout enabled: ${env.checkoutLiveEnabled}`);
  });

  function shutdown(signal) {
    console.log(`[Calliro India API] Received ${signal}. Shutting down cleanly...`);
    server.close(async () => {
      await closeDb();
      process.exit(0);
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('[Calliro India API] Fatal startup error:', err?.message || err);
  process.exit(1);
});
