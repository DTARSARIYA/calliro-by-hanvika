# Calliro by Harvika (India) — Known Limitations & Pending Inputs

## 1. Known M1 Technical Limitations
- **PDF Export Mechanism:** `/admin/reports` produces a structured, print-styled printable PDF report via the browser's native print dialog (`window.print()`). Server-side binary PDF rendering is not included in M1.
- **Cloud Storage (S3/R2):** `storageService.js` enforces strict MIME/extension/size validation and reports configuration readiness via `GET /api/v1/admin/storage/status`, but **actual cloud uploads are BLOCKED** until S3/R2 credentials are provided.
- **OTP Delivery:** Uses a clearly labeled `local_dev_console` adapter in development (never logs OTPs in production; throws `503` in production if unconfigured).
- **Node.js Runtime:** Local machine runs `v25.2.1` (emits `ExperimentalWarning: SQLite`). Staging and Production should run **Node.js 22 LTS or 24 LTS**.
- **Phase 2 & 3 Deferred:** WhatsApp concierge, Video Call/Store Visit booking, Custom Ring Builder, Hand-Size Carat Visualizer, Digital Certificate Vault, Compare drawer, Gift QR, AI assistant, and WebAR Try-On are intentionally **not implemented** in M1.

## 2. Pending Client Inputs (Required Before Production Launch)
1. Product photographs & master catalog sheet (to replace the 11 `DEMO DATA` draft items).
2. Daily metal rates, making-charge rules, GST slabs, and HSN codes.
3. Registered legal entity name, company GSTIN, and seller GST state code (for CGST+SGST vs IGST invoices).
4. Approved business policies: exact return window days, buyback %, lifetime exchange formula, free-shipping threshold, and finalized legal text.
5. Experience Center / store addresses, final logo & brand assets.
6. Final domain name & DNS access.
7. Third-party API credentials: Razorpay (sandbox & live), Courier partner (`Shiprocket`/`Delhivery`/`BlueDart`), Indian SMS/Email OTP provider, and S3/R2 object storage.
