# Calliro by Hanvika — India

Contemporary Indian lab-grown diamond fine jewellery e-commerce platform with a **React 19 + Vite + TypeScript + Tailwind CSS** storefront (`frontend/`) and a **Node.js Express 5 + SQLite** REST API (`backend/`).

---

## Project Structure

```text
calliro-ind/
├── vercel.json          # Root Vercel config (builds frontend/ -> frontend/dist)
├── frontend/            # React 19 + Vite + React Router DOM + TypeScript + Tailwind CSS
│   ├── public/          # Static fonts, images, shape videos, robots.txt, sitemap.xml
│   ├── src/             # Storefront, admin panel, contexts, API client, types
│   ├── .env.example     # Public frontend environment variable template
│   └── vercel.json      # Vercel config when Root Directory is set to `frontend`
├── backend/             # Node.js Express 5 REST API & built-in node:sqlite database
│   ├── src/             # Routes, services, middleware, DB migrations & seed scripts
│   └── .env.example     # Backend environment variable template
└── docs/                # Deployment, QA, branding, and checklist documentation
```

---

## Prerequisites

- **Node.js** `>= 22.13.0` (uses built-in `node:sqlite` — no native addon compilation required)
- **npm** (bundled with Node.js)

---

## Local Development

### 1. Start the Backend API

```bash
cd backend
cp .env.example .env
npm install
npm run db:migrate
npm run db:seed:demo    # Optional: load demo catalog data
npm run admin:create    # Create an admin account
npm run dev             # Starts API on http://localhost:5000
```

> On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

### 2. Start the Frontend Storefront

```bash
cd frontend
cp .env.example .env
npm install
npm run dev             # Starts Vite dev server on http://127.0.0.1:3000
```

Open `http://127.0.0.1:3000` in your browser.

---

## Deploying to Vercel

### Frontend Deployment (Recommended)

This repository includes both a root [vercel.json](vercel.json) and [frontend/vercel.json](frontend/vercel.json), so you can deploy from Vercel either way:

1. Push your changes to GitHub.
2. In the **Vercel Dashboard**, click **Add New → Project** and import this repository.
3. Configure the project:
   - **Root Directory:** `frontend` *(recommended; leaving it at repo root also works via the root `vercel.json`)*
   - **Framework Preset:** `Vite`
   - **Install Command:** `npm install` *(or `npm --prefix frontend install` from repo root)*
   - **Build Command:** `npm run build` *(or `npm --prefix frontend run build` from repo root)*
   - **Output Directory:** `dist` *(or `frontend/dist` from repo root)*
4. Add **Environment Variables** in **Project → Settings → Environment Variables**:

   | Variable | Description | Example |
   | :--- | :--- | :--- |
   | `VITE_API_URL` | Public HTTPS base URL of your deployed backend API | `https://api.your-domain.in/api/v1` |
   | `VITE_SITE_URL` | Public URL of your Vercel or custom domain | `https://calliro.vercel.app` |

   > Never add backend secrets (`JWT_SECRET`, `ADMIN_JWT_SECRET`, Razorpay secrets, SMTP credentials, etc.) to Vercel frontend environment variables.

5. Click **Deploy**.

SPA fallback rewrites (`/((?!assets/|images/|fonts/|videos/|...).*) → /index.html`), security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), and cache headers for `/assets/`, `/fonts/`, `/images/`, and `/videos/` are already configured in `vercel.json`.

### Backend Deployment Note

Do **not** deploy `backend/` with SQLite (`calliro_india.db`) to Vercel Serverless Functions — serverless filesystems are ephemeral, so database changes and local uploads will be lost on cold starts and redeploys.

Deploy `backend/` to a persistent Node.js host with a mounted disk (e.g., **Render**, **Railway**, **Fly.io**, or a **Linux VPS** running Node 22.13+):

1. Set `NODE_ENV=production` and `FRONTEND_ORIGIN=https://your-vercel-domain.vercel.app` (comma-separated if allowing multiple origins) for CORS.
2. Generate strong random strings (32+ chars) for `JWT_SECRET` and `ADMIN_JWT_SECRET`.
3. Keep `CHECKOUT_LIVE_ENABLED=false` until live Razorpay credentials and pricing/GST rules are finalized.
4. Configure **S3 / Cloudflare R2** credentials so uploaded CMS/product media persists permanently.
5. Set `VITE_API_URL` in Vercel to `https://<your-backend-host>/api/v1` and redeploy the frontend.

---

## Available Scripts

### Frontend (`frontend/`)

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server on port `3000` |
| `npm run build` | Build production bundle to `frontend/dist` |
| `npm run preview` | Preview production build locally on port `3000` |
| `npm run typecheck` | Run TypeScript type check (`tsc --noEmit`) |

### Backend (`backend/`)

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start API with watch mode (`node --watch src/server.js`) |
| `npm start` | Start API server (`node src/server.js`) |
| `npm run db:migrate` | Run SQLite database migrations |
| `npm run db:seed:demo` | Seed demo products and catalog data |
| `npm run db:clear:demo` | Clear demo data |
| `npm run admin:create` | Create an admin user |
| `npm run test:db` | Run database verification |
| `npm run test:master` | Run master verification suite |
| `npm run test:e2e` | Run end-to-end verification suite |

---

## Additional Documentation

See the [`docs/`](docs/) directory for detailed guides:

- [Vercel Deployment Guide](docs/VERCEL_DEPLOYMENT_GUIDE.md)
- [Staging Deployment Guide](docs/STAGING_DEPLOYMENT_GUIDE.md)
- [Production Deployment Checklist](docs/DEPLOYMENT_AND_PRODUCTION_CHECKLIST.md)
- [Environment Variables Checklist](docs/ENVIRONMENT_VARIABLES_CHECKLIST.md)
- [Manual QA Checklist](docs/MANUAL_QA_CHECKLIST.md)
