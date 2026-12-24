# Calliro by Harvika (India) — Staging Deployment Guide

## 1. Prerequisites
- **Node.js:** `22 LTS` or `24 LTS` recommended (local dev verified on `v25.2.1`; `node:sqlite` emits an experimental warning on Node 25).
- **Database:** SQLite (`backend/calliro_india.db`) — keep independent from any future USA instance.
- **Safety Gate:** Keep `CHECKOUT_LIVE_ENABLED=false` on staging until client approval.

## 2. Backend Staging Setup (`backend/`)
```bash
cd backend
cp .env.example .env
# Edit .env: set NODE_ENV=staging, FRONTEND_ORIGIN=https://<staging-domain>,
# strong random JWT_SECRET & ADMIN_JWT_SECRET (>=32 chars), keep CHECKOUT_LIVE_ENABLED=false.
npm install
npm run db:migrate
# Create staging super_admin (bcrypt hashed, min 10-char password):
npm run admin:create -- --email admin@staging.example.in --password "<STRONG_PASSWORD>" --role super_admin
npm start
```
Verify: `GET https://<staging-api>/api/v1/health` returns `connected: true`, `journalMode: "wal"`, `checkoutLiveEnabled: false`.

*(Optional staging QA catalog: `npm run db:seed:demo` — automatically blocked if `NODE_ENV=production`.)*

## 3. Frontend Staging Setup (`frontend/`)
```bash
cd frontend
cp .env.example .env.local
# Edit .env.local:
# NEXT_PUBLIC_API_URL=https://<staging-api>/api/v1
# NEXT_PUBLIC_SITE_URL=https://<staging-domain>
npm install
npm run build
npm start
```

## 4. SQLite Backup & Restore
- **Online Backup (WAL-safe):**
  ```bash
  sqlite3 backend/calliro_india.db ".backup 'backups/calliro_india_$(date +%F_%H%M).db'"
  ```
- **Restore:**
  1. Stop the backend cleanly (`SIGTERM` checkpoints WAL).
  2. Preserve current DB: `mv backend/calliro_india.db backend/calliro_india.db.prev`.
  3. Restore verified backup to `backend/calliro_india.db` and delete stale `-wal`/`-shm` sidecars.
  4. Start backend and verify `GET /api/v1/health` and row counts.

## 5. Rollback Instructions
1. Keep the previous release build artifact and pre-deploy `calliro_india.db` backup.
2. On regression, stop frontend/backend processes, redeploy the previous release directory, restore the pre-deploy `calliro_india.db` backup if any migration ran, and restart both services.
3. Re-verify `GET /api/v1/health`, `GET /api/v1/categories`, and `/` before reopening staging UAT.
