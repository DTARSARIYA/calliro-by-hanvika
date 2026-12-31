import crypto from 'node:crypto';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { getDb } from '../config/db.js';
import { env } from '../config/env.js';
import { validate } from '../middleware/validate.js';
import { requireCustomerAuth } from '../middleware/auth.js';
import { AppError, sendSuccess } from '../middleware/errorHandler.js';
import { calculatePriceBreakup } from '../services/pricingService.js';
import { getStorageStatus } from '../services/storageService.js';
import { getWhatsAppStatus } from '../services/whatsappService.js';

const router = Router();

function optionalCustomerId(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ') && env.jwtSecret) {
    try {
      const p = jwt.verify(header.slice(7).trim(), env.jwtSecret);
      return p.scope === 'customer' ? p.sub : null;
    } catch {
      return null;
    }
  }
  return null;
}

// --- IN-06: Video Consultation & Experience Center Appointments ---
const appointmentSchema = z.object({
  appointmentType: z.enum(['video_call', 'experience_center']),
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^[6-9][0-9]{9}$/, 'Enter a valid 10-digit Indian mobile number.'),
  email: z.string().trim().email().optional().nullable(),
  preferredDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format.'),
  preferredSlot: z.string().trim().min(3).max(40),
  locationLabel: z.string().trim().max(120).optional().nullable(),
  topic: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

router.post('/appointments', validate({ body: appointmentSchema }), async (req, res) => {
  const db = getDb();
  const b = req.body;
  const ref = `APT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const customerId = optionalCustomerId(req);

  const ins = await db.prepare(
      `INSERT INTO appointments (
         reference_code, customer_id, appointment_type, full_name, phone, email,
         preferred_date, preferred_slot, location_label, topic, notes, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested')`
    )
    .run(
      ref, customerId, b.appointmentType, b.fullName, b.phone, b.email || null,
      b.preferredDate, b.preferredSlot, b.locationLabel || null, b.topic || null, b.notes || null
    );

  return sendSuccess(
    res,
    {
      id: ins.lastInsertRowid,
      referenceCode: ref,
      status: 'requested',
      appointmentType: b.appointmentType,
      preferredDate: b.preferredDate,
      preferredSlot: b.preferredSlot,
      notificationStatus: getWhatsAppStatus().configured ? 'queued' : 'whatsapp_unconfigured',
    },
    undefined,
    201
  );
});

router.get('/account/appointments', requireCustomerAuth, async (req, res) => {
  const db = getDb();
  const customer = await db
    .prepare('SELECT email, phone FROM customers WHERE id = ?')
    .get(req.customer.sub);

  const email = customer?.email ? String(customer.email).trim().toLowerCase() : null;
  const phone = customer?.phone ? String(customer.phone).trim() : null;

  const whereParts = ['customer_id = ?'];
  const params = [req.customer.sub];
  if (email) {
    whereParts.push('(customer_id IS NULL AND LOWER(email) = ?)');
    params.push(email);
  }
  if (phone) {
    whereParts.push('(customer_id IS NULL AND phone = ?)');
    params.push(phone);
  }
  const whereSql = whereParts.join(' OR ');

  let rows;
  try {
    rows = await db
      .prepare(
        `SELECT id, reference_code AS referenceCode, appointment_type AS appointmentType,
                full_name AS fullName, phone, email,
                preferred_date AS preferredDate, preferred_slot AS preferredSlot,
                location_label AS locationLabel, topic, notes, status,
                meeting_link AS meetingLink, admin_note AS adminNote,
                created_at AS createdAt, updated_at AS updatedAt
         FROM appointments
         WHERE ${whereSql}
         ORDER BY id DESC`
      )
      .all(...params);
  } catch {
    // Fallback if migration 011 (admin_note) has not yet been applied
    rows = await db
      .prepare(
        `SELECT id, reference_code AS referenceCode, appointment_type AS appointmentType,
                full_name AS fullName, phone, email,
                preferred_date AS preferredDate, preferred_slot AS preferredSlot,
                location_label AS locationLabel, topic, notes, status,
                meeting_link AS meetingLink, NULL AS adminNote,
                created_at AS createdAt, updated_at AS updatedAt
         FROM appointments
         WHERE ${whereSql}
         ORDER BY id DESC`
      )
      .all(...params);
  }
  return sendSuccess(res, rows);
});

// --- IN-07: Custom Ring Builder ---
const customRingSchema = z.object({
  contactName: z.string().trim().min(2).max(100).optional(),
  contactPhone: z.string().trim().regex(/^[6-9][0-9]{9}$/).optional(),
  contactEmail: z.string().trim().email().optional(),
  settingStyle: z.string().trim().min(2).max(80),
  metalType: z.enum(['yellow_gold', 'white_gold', 'rose_gold', 'platinum']),
  metalPurity: z.enum(['14K', '18K', '22K', '950']),
  diamondShape: z.string().trim().min(2).max(40),
  diamondCarat: z.number().min(0.2).max(10),
  ringSize: z.string().trim().min(1).max(20),
  engravingText: z.string().trim().max(30).optional().nullable(),
  handSizeMm: z.number().min(40).max(120).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

router.post('/custom-rings', validate({ body: customRingSchema }), async (req, res) => {
  const db = getDb();
  const b = req.body;
  const ref = `CRB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const customerId = optionalCustomerId(req);

  const ins = await db.prepare(
      `INSERT INTO custom_ring_builds (
         reference_code, customer_id, contact_name, contact_phone, contact_email,
         setting_style, metal_type, metal_purity, diamond_shape, diamond_carat,
         ring_size, engraving_text, hand_size_mm, notes, status, estimated_price_paise
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted', NULL)`
    )
    .run(
      ref, customerId, b.contactName || null, b.contactPhone || null, b.contactEmail || null,
      b.settingStyle, b.metalType, b.metalPurity, b.diamondShape, b.diamondCarat,
      b.ringSize, b.engravingText || null, b.handSizeMm ?? null, b.notes || null
    );

  return sendSuccess(
    res,
    {
      id: ins.lastInsertRowid,
      referenceCode: ref,
      status: 'submitted',
      estimatedPricePaise: null,
      pricingNotice:
        'Final INR quotation will be provided after diamond selection and client-approved metal/making-charge rules.',
    },
    undefined,
    201
  );
});

router.get('/account/custom-rings', requireCustomerAuth, async (req, res) => {
  const db = getDb();
  const rows = await db.prepare(
      `SELECT id, reference_code AS referenceCode, setting_style AS settingStyle,
              metal_type AS metalType, metal_purity AS metalPurity,
              diamond_shape AS diamondShape, diamond_carat AS diamondCarat,
              ring_size AS ringSize, engraving_text AS engravingText,
              status, estimated_price_paise AS estimatedPricePaise, created_at AS createdAt
       FROM custom_ring_builds
       WHERE customer_id = ?
       ORDER BY id DESC`
    )
    .all(req.customer.sub);
  return sendSuccess(res, rows);
});

// --- IN-08: Digital Certificate Vault & Buyback Estimator ---
router.get('/account/certificates', requireCustomerAuth, async (req, res) => {
  const db = getDb();
  const rows = await db.prepare(
      `SELECT dc.id, dc.qr_token AS qrToken, dc.cert_lab AS certLab, dc.cert_number AS certNumber,
              dc.cert_pdf_url AS certPdfUrl, dc.bis_hallmark_code AS bisHallmarkCode,
              dc.invoice_number AS invoiceNumber, dc.invoice_pdf_url AS invoicePdfUrl,
              dc.verification_status AS verificationStatus, dc.verified_at AS verifiedAt,
              p.name AS productName, o.order_number AS orderNumber
       FROM digital_certificates dc
       LEFT JOIN products p ON p.id = dc.product_id
       LEFT JOIN orders o ON o.id = dc.order_id
       WHERE dc.customer_id = ?
       ORDER BY dc.id DESC`
    )
    .all(req.customer.sub);
  return sendSuccess(res, rows);
});

router.get('/certificates/verify/:qrToken', async (req, res, next) => {
  const db = getDb();
  const row = await db.prepare(
      `SELECT dc.qr_token AS qrToken, dc.cert_lab AS certLab, dc.cert_number AS certNumber,
              dc.bis_hallmark_code AS bisHallmarkCode, dc.verification_status AS verificationStatus,
              dc.verified_at AS verifiedAt, p.name AS productName
       FROM digital_certificates dc
       LEFT JOIN products p ON p.id = dc.product_id
       WHERE dc.qr_token = ?`
    )
    .get(req.params.qrToken);

  if (!row) {
    return next(new AppError(404, 'CERTIFICATE_NOT_FOUND', 'No certificate record found for this QR reference.'));
  }
  return sendSuccess(res, row);
});

router.get('/buyback/estimate', async (req, res) => {
  const db = getDb();
  const row = await db.prepare("SELECT value_json, approval_status FROM store_settings WHERE key = 'buyback_percentage'")
    .get();
  const originalInr = Number(req.query.amountInr || 0);

  if (!row || row.approval_status !== 'Approved' || row.value_json === null) {
    return sendSuccess(res, {
      available: false,
      status: 'Pending Client Approval',
      buybackPercentage: null,
      estimatedValuePaise: null,
      message: 'Buyback percentage policy is Pending Client Approval. No estimate is generated.',
    });
  }

  const pct = Number(JSON.parse(row.value_json));
  if (!Number.isFinite(pct) || pct <= 0 || originalInr <= 0) {
    return sendSuccess(res, {
      available: false,
      status: 'invalid_input',
      buybackPercentage: pct,
      estimatedValuePaise: null,
    });
  }

  return sendSuccess(res, {
    available: true,
    status: 'estimated',
    buybackPercentage: pct,
    estimatedValuePaise: Math.round(originalInr * 100 * (pct / 100)),
  });
});

// --- IN-09: Product Comparison (up to 4 items) ---
const compareSchema = z.object({
  slugs: z.array(z.string().trim().min(1)).min(1).max(4),
});

router.post('/compare', validate({ body: compareSchema }), async (req, res) => {
  const db = getDb();
  const visSql = env.isProduction ? "p.status = 'active' AND p.is_demo = 0" : "p.status IN ('active', 'draft')";
  const ph = req.body.slugs.map(() => '?').join(', ');

  const rows = await db.prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.slug IN (${ph}) AND ${visSql}`
    )
    .all(...req.body.slugs);

  const items = [];
  for (const p of rows) {
    const v = await db.prepare('SELECT * FROM product_variants WHERE product_id = ? AND is_active = 1 ORDER BY is_default DESC, id ASC LIMIT 1')
      .get(p.id);
    const priceBreakup = v ? await calculatePriceBreakup(db, p, v) : null;
    items.push({
      id: p.id,
      name: p.name,
      slug: p.slug,
      category: p.category_name,
      occasion: p.occasion,
      isDemo: p.is_demo === 1,
      isReadyToShip: p.is_ready_to_ship === 1,
      certifications: {
        hasIgiCert: p.has_igi_cert === 1,
        hasSglCert: p.has_sgl_cert === 1,
        bisHallmarkCode: p.bis_hallmark_code || null,
      },
      variant: v
        ? {
            metalType: v.metal_type,
            metalPurity: v.metal_purity,
            diamondShape: v.diamond_shape,
            diamondCarat: v.diamond_carat,
            metalWeightGrams: v.metal_weight_grams,
          }
        : null,
      priceBreakup,
    });
  }

  return sendSuccess(res, items, { total: items.length });
});

// --- Newsletter Signup ---
const newsletterSchema = z.object({
  email: z.string().trim().email(),
  source: z.string().trim().max(40).default('footer'),
});

router.post('/newsletter', validate({ body: newsletterSchema }), async (req, res) => {
  const db = getDb();
  await db.prepare(
    'INSERT INTO newsletter_subscriptions (email, source) VALUES (?, ?) ON CONFLICT(email) DO NOTHING'
  ).run(req.body.email.toLowerCase(), req.body.source);
  return sendSuccess(res, { subscribed: true }, undefined, 201);
});

// --- IN-10: Catalog-Grounded Style Quiz & Concierge Recommender (NO fake AI claims) ---
const quizSchema = z.object({
  occasion: z.string().trim().max(80).optional(),
  preferredPurity: z.enum(['14K', '18K', '22K']).optional(),
  preferredShape: z.string().trim().max(40).optional(),
  preferredCategorySlug: z.string().trim().max(80).optional(),
  maxBudgetInr: z.number().positive().optional(),
});

router.post('/concierge/recommend', validate({ body: quizSchema }), async (req, res) => {
  const db = getDb();
  const b = req.body;
  const visSql = env.isProduction ? "p.status = 'active' AND p.is_demo = 0" : "p.status IN ('active', 'draft')";
  const conditions = [visSql];
  const params = [];

  if (b.preferredCategorySlug) {
    conditions.push('c.slug = ?');
    params.push(b.preferredCategorySlug);
  }
  if (b.occasion) {
    conditions.push('LOWER(p.occasion) = LOWER(?)');
    params.push(b.occasion);
  }
  if (b.preferredPurity) {
    conditions.push(
      'EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.is_active = 1 AND v.metal_purity = ?)'
    );
    params.push(b.preferredPurity);
  }
  if (b.preferredShape) {
    conditions.push(
      'EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.is_active = 1 AND LOWER(v.diamond_shape) = LOWER(?))'
    );
    params.push(b.preferredShape);
  }

  const rows = (await db.prepare(
      `SELECT p.id, p.name, p.slug, p.occasion, p.is_demo AS isDemo,
              c.name AS categoryName, c.slug AS categorySlug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY p.is_featured DESC, p.id DESC
       LIMIT 6`
    )
    .all(...params))
    .map((r) => ({ ...r, isDemo: r.isDemo === 1 }));

  await db.prepare(
    `INSERT INTO style_quiz_submissions (
       customer_id, occasion, preferred_purity, preferred_shape,
       preferred_category_slug, max_budget_inr, recommended_product_ids_json
     ) VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    optionalCustomerId(req),
    b.occasion || null,
    b.preferredPurity || null,
    b.preferredShape || null,
    b.preferredCategorySlug || null,
    b.maxBudgetInr ?? null,
    JSON.stringify(rows.map((r) => r.id))
  );

  return sendSuccess(res, {
    engineMode: 'rule_based_catalog_match',
    notice:
      'Recommendations are matched directly from Calliro catalog records. External conversational LLM is not configured.',
    recommendations: rows,
  });
});

// --- Integration Readiness Status ---
router.get('/integrations/status', async (_req, res) => {
  return sendSuccess(res, {
    razorpay: { mode: env.razorpay.mode, configured: env.razorpay.isConfigured },
    shipping: { provider: env.shipping.provider, configured: env.shipping.isConfigured },
    otp: { provider: env.otp.provider, configured: env.otp.isConfigured },
    storage: getStorageStatus(),
    whatsapp: getWhatsAppStatus(),
    webar: { configured: false, status: 'readiness_only', reason: 'Requires approved 3D GLB/USDZ jewelry assets and WebAR SDK.' },
    aiConcierge: { configured: false, mode: 'rule_based_catalog_match' },
    checkoutLiveEnabled: env.checkoutLiveEnabled,
  });
});

export default router;
