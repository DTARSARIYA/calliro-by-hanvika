# Calliro by Harvika (India) — Deployment & Production Readiness Checklist

> **Important:** Do **not** deploy to production or set `CHECKOUT_LIVE_ENABLED=true` until all client credentials, approved pricing/GST rules, legal policies, and product master data are supplied and signed off.

---

## 1. Runtime & Environments
- **Recommended Node.js Runtime (Staging & Production):** Node.js **22 LTS** or **24 LTS** (supports built-in `node:sqlite`). Local dev tested on `v25.2.1`.
- **Database:** SQLite (`backend/calliro_india.db`) — **WAL mode** + `foreign_keys = ON`.
- **Environments:** Separate Staging (UAT) and Production instances with independent `calliro_india.db` files and environment secrets.

---

## 2. Build & Start Commands

### Backend (`backend/`)
```bash
npm install
npm run db:migrate
# Create initial super_admin account (bcrypt hashed, min 10-char password):
npm run admin:create -- --email admin@yourdomain.in --password "<STRONG_PASSWORD>" --role super_admin
# Start server (port 5000 by default):
npm start
```
*(Do **NOT** run `npm run db:seed:demo` in production — it intentionally refuses to run when `NODE_ENV=production`.)*

### Frontend (`frontend/`)
```bash
npm install
npm run build
npm start
```

---

## 3. SQLite Backup & Restore (`calliro_india.db`)
- **Daily Online Backup (WAL-safe):**
  ```bash
  sqlite3 backend/calliro_india.db ".backup 'backups/calliro_india_$(date +%F).db'"
  ```
- **Restore Procedure:**
  1. Stop the backend service cleanly (`SIGTERM` checkpoints WAL).
  2. Move the corrupted file aside (`mv calliro_india.db calliro_india.db.bak`).
  3. Copy the verified backup into `backend/calliro_india.db` (remove stale `.db-shm`/`.db-wal`).
  4. Restart the backend and verify `GET /api/v1/health` returns `connected: true`.

---

## 4. Required Environment Variables & Pending Client Inputs

### Backend (`backend/.env` — NEVER commit to Git)
| Variable | Purpose | Status |
| :--- | :--- | :--- |
| `NODE_ENV` | `staging` or `production` | Required |
| `PORT` | Backend HTTP port (`5000`) | Defaulted |
| `FRONTEND_ORIGIN` | Allowed CORS origin (HTTPS domain) | Pending client domain |
| `DB_PATH` | `./calliro_india.db` | Configured |
| `JWT_SECRET` | Strong random secret (≥ 32 chars) for customer sessions | Required |
| `ADMIN_JWT_SECRET` | Separate strong random secret (≥ 32 chars) for admin RBAC | Required |
| `CHECKOUT_LIVE_ENABLED` | **Keep `false`** until approved | Safety Gate Active |
| `RAZORPAY_MODE` / `KEY_ID` / `KEY_SECRET` / `WEBHOOK_SECRET` | Razorpay India (UPI, Cards, NetBanking, Wallets, EMI) | Pending client keys |
| `SHIPPING_PROVIDER` / `API_KEY` / `API_SECRET` | Shiprocket / Delhivery / BlueDart | Pending client selection |
| `OTP_PROVIDER` / `SMS_API_KEY` / `EMAIL_SMTP_*` | Indian SMS & Email OTP delivery | Pending client keys |
| `STORAGE_PROVIDER` / `S3_ENDPOINT` / `S3_REGION` / `S3_BUCKET` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` / `S3_PUBLIC_BASE_URL` | Cloudflare R2 / AWS S3 for images & certificate PDFs | Pending client keys |

### Frontend (`frontend/.env.local` — Public Variables Only)
| Variable | Purpose |
| :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Public HTTPS URL of Node.js API (e.g. `https://api.yourdomain.in/api/v1`) |
| `NEXT_PUBLIC_SITE_URL` | Public HTTPS canonical domain (e.g. `https://yourdomain.in`) |

---

## 5. DNS, HTTPS & Monitoring Checklist
- Point apex/`www` DNS to frontend host and `api.` subdomain to Node.js backend host.
- Terminate HTTPS/TLS (HSTS enabled) on both storefront and API domains.
- Restrict direct public access to port `5000` behind reverse proxy / load balancer.
- Configure Razorpay webhook URL (`https://api.yourdomain.in/api/v1/webhooks/razorpay`) for `payment.captured` and `payment.failed`.
- Enable structured log collection, uptime pings on `/api/v1/health`, and automated daily encrypted backups of `calliro_india.db` to S3/R2.
- Verify `robots.txt` and `sitemap.xml` after setting `NEXT_PUBLIC_SITE_URL`.

---

## 6. Pending Client Business Approvals
- Final product photography & master catalog sheet (replace all `DEMO DATA` items).
- Metal rates, making-charge rules, GST slabs, HSN codes, legal entity name, GSTIN, and seller state code.
- Return window days, buyback %, lifetime exchange formula, free-shipping threshold.
- Experience Center / store addresses, final brand logo, and approved legal policy text.
