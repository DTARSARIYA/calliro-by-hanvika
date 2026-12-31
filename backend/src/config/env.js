import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(backendRoot, '.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const rawDbPath = process.env.DB_PATH || './calliro_india.db';
const rawUploadsDir = process.env.UPLOADS_DIR || './uploads';
const rawFrontendOrigin =
  process.env.FRONTEND_ORIGIN ||
  process.env.FRONTEND_URL ||
  process.env.CORS_ORIGIN ||
  'http://localhost:3000';

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  isDevelopment: nodeEnv === 'development',
  port: Number(process.env.PORT || 5000),
  frontendOrigin: rawFrontendOrigin,
  dbPath: path.isAbsolute(rawDbPath) ? rawDbPath : path.resolve(backendRoot, rawDbPath),
  uploadsDir: path.isAbsolute(rawUploadsDir)
    ? rawUploadsDir
    : path.resolve(backendRoot, rawUploadsDir),

  // Secrets — never exposed to frontend
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminJwtSecret: process.env.ADMIN_JWT_SECRET || '',
  adminJwtExpiresIn: process.env.ADMIN_JWT_EXPIRES_IN || '12h',

  // Safety gate: live checkout stays disabled until client supplies credentials & approves rules
  checkoutLiveEnabled: process.env.CHECKOUT_LIVE_ENABLED === 'true',

  // Opt-in ephemeral demo bootstrap for Render Free Tier (never enabled by default)
  allowAutoSeedDb: process.env.ALLOW_AUTO_SEED_DB === 'true',
  seedAdminEmail: (process.env.SEED_ADMIN_EMAIL || '').trim(),
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD || '',

  razorpay: {
    mode: process.env.RAZORPAY_MODE || 'sandbox',
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
    isConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
  },

  shipping: {
    provider: process.env.SHIPPING_PROVIDER || 'unconfigured',
    apiKey: process.env.SHIPPING_API_KEY || '',
    apiSecret: process.env.SHIPPING_API_SECRET || '',
    isConfigured: Boolean(
      process.env.SHIPPING_PROVIDER &&
        process.env.SHIPPING_PROVIDER !== 'unconfigured' &&
        process.env.SHIPPING_API_KEY
    ),
  },

  otp: {
    provider: process.env.OTP_PROVIDER || 'local_dev_console',
    isConfigured: process.env.OTP_PROVIDER !== 'local_dev_console' && Boolean(process.env.OTP_PROVIDER),
  },

  storage: {
    provider: process.env.STORAGE_PROVIDER || 'local_dev_fallback',
    bucket: process.env.S3_BUCKET || '',
    isConfigured: Boolean(
      process.env.S3_BUCKET && process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY
    ),
  },

  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
    isConfigured: Boolean(
      (process.env.CLOUDINARY_CLOUD_NAME || '').trim() &&
        (process.env.CLOUDINARY_API_KEY || '').trim() &&
        (process.env.CLOUDINARY_API_SECRET || '').trim()
    ),
  },

  turso: {
    url: (process.env.TURSO_DATABASE_URL || '').trim(),
    authToken: (process.env.TURSO_AUTH_TOKEN || '').trim(),
    isConfigured: Boolean((process.env.TURSO_DATABASE_URL || '').trim()),
  },
};
