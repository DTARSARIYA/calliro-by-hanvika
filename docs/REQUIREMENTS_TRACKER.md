# Calliro by Harvika (India) — Final M1 Requirements Tracker

> Source of Truth: `Calliro_by_Harvika_India_PRD_and_SOW.pdf` (v1.0, Dec 24, 2026)

| ID | Requirement | Priority | Milestone | Final Status | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| M0 | UI/UX Design Plan, Sitemap, Wireframes & Design System | — | M0 | Completed and verified | Approved in `audit_and_plan.md` |
| IN-01 | Catalog & Heritage Lines (11 categories) | P0 | M1 | Completed and verified | All 11 categories, PLPs, cards, variants; demo data isolated |
| IN-02 | Search & Faceted Filters (INR, Purity, Shape, Carat, Occasion, Ready-to-Ship) | P0 | M1 | Completed and verified | Autocomplete + live SQLite filters + sort + clear |
| IN-03 | PDP & Transparent Price Breakup (Metal + Diamond + Making + GST + Pincode) | P0 | M1 | Completed but awaiting credentials | Engine & UI verified; live prices/ETAs await client rules & courier keys |
| IN-04 | Cart, Coupons, GSTIN & Razorpay Checkout | P0 | M1 | Completed but awaiting credentials | HMAC & webhook idempotency verified; `CHECKOUT_LIVE_ENABLED=false` |
| IN-05 | Customer Accounts (Email/Phone OTP, Addresses, Wishlist) & Order Tracking | P0 | M1 | Completed but awaiting credentials | Local dev OTP adapter active; real SMS/Email provider awaits keys |
| ADM-01 | Admin Auth & RBAC (4 roles + audit logs) | P0 | M1 | Completed and verified | Server-side RBAC matrix + bcrypt CLI bootstrap |
| ADM-02 | Admin Products, Variants, Categories, Collections, SEO | P0 | M1 | Completed and verified | Demo publish guard enforced (`409`) |
| ADM-03 | Admin Pricing, Metal Rates, Making Charges & GST Config | P0 | M1 | Pending client input | `super_admin` UI/APIs ready; zero invented rates |
| ADM-04 | Admin Diamond Inventory (4Cs, Cert, Bulk Import) | P0 | M1 | Completed and verified | Manual CRUD + validated import |
| ADM-05 | Admin Orders, Tracking & Certified Stage Gate | P0 | M1 | Completed and verified | Mandatory `certificateReference` enforced |
| ADM-06 | Admin Customers, Coupons, CMS & CSV/PDF Reports | P0 | M1 | Completed and verified | CSV download + printable PDF summary + public `/cms/home` |
| NFR-01 | SEO (Metadata, Canonical, OG, JSON-LD Product + Breadcrumb, sitemap, robots) | P0 | M1 | Completed and verified | Demo items excluded from indexing & Product JSON-LD |
| NFR-02 | Security (Helmet, CORS, Zod, JWT/RBAC, HMAC, no secrets) | P0 | M1 | Completed and verified | Zero secrets committed; live checkout gated off |
| IN-06 | WhatsApp Concierge & Video Call / Store Visit Booking | P1 | M2 | Not implemented | Out of M1 scope (Phase 2) |
| IN-07 | Custom Ring Builder & Hand-Size Carat Visualizer | P1 | M2 | Not implemented | Out of M1 scope (Phase 2) |
| IN-08 | Digital Certificate Vault (QR, PDF, BIS, Invoice, Buyback) | P1 | M2 | Not implemented | Out of M1 scope (Phase 2) |
| IN-09 | Compare (3–4 items) & Gift Wrap / Video Message QR | P1 | M2 | Not implemented | Out of M1 scope (Phase 2) |
| IN-10 | AI Assistant & WebAR Try-On | P2 | M3 | Not implemented | Out of M1 scope (Phase 3) |
