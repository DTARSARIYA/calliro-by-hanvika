# Calliro by Harvika (India) — Sprint 1 Plan: Foundation & Database

> **Source of Truth:** `Calliro_by_Harvika_India_PRD_and_SOW.pdf` (v1.0, Dec 24, 2026)  
> **Scope:** M1 / P0 Foundation Only — No Phase 2 (P1) or Phase 3 (P2) features. No USA-specific logic.

---

## 1. Sprint 1 Deliverables

### A. Project Structure & Documentation
- `docs/SPRINT_1_PLAN.md` — Sprint 1 deliverables, acceptance criteria, and runtime note.
- `docs/REQUIREMENTS_TRACKER.md` — Living requirement mapping (`IN-01` to `IN-10` + Admin + NFRs + SOW Milestones).
- Root `.gitignore` — Excludes `node_modules`, `.env`, `.next`, `calliro_india.db*`, logs, and local uploads.

### B. Backend Foundation (`backend/`)
- Node.js + Express REST API server (`src/server.js`, `src/app.js`).
- SQLite database connection (`src/config/db.js`) using `calliro_india.db` with `WAL` mode, `foreign_keys = ON`, and `busy_timeout = 5000`.
- Built-in `node:sqlite` driver (`DatabaseSync`) — zero native C++ build friction across Node 22 LTS, Node 24 LTS, and the currently installed Node `v25.2.1`. *(Production/Staging recommended runtime: Node.js 22 LTS or 24 LTS.)*
- Versioned SQL migration runner (`src/db/migrate.js`) and initial schema migration (`src/db/migrations/001_initial_schema.sql`) covering all M1 tables with constraints, indexes, and explicit `is_demo` / `is_configured` flags.
- Safe dev-only demo seed script (`src/db/seed.js`) and demo cleanup script (`src/db/clearDemo.js`):
  - Seeds the 4 RBAC roles (`super_admin`, `catalog_manager`, `order_manager`, `support`).
  - Seeds all 11 P0 product categories from `IN-01`.
  - Seeds `store_settings` with all unconfirmed client policies marked `Pending Client Approval`.
  - Leaves GST rates, HSN codes, metal rates, and making-charge rules **unconfigured** (`NULL` / `is_configured = 0`) — no invented business values.
  - Seeds small `DEMO DATA` sample products across all 11 categories with `is_demo = 1`, `has_igi_cert = 0`, `has_sgl_cert = 0`, `bis_hallmark_code = NULL`, and refuses to run when `NODE_ENV=production`.
  - Checkout gate flag defaults to disabled (`checkout_live_enabled = false`).
- Core middleware: `env.js`, `errorHandler.js`, `validate.js` (Zod), `auth.js` (customer JWT & admin RBAC guards), `rateLimit.js`.
- Foundation endpoints:
  - `GET /api/v1/health` (server + SQLite connectivity + environment status)
  - `GET /api/v1/meta/status` (environment flags, demo-mode flag, `checkout_live_enabled`, category count, pending configuration keys)
  - `GET /api/v1/categories` (real DB categories with active product counts)
- `.env.example` listing all required environment variables (Razorpay, courier, OTP, S3/R2, JWT) with **no real secrets**.

### C. Frontend Foundation (`frontend/`)
- Next.js (App Router) + React.js + TypeScript + Tailwind CSS.
- Calliro Modern Heritage design system tokens (`globals.css`, typography via `Cormorant Garamond` + `Plus Jakarta Sans`).
- Core reusable UI primitives (`src/components/ui/`: `Button`, `Badge`, `Card`, `Container`, `SectionHeading`).
- Minimal layout shell (`Header`, `Footer`) with India-only navigation placeholders for all 11 P0 categories.
- Typed API helper (`src/lib/api.ts`) and INR formatter (`src/lib/format.ts`).
- Initial foundation home page (`src/app/page.tsx`) rendering the Calliro brand identity, all 11 P0 categories from the backend DB (with clear `DEMO` / pending-config status indicators), and live backend/DB connection check.
- `robots.ts` and `sitemap.ts` foundations.
- `.env.example` with only public non-secret variables (`NEXT_PUBLIC_API_URL`).

---

## 2. Sprint 1 Acceptance Criteria

- [ ] `backend/` and `frontend/` follow the approved architecture exactly.
- [ ] `calliro_india.db` is created cleanly by the migration runner with `WAL` mode and `foreign_keys = ON`.
- [ ] Running migrations twice is idempotent (no duplicate tables or errors).
- [ ] Demo seed creates all 11 P0 categories and 11 `DEMO DATA` products, with zero fake IGI/SGL/BIS certificates and zero invented GST/HSN/making-charge/metal-rate numbers.
- [ ] Seed script refuses to run when `NODE_ENV=production`.
- [ ] Demo cleanup script removes demo products/variants without harming schema or roles.
- [ ] `store_settings` marks all unconfirmed client decisions as `Pending Client Approval`.
- [ ] `GET /api/v1/health`, `GET /api/v1/meta/status`, and `GET /api/v1/categories` return valid standard-envelope JSON responses backed by `calliro_india.db`.
- [ ] Frontend builds cleanly (`next build`) with TypeScript strict mode and Tailwind design tokens.
- [ ] Zero USA-specific features, zero fake payments, zero secrets committed.
