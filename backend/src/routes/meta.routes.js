import { Router } from 'express';
import { getDb } from '../config/db.js';
import { env } from '../config/env.js';
import { sendSuccess } from '../middleware/errorHandler.js';

const router = Router();

router.get('/health', async (_req, res) => {
  const db = getDb();
  const row = await db.prepare('SELECT 1 AS ok').get();
  let journalMode = db.isRemote ? 'turso_managed' : 'unknown';
  if (!db.isRemote) {
    try {
      const journalRow = await db.prepare('PRAGMA journal_mode').get();
      journalMode = journalRow?.journal_mode || 'unknown';
    } catch {
      journalMode = 'unknown';
    }
  }

  return sendSuccess(res, {
    status: row?.ok === 1 ? 'healthy' : 'degraded',
    service: 'calliro-india-backend',
    region: 'IN',
    currency: 'INR',
    environment: env.nodeEnv,
    database: {
      mode: db.mode,
      filename: db.isRemote ? 'turso' : 'calliro_india.db',
      connected: row?.ok === 1,
      journalMode,
    },
    checkoutLiveEnabled: env.checkoutLiveEnabled,
    timestamp: new Date().toISOString(),
  });
});

router.get('/meta/status', async (_req, res) => {
  const db = getDb();
  const categoryCount = (await db.prepare('SELECT COUNT(*) AS count FROM categories WHERE is_active = 1').get()).count;
  const demoProductCount = (await db.prepare('SELECT COUNT(*) AS count FROM products WHERE is_demo = 1').get()).count;
  const liveProductCount = (await db.prepare("SELECT COUNT(*) AS count FROM products WHERE is_demo = 0 AND status = 'active'").get()).count;
  const pendingSettings = await db.prepare(
      "SELECT key, description FROM store_settings WHERE approval_status = 'Pending Client Approval' ORDER BY key"
    ).all();

  return sendSuccess(res, {
    brand: 'Calliro by Hanvika',
    market: 'India',
    currency: 'INR',
    checkoutLiveEnabled: env.checkoutLiveEnabled,
    integrations: {
      razorpay: { mode: env.razorpay.mode, configured: env.razorpay.isConfigured },
      shipping: { provider: env.shipping.provider, configured: env.shipping.isConfigured },
      otp: { provider: env.otp.provider, configured: env.otp.isConfigured },
      storage: { provider: env.storage.provider, configured: env.storage.isConfigured },
    },
    catalog: {
      activeCategories: categoryCount,
      demoProducts: demoProductCount,
      liveProducts: liveProductCount,
    },
    pendingClientApprovals: pendingSettings,
  });
});

export default router;
