# Calliro by Harvika (India) — Vercel Deployment Guide (React + Vite)

## 1. Vercel Project Settings (`frontend/`)
Deploy the **`frontend`** folder as a Vercel project:

- **Root Directory:** `frontend`
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Install Command:** `npm install`

[vercel.json](file:///D:/Calliro_DRD/frontend/vercel.json) already configures:
- SPA fallback rewrites (`/(.*) → /index.html`, excluding `/assets/`, `/images/`, `robots.txt`, `sitemap.xml`)
- Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`)
- Cache headers for built `/assets/` and `/images/`

## 2. Vercel Environment Variables
Add these in **Vercel Dashboard → Project → Settings → Environment Variables**:

| Key | Example Value |
| :--- | :--- |
| `VITE_API_URL` | `https://api.your-backend-domain.in/api/v1` |
| `VITE_SITE_URL` | `https://your-vercel-or-custom-domain.in` |

*(Do **NOT** put any backend secrets, JWT keys, or Razorpay secret keys in Vercel frontend env vars.)*

## 3. Important Note for Backend (`backend/` + `calliro_india.db`)
Vercel hosts the **React + Vite frontend** perfectly, **but do NOT deploy SQLite (`calliro_india.db`) to Vercel Serverless Functions** because serverless filesystems are ephemeral (data resets on redeploys).

Host `backend/` on a persistent Node.js server with a mounted disk (e.g., **Render**, **Railway**, **Fly.io**, or a **Linux VPS** with Node 22/24 LTS):
1. Set `FRONTEND_ORIGIN=https://your-vercel-or-custom-domain.in` in backend `.env` (for CORS).
2. Keep `CHECKOUT_LIVE_ENABLED=false` until client approval & live credentials are ready.
3. Point Vercel's `VITE_API_URL` to that backend's HTTPS `/api/v1` URL.
4. Once `local_dev_fallback` uploads move to production, configure **S3 / Cloudflare R2** credentials so uploaded images persist permanently.
