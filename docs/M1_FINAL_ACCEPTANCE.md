# Calliro by Harvika (India) — M1 Final Acceptance

> **Status:** M1 MVP (Sprints 1–5) **Approved for Staging Review** — Production deployment and live checkout remain **blocked** pending client inputs and credentials.  
> **Source of Truth:** `Calliro_by_Harvika_India_PRD_and_SOW.pdf` (v1.0, Dec 24, 2026)

## 1. Completed Sprint Summary
- **M0 (Audit & UI/UX):** Repository audit, requirements mapping (`IN-01`–`IN-10`), Calliro Modern Heritage design system, sitemap, DB schema, REST API plan.
- **Sprint 1 (Foundation & Database):** `backend/` (Node.js + Express) + `frontend/` (Next.js 15 + React 19 + TypeScript + Tailwind CSS v4) + SQLite `calliro_india.db` (29 tables, WAL mode, FK=ON, idempotent migrations, safe `DEMO DATA` seed).
- **Sprint 2 (Catalog, Search, Pricing & PDP):** `IN-01`, `IN-02`, `IN-03` — all 11 P0 categories, PLPs, instant autocomplete search, live SQLite faceted filters, integer-paise pricing/GST engine, Indian pincode checker, PDP with conditional certification display.
- **Sprint 3 (Accounts, Cart, Checkout & Tracking):** `IN-04`, `IN-05` — Email/Phone OTP auth (local dev adapter), profile, saved addresses, persistent wishlist, persistent cart, coupon validation, GSTIN checkout quote, Razorpay sandbox HMAC & webhook idempotency, Order Tracking timeline.
- **Sprint 4 (Core Admin Panel & RBAC):** Server-side RBAC (`super_admin`, `catalog_manager`, `order_manager`, `support`), bcrypt CLI bootstrap, audit logs, dashboard, product/variant/category/collection CRUD, pricing/GST config UI, diamond inventory + validated import, order status & tracking (`Certified` requires `certificateReference`), customers, coupons, CMS, CSV export.
- **Sprint 5 (SEO, Security, Storage Readiness, Reports & QA):** `storageService.js` (MIME/size validation, S3/R2 adapter readiness), structured sales/GST report summary + printable PDF view (`/admin/reports`), `robots.txt` (`/login/` added), Open Graph + `BreadcrumbList` JSON-LD, `noindex` for demo items, full Next.js production build verification.

## 2. Final Route & API Inventory
- **Public Storefront (`13`):** `/`, `/jewelry`, `/jewelry/[category]` (11 P0 categories), `/search`, `/products/[slug]`, `/login`, `/cart`, `/checkout`, `/track-order`, `/account`, `/account/addresses`, `/account/wishlist`, `/account/orders`
- **SEO (`2`):** `/robots.txt`, `/sitemap.xml`
- **Admin (`10`):** `/admin/login`, `/admin`, `/admin/products`, `/admin/diamonds`, `/admin/pricing`, `/admin/orders`, `/admin/customers`, `/admin/coupons`, `/admin/cms`, `/admin/reports`
- **Backend REST API (`/api/v1`):**
  - Meta/CMS: `GET /health`, `GET /meta/status`, `GET /cms/home`
  - Catalog/Search/Pincode: `GET /categories`, `GET /collections`, `GET /products`, `GET /products/:slug`, `GET /search/autocomplete`, `GET /pincode/:pincode`
  - Auth/Account: `POST /auth/otp/request`, `POST /auth/otp/verify`, `POST /auth/logout`, `GET /auth/me`, `GET/PUT /account/profile`, `CRUD /account/addresses`, `GET/POST/DELETE /account/wishlist`, `GET /account/orders`, `GET /account/orders/:orderNumber`, `GET /orders/track`
  - Cart/Checkout/Webhooks: `GET /cart`, `POST/PATCH/DELETE /cart/items`, `POST/DELETE /cart/coupon`, `POST /checkout/quote`, `POST /checkout/razorpay/order`, `POST /checkout/razorpay/verify`, `POST /webhooks/razorpay`
  - Admin (RBAC): `POST /admin/auth/login`, `GET /admin/auth/me`, `GET /admin/dashboard`, `CRUD /admin/categories`, `GET/POST /admin/collections`, `CRUD /admin/products`, `POST /admin/products/:productId/variants`, `GET/POST /admin/diamonds`, `POST /admin/diamonds/import`, `GET /admin/pricing`, `PUT /admin/pricing/metal-rates`, `POST /admin/pricing/making-charges`, `POST /admin/pricing/gst-configs`, `GET /admin/orders`, `PATCH /admin/orders/:id/status`, `POST /admin/orders/:id/shipment`, `GET /admin/customers`, `GET/POST /admin/coupons`, `GET/POST /admin/cms/sections`, `GET /admin/storage/status`, `GET /admin/reports/sales.csv`, `GET /admin/reports/sales/summary`, `GET /admin/audit-logs`

## 3. Database & Migration Status
- File: `backend/calliro_india.db` (single instance; no stray `.db` files in root)
- Pragmas: `journal_mode = wal`, `foreign_keys = ON`, `busy_timeout = 5000`
- Applied Migration: `001_initial_schema.sql` (29 tables, `PRAGMA foreign_key_check = 0`)
- Demo Data: 11 `DEMO DATA` products (`is_demo = 1`, `status = 'draft'`), 0 fake certificates, 0 invented rates/GST/making charges, 13 `Pending Client Approval` settings.

## 4. Automated Test & Build Verification
- `npm.cmd run test:db` — **PASS**
- `npm.cmd run test:sprint2` — **PASS**
- `npm.cmd run test:sprint3` — **PASS**
- `npm.cmd run test:sprint4` — **PASS**
- `npm.cmd run test:sprint5` — **PASS**
- `npx.cmd tsc --noEmit` — **PASS**
- `npm.cmd run build` (Next.js 15.5.31) — **PASS** (`25/25` routes generated, shared JS `103 kB`)
- Final handover security/export check (`handover_check.mjs`) — **PASS**

## 5. Production Launch Blockers
1. `CHECKOUT_LIVE_ENABLED=false` (must remain `false` until sign-off).
2. Missing Razorpay sandbox/live credentials, shipping courier credentials, OTP SMS/Email credentials, and S3/R2 storage credentials.
3. Missing client-approved metal rates, making-charge rules, GST slabs, HSN codes, legal entity name, GSTIN, and seller state code.
4. Missing product photography, master catalog sheet (to replace `DEMO DATA`), store addresses, final domain/DNS, and finalized legal policy text.
5. Phase 2 (`IN-06`–`IN-09`) and Phase 3 (`IN-10`) are strictly out of scope for M1.
