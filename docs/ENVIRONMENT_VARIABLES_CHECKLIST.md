# Calliro by Harvika (India) — Environment Variables Checklist

## Backend (`backend/.env` — NEVER commit real values)
Template: [backend/.env.example](file:///D:/Calliro_DRD/backend/.env.example)

| Variable | Required | Current State | Notes |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | Yes | `development` | Set `staging` or `production` per environment |
| `PORT` | Yes | `5000` | Backend HTTP port |
| `FRONTEND_ORIGIN` | Yes | `http://localhost:3000` | Set to HTTPS staging/prod domain |
| `DB_PATH` | Yes | `./calliro_india.db` | Exact approved India SQLite DB filename |
| `JWT_SECRET` | Yes | Pending per env | Strong random string (≥32 chars) for **customer** tokens |
| `ADMIN_JWT_SECRET` | Yes | Pending per env | **Separate** strong random string (≥32 chars) for **admin** RBAC tokens |
| `CHECKOUT_LIVE_ENABLED` | Yes | **`false`** | **Must stay `false`** until client approval & live credentials |
| `RAZORPAY_MODE` | Yes | `sandbox` | Switch only after client approval |
| `RAZORPAY_KEY_ID` | For payments | Pending client | Public key returned only in order response |
| `RAZORPAY_KEY_SECRET` | For payments | Pending client | Backend-only secret |
| `RAZORPAY_WEBHOOK_SECRET` | For webhooks | Pending client | Backend-only HMAC secret |
| `SHIPPING_PROVIDER` | For courier | `unconfigured` | `shiprocket` / `delhivery` / `bluedart` |
| `SHIPPING_API_KEY` / `SECRET` | For courier | Pending client | Backend-only |
| `OTP_PROVIDER` | For OTP | `local_dev_console` | Blocked in production until SMS/Email configured |
| `SMS_API_KEY` / `EMAIL_SMTP_*` | For OTP | Pending client | Backend-only |
| `STORAGE_PROVIDER` | For uploads | `local_dev_fallback` | Set to `s3` or `r2` with credentials below |
| `S3_ENDPOINT` / `S3_REGION` / `S3_BUCKET` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` / `S3_PUBLIC_BASE_URL` | For cloud uploads | Pending client | Backend-only |

## Frontend (`frontend/.env.local` — Public Variables Only)
Template: [frontend/.env.example](file:///D:/Calliro_DRD/frontend/.env.example)

| Variable | Required | Current State | Notes |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Yes | `http://localhost:5000/api/v1` | Public HTTPS API URL in staging/prod |
| `NEXT_PUBLIC_SITE_URL` | Yes | `http://localhost:3000` | Public canonical domain for `sitemap.xml`, `robots.txt`, JSON-LD |
