# Calliro by Harvika (India) — Manual QA Checklist

> **Honesty Rule:** Automated API/DB/build checks executed in this session are marked `PASS`. Interactive browser checks (desktop, tablet, mobile viewports) and live third-party integrations requiring credentials are marked `BLOCKED` so they are executed by the QA reviewer on the staging browser environment.

| # | Area / Test Case | Method | Status | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Homepage & connectivity check (`/`) | API + Build | **PASS** | `next build` & `/health` + `/categories` verified |
| 2 | Homepage & nav visual QA (desktop/tablet/mobile) | Live Browser | **BLOCKED** | Requires interactive staging browser review |
| 3 | All 11 P0 jewelry categories & PLPs | API + Build | **PASS** | `verifySprint2.js` verified all 11 categories |
| 4 | Search autocomplete & all filters (`14K`/`18K`/`22K`, shape, carat, occasion, Ready-to-Ship, INR price) | API | **PASS** | `verifySprint2.js` verified against SQLite |
| 5 | PDP (`[slug]`), variants, conditional certs & price breakup | API + Build | **PASS** | Zero fake certs; `demo_placeholder` & `pending_configuration` verified |
| 6 | Pincode validation (valid/invalid/unconfigured courier) | API | **PASS** | Invalid returns `400`; valid returns honest unconfigured state |
| 7 | Customer OTP login (request, cooldown, expiry, verify) | API | **PASS** | Local dev console adapter; real SMS/Email **BLOCKED** (no keys) |
| 8 | Account, Addresses CRUD, Wishlist & Order isolation | API | **PASS** | `verifySprint3.js` verified strict `customer_id` isolation |
| 9 | Cart, coupons, checkout quote & demo/gate blocking | API | **PASS** | Blocks `DEMO DATA` and `CHECKOUT_LIVE_ENABLED=false` |
| 10 | Razorpay sandbox payment end-to-end | Live Sandbox | **BLOCKED** | Awaiting client `RAZORPAY_KEY_ID`/`SECRET`/`WEBHOOK_SECRET` |
| 11 | Razorpay HMAC signature & webhook idempotency | API / Unit | **PASS** | `crypto.timingSafeEqual` & `webhook_events` UNIQUE verified |
| 12 | Order tracking timeline (`Confirmed → Delivered`) | API + Build | **PASS** | `Certified` stage enforces mandatory `certificateReference` |
| 13 | Admin login & 4-role RBAC (`super_admin`, `catalog_manager`, `order_manager`, `support`) | API | **PASS** | `verifySprint4.js` verified 401/403/200 matrix |
| 14 | Admin Products, Diamonds, Pricing, Orders, Customers, Coupons & CMS | API + Build | **PASS** | Demo publish guard (`409`), diamond validation, audit logs |
| 15 | Sales & GST CSV export (incl. empty report handling) | API | **PASS** | Verified exact CSV header & 0-row empty behavior |
| 16 | Printable PDF report (`/admin/reports`) | API + Build | **PASS** | Uses **browser print-to-PDF** (`window.print()`) backed by `/admin/reports/sales/summary` (verified 0-row paid/pending/failed/cancelled buckets) |
| 17 | Product image / cert PDF cloud upload (S3/R2) | Adapter + API | **BLOCKED** | MIME/size validation passes (`verifySprint5.js`); live S3/R2 upload blocked pending bucket credentials |
| 18 | Interactive browser visual QA (forms, drawers, mobile sticky bars, keyboard nav) | Live Browser | **BLOCKED** | Requires staging browser pass on desktop, tablet, and mobile |
