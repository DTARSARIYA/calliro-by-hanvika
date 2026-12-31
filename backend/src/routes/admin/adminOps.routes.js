import { Router } from 'express';
import { z } from 'zod';
import { getDb, runInTransaction } from '../../config/db.js';
import { requireAdminAuth, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { AppError, sendSuccess } from '../../middleware/errorHandler.js';
import { logAdminAction } from '../../services/auditService.js';
import { getStorageStatus } from '../../services/storageService.js';

const router = Router();
router.use('/admin', requireAdminAuth);

const ALL_ROLES = ['super_admin', 'catalog_manager', 'order_manager', 'support'];

// --- Dashboard Overview (Real DB records only) ---
router.get('/admin/dashboard', requireRole(...ALL_ROLES), async (_req, res) => {
  const db = getDb();
  const totalOrders = (await db.prepare('SELECT COUNT(*) AS c FROM orders').get()).c;
  const pendingOrders = (await db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status IN ('pending_payment', 'confirmed', 'crafting')").get()).c;
  const verifiedRevenuePaise = (await db.prepare("SELECT COALESCE(SUM(amount_paise), 0) AS total FROM payments WHERE status = 'captured'").get()).total;
  const totalCustomers = (await db.prepare('SELECT COUNT(*) AS c FROM customers').get()).c;
  const totalProducts = (await db.prepare('SELECT COUNT(*) AS c FROM products').get()).c;
  const demoProducts = (await db.prepare('SELECT COUNT(*) AS c FROM products WHERE is_demo = 1').get()).c;
  const pendingSettings = (await db.prepare("SELECT COUNT(*) AS c FROM store_settings WHERE approval_status = 'Pending Client Approval'").get()).c;

  const recentOrders = await db.prepare(
      `SELECT o.order_number AS orderNumber, o.status, o.total_paise AS totalPaise,
              o.created_at AS createdAt, c.email, c.phone
       FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id
       ORDER BY o.id DESC LIMIT 10`
    ).all();

  const lowStock = (await db.prepare(
      `SELECT v.sku, v.metal_purity AS metalPurity, v.stock_qty AS stockQty,
              p.name AS productName, p.is_demo AS isDemo
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       WHERE v.is_active = 1 AND v.stock_qty <= 3
       ORDER BY v.stock_qty ASC, v.id DESC LIMIT 10`
    ).all())
    .map((r) => ({ ...r, isDemo: r.isDemo === 1 }));

  return sendSuccess(res, {
    kpis: {
      totalOrders,
      pendingOrders,
      verifiedRevenuePaise,
      totalCustomers,
      totalProducts,
      demoProducts,
      pendingSettings,
    },
    recentOrders,
    lowStock,
  });
});

// --- Pricing, Metal Rates, Making Charges, GST & Store Settings (super_admin ONLY) ---
const metalRateSchema = z.object({
  metalType: z.enum(['yellow_gold', 'white_gold', 'rose_gold', 'platinum']),
  purity: z.enum(['14K', '18K', '22K', '950']),
  ratePerGramPaise: z.number().int().positive(),
  approvalStatus: z.enum(['Pending Client Approval', 'Approved']).default('Pending Client Approval'),
});

const makingRuleSchema = z.object({
  name: z.string().trim().min(2).max(100),
  ruleType: z.enum(['percentage', 'per_gram', 'fixed']),
  value: z.number().positive(),
  minChargePaise: z.number().int().nonnegative().optional().nullable(),
  approvalStatus: z.enum(['Pending Client Approval', 'Approved']).default('Pending Client Approval'),
});

const gstSchema = z.object({
  name: z.string().trim().min(2).max(100),
  hsnCode: z.string().trim().min(2).max(20),
  rateBps: z.number().int().min(0).max(5000),
  makingRateBps: z.number().int().min(0).max(5000).optional().nullable(),
  approvalStatus: z.enum(['Pending Client Approval', 'Approved']).default('Pending Client Approval'),
});

router.get('/admin/pricing', requireRole('super_admin'), async (_req, res) => {
  const db = getDb();
  return sendSuccess(res, {
    metalRates: await db.prepare('SELECT * FROM metal_rates ORDER BY metal_type, purity').all(),
    makingChargeRules: await db.prepare('SELECT * FROM making_charge_rules ORDER BY id DESC').all(),
    gstConfigs: await db.prepare('SELECT * FROM gst_configs ORDER BY id DESC').all(),
    settings: await db.prepare('SELECT * FROM store_settings ORDER BY key').all(),
  });
});

router.put('/admin/pricing/metal-rates', requireRole('super_admin'), validate({ body: metalRateSchema }), async (req, res) => {
  const db = getDb();
  const b = req.body;
  await db.prepare(
    `INSERT INTO metal_rates (metal_type, purity, rate_per_gram_paise, is_configured, approval_status, effective_from, updated_by)
     VALUES (?, ?, ?, 1, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), ?)
     ON CONFLICT(metal_type, purity) DO UPDATE SET
       rate_per_gram_paise = excluded.rate_per_gram_paise,
       is_configured = 1,
       approval_status = excluded.approval_status,
       effective_from = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
       updated_by = excluded.updated_by,
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
  ).run(b.metalType, b.purity, b.ratePerGramPaise, b.approvalStatus, req.admin.sub);

  await logAdminAction(db, { adminUserId: req.admin.sub, action: 'metal_rate.upsert', entityType: 'metal_rate', meta: b });
  return sendSuccess(res, b);
});

router.post('/admin/pricing/making-charges', requireRole('super_admin'), validate({ body: makingRuleSchema }), async (req, res) => {
  const db = getDb();
  const b = req.body;
  const ins = await db.prepare(
      `INSERT INTO making_charge_rules (name, rule_type, value, min_charge_paise, is_configured, approval_status, is_active)
       VALUES (?, ?, ?, ?, 1, ?, 1)`
    ).run(b.name, b.ruleType, b.value, b.minChargePaise ?? null, b.approvalStatus);
  await logAdminAction(db, { adminUserId: req.admin.sub, action: 'making_rule.create', entityType: 'making_charge_rule', entityId: ins.lastInsertRowid, meta: b });
  return sendSuccess(res, { id: ins.lastInsertRowid, ...b }, undefined, 201);
});

router.post('/admin/pricing/gst-configs', requireRole('super_admin'), validate({ body: gstSchema }), async (req, res) => {
  const db = getDb();
  const b = req.body;
  const ins = await db.prepare(
      `INSERT INTO gst_configs (name, hsn_code, rate_bps, making_rate_bps, is_configured, approval_status, is_active)
       VALUES (?, ?, ?, ?, 1, ?, 1)`
    ).run(b.name, b.hsnCode, b.rateBps, b.makingRateBps ?? null, b.approvalStatus);
  await logAdminAction(db, { adminUserId: req.admin.sub, action: 'gst_config.create', entityType: 'gst_config', entityId: ins.lastInsertRowid, meta: b });
  return sendSuccess(res, { id: ins.lastInsertRowid, ...b }, undefined, 201);
});

// --- Orders & Shipments ---
router.get('/admin/orders', requireRole('super_admin', 'order_manager', 'support'), async (_req, res) => {
  const db = getDb();
  const rows = await db
    .prepare(
      `SELECT o.id, o.order_number AS orderNumber, o.status, o.total_paise AS totalPaise,
              o.currency, o.created_at AS createdAt, c.full_name AS customerName,
              c.email AS customerEmail, c.phone AS customerPhone,
              p.status AS paymentStatus, COALESCE(p.provider, 'razorpay') AS paymentProvider,
              s.awb_tracking_id AS awbTrackingId,
              s.courier_partner AS courierPartner,
              (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.id) AS itemCount,
              (SELECT img.url FROM order_items oi LEFT JOIN product_images img ON img.product_id = oi.product_id
               WHERE oi.order_id = o.id ORDER BY oi.id ASC, img.display_order ASC LIMIT 1) AS firstItemImage
       FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id
       LEFT JOIN payments p ON p.order_id = o.id
       LEFT JOIN shipments s ON s.order_id = o.id
       ORDER BY o.id DESC`
    )
    .all();
  return sendSuccess(res, rows, { total: rows.length });
});

router.get('/admin/orders/:id', requireRole('super_admin', 'order_manager', 'support'), async (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const order = await db.prepare(
      `SELECT o.*, c.full_name AS customer_name, c.email AS customer_email, c.phone AS customer_phone,
              (SELECT COUNT(*) FROM orders o2 WHERE o2.customer_id = o.customer_id) AS customer_order_count
       FROM orders o
       LEFT JOIN customers c ON c.id = o.customer_id
       WHERE o.id = ?`
    ).get(id);
  if (!order) return next(new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.'));

  const items = (await db.prepare(
      `SELECT oi.id, oi.product_id AS productId, oi.variant_id AS variantId,
              oi.sku, oi.title, oi.metal_purity AS metalPurity, oi.ring_size AS ringSize,
              oi.quantity, oi.unit_breakup_json AS unitBreakupJson, oi.line_total_paise AS lineTotalPaise,
              p.slug AS productSlug,
              (SELECT url FROM product_images img WHERE img.product_id = oi.product_id ORDER BY img.display_order ASC, img.id ASC LIMIT 1) AS imageUrl
       FROM order_items oi
       LEFT JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = ?
       ORDER BY oi.id ASC`
    ).all(id))
    .map((it) => ({
      ...it,
      unitBreakup: it.unitBreakupJson ? JSON.parse(it.unitBreakupJson) : null,
      unitBreakupJson: undefined,
    }));

  const payment = await db.prepare(
      `SELECT id, provider, razorpay_order_id AS referenceId, razorpay_payment_id AS paymentId,
              amount_paise AS amountPaise, currency, status, created_at AS createdAt
       FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1`
    ).get(id) || null;

  const shipment = await db.prepare(
      `SELECT id, courier_partner AS courierPartner, awb_tracking_id AS awbTrackingId,
              tracking_url AS trackingUrl, status, shipped_at AS shippedAt, updated_at AS updatedAt
       FROM shipments WHERE order_id = ? ORDER BY id DESC LIMIT 1`
    ).get(id) || null;

  const timeline = await db.prepare(
      `SELECT h.id, h.status, h.note, h.created_at AS createdAt, a.name AS adminName
       FROM order_status_history h
       LEFT JOIN admin_users a ON a.id = h.updated_by_admin_id
       WHERE h.order_id = ?
       ORDER BY h.id DESC`
    ).all(id);

  let shippingAddress = null;
  try {
    shippingAddress = order.shipping_address_json ? JSON.parse(order.shipping_address_json) : null;
  } catch {
    shippingAddress = null;
  }

  return sendSuccess(res, {
    id: order.id,
    orderNumber: order.order_number,
    status: order.status,
    currency: order.currency,
    gstin: order.gstin,
    companyName: order.company_name,
    couponCode: order.coupon_code,
    notes: order.notes,
    metalSubtotalPaise: order.metal_subtotal_paise,
    diamondSubtotalPaise: order.diamond_subtotal_paise,
    makingSubtotalPaise: order.making_subtotal_paise,
    discountPaise: order.discount_paise,
    shippingPaise: order.shipping_paise,
    taxableAmountPaise: order.taxable_amount_paise,
    cgstPaise: order.cgst_paise,
    sgstPaise: order.sgst_paise,
    igstPaise: order.igst_paise,
    totalPaise: order.total_paise,
    createdAt: order.created_at,
    updatedAt: order.updated_at,
    customer: {
      id: order.customer_id,
      name: order.customer_name || shippingAddress?.recipientName || 'Guest',
      email: order.customer_email || shippingAddress?.email || null,
      phone: order.customer_phone || shippingAddress?.phone || null,
      orderCount: order.customer_order_count || 1,
    },
    shippingAddress,
    items,
    payment,
    shipment,
    timeline,
  });
});

const paymentUpdateSchema = z.object({
  status: z.enum(['captured', 'pending', 'failed', 'refunded']),
  note: z.string().trim().max(300).optional(),
});

router.patch('/admin/orders/:id/payment', requireRole('super_admin', 'order_manager'), validate({ body: paymentUpdateSchema }), async (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const order = await db.prepare('SELECT id, order_number, status FROM orders WHERE id = ?').get(id);
  if (!order) return next(new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.'));

  const existing = await db.prepare('SELECT id FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1').get(id);
  const label = req.body.status === 'captured' ? 'Paid' : req.body.status;
  await runInTransaction(db, async () => {
    if (existing) {
      await db.prepare("UPDATE payments SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(
        req.body.status,
        existing.id
      );
    }
    await db.prepare(
      `INSERT INTO order_status_history (order_id, status, note, updated_by_admin_id)
       VALUES (?, ?, ?, ?)`
    ).run(id, order.status, req.body.note || `Payment marked as ${label}.`, req.admin.sub);
  });

  await logAdminAction(db, {
    adminUserId: req.admin.sub,
    action: 'order.payment_update',
    entityType: 'order',
    entityId: id,
    meta: { status: req.body.status },
  });
  return sendSuccess(res, { id, paymentStatus: req.body.status });
});

router.post('/admin/orders/:id/notes', requireRole('super_admin', 'order_manager', 'support'), async (req, res, next) => {
  const note = String(req.body?.note || '').trim();
  if (!note) return next(new AppError(400, 'NOTE_REQUIRED', 'Enter a note before posting.'));
  const db = getDb();
  const id = Number(req.params.id);
  const order = await db.prepare('SELECT id, status FROM orders WHERE id = ?').get(id);
  if (!order) return next(new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.'));
  const ins = await db.prepare(
      `INSERT INTO order_status_history (order_id, status, note, updated_by_admin_id)
       VALUES (?, ?, ?, ?)`
    ).run(id, order.status, `Note: ${note.slice(0, 500)}`, req.admin.sub);
  return sendSuccess(res, { id: ins.lastInsertRowid, note }, undefined, 201);
});

const statusUpdateSchema = z.object({
  status: z.enum(['confirmed', 'crafting', 'certified', 'shipped', 'delivered', 'cancelled']),
  note: z.string().trim().max(500).optional(),
  certificateReference: z.string().trim().max(120).optional(),
});

router.patch('/admin/orders/:id/status', requireRole('super_admin', 'order_manager'), validate({ body: statusUpdateSchema }), async (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const order = await db.prepare('SELECT id, order_number, status FROM orders WHERE id = ?').get(id);
  if (!order) return next(new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.'));

  // Certified stage MUST include verified certificate information
  if (req.body.status === 'certified' && !req.body.certificateReference) {
    return next(
      new AppError(
        400,
        'CERTIFICATE_REQUIRED',
        'Moving an order to Certified requires a verified certificate reference.'
      )
    );
  }

  const note =
    req.body.status === 'certified'
      ? `Certified (${req.body.certificateReference})${req.body.note ? ` — ${req.body.note}` : ''}`
      : req.body.note || `Updated to ${req.body.status}`;

  await runInTransaction(db, async () => {
    await db.prepare(
      "UPDATE orders SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
    ).run(req.body.status, id);
    await db.prepare(
      `INSERT INTO order_status_history (order_id, status, note, updated_by_admin_id)
       VALUES (?, ?, ?, ?)`
    ).run(id, req.body.status, note, req.admin.sub);
  });

  await logAdminAction(db, {
    adminUserId: req.admin.sub,
    action: 'order.status_update',
    entityType: 'order',
    entityId: id,
    meta: { from: order.status, to: req.body.status, certificateReference: req.body.certificateReference || null },
  });

  return sendSuccess(res, { id, orderNumber: order.order_number, status: req.body.status });
});

const shipmentSchema = z.object({
  courierPartner: z.string().trim().min(2).max(80),
  awbTrackingId: z.string().trim().min(2).max(120),
  trackingUrl: z.string().trim().max(400).optional().nullable(),
});

router.post('/admin/orders/:id/shipment', requireRole('super_admin', 'order_manager'), validate({ body: shipmentSchema }), async (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const order = await db.prepare('SELECT id FROM orders WHERE id = ?').get(id);
  if (!order) return next(new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.'));

  const b = req.body;
  const existing = await db.prepare('SELECT id FROM shipments WHERE order_id = ?').get(id);
  if (existing) {
    await db.prepare(
      `UPDATE shipments SET courier_partner = ?, awb_tracking_id = ?, tracking_url = ?, status = 'shipped',
       shipped_at = COALESCE(shipped_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ?`
    ).run(b.courierPartner, b.awbTrackingId, b.trackingUrl || null, existing.id);
  } else {
    await db.prepare(
      `INSERT INTO shipments (order_id, courier_partner, awb_tracking_id, tracking_url, status, shipped_at)
       VALUES (?, ?, ?, ?, 'shipped', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`
    ).run(id, b.courierPartner, b.awbTrackingId, b.trackingUrl || null);
  }

  await logAdminAction(db, { adminUserId: req.admin.sub, action: 'shipment.update', entityType: 'order', entityId: id, meta: b });
  return sendSuccess(res, { orderId: id, ...b });
});

// --- Customers ---
router.get('/admin/customers', requireRole('super_admin', 'order_manager', 'support'), async (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim();
  const params = [];
  let where = '1 = 1';
  if (q) {
    where = '(c.full_name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?)';
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  const rows = (await db.prepare(
      `SELECT c.id, c.full_name AS fullName, c.email, c.phone, c.is_active AS isActive,
              c.created_at AS createdAt, COUNT(o.id) AS orderCount
       FROM customers c
       LEFT JOIN orders o ON o.customer_id = c.id
       WHERE ${where}
       GROUP BY c.id
       ORDER BY c.id DESC`
    ).all(...params))
    .map((r) => ({ ...r, isActive: r.isActive === 1 }));
  return sendSuccess(res, rows, { total: rows.length });
});

// --- Coupons (super_admin ONLY) ---
const couponSchema = z.object({
  code: z.string().trim().min(2).max(40).transform((s) => s.toUpperCase()),
  description: z.string().trim().max(240).optional().nullable(),
  discountType: z.enum(['percent', 'fixed']),
  discountValue: z.number().positive(),
  maxDiscountPaise: z.number().int().nonnegative().optional().nullable(),
  minOrderPaise: z.number().int().nonnegative().default(0),
  usageLimit: z.number().int().positive().optional().nullable(),
  validUntil: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

router.get('/admin/coupons', requireRole('super_admin'), async (_req, res) => {
  const db = getDb();
  const rows = (await db.prepare(
      `SELECT id, code, description, discount_type AS discountType, discount_value AS discountValue,
              max_discount_paise AS maxDiscountPaise, min_order_paise AS minOrderPaise,
              usage_limit AS usageLimit, used_count AS usedCount, valid_until AS validUntil,
              is_active AS isActive
       FROM coupons ORDER BY id DESC`
    ).all())
    .map((r) => ({ ...r, isActive: r.isActive === 1 }));
  return sendSuccess(res, rows);
});

router.post('/admin/coupons', requireRole('super_admin'), validate({ body: couponSchema }), async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body;
    const ins = await db.prepare(
        `INSERT INTO coupons (code, description, discount_type, discount_value, max_discount_paise, min_order_paise, usage_limit, valid_until, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        b.code, b.description || null, b.discountType, b.discountValue, b.maxDiscountPaise ?? null,
        b.minOrderPaise, b.usageLimit ?? null, b.validUntil || null, b.isActive ? 1 : 0
      );
    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'coupon.create', entityType: 'coupon', entityId: ins.lastInsertRowid, meta: { code: b.code } });
    return sendSuccess(res, { id: ins.lastInsertRowid, ...b }, undefined, 201);
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return next(new AppError(409, 'DUPLICATE_COUPON', 'Coupon code already exists.'));
    }
    next(err);
  }
});

// --- Homepage CMS ---
const cmsSchema = z.object({
  sectionType: z.string().trim().min(2).max(40),
  title: z.string().trim().max(160).optional().nullable(),
  subtitle: z.string().trim().max(320).optional().nullable(),
  mediaUrl: z.string().trim().max(500).optional().nullable(),
  ctaLabel: z.string().trim().max(60).optional().nullable(),
  ctaHref: z.string().trim().max(240).optional().nullable(),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

router.get('/admin/cms/sections', requireRole('super_admin', 'catalog_manager'), async (_req, res) => {
  const db = getDb();
  const rows = (await db
    .prepare(
      `SELECT id, page_key AS pageKey, section_type AS sectionType, title, subtitle,
              media_url AS mediaUrl, cta_label AS ctaLabel, cta_href AS ctaHref,
              display_order AS displayOrder, is_active AS isActive
       FROM cms_sections ORDER BY display_order ASC, id ASC`
    )
    .all())
    .map((r) => ({ ...r, isActive: r.isActive === 1 }));
  return sendSuccess(res, rows);
});

router.post('/admin/cms/sections', requireRole('super_admin', 'catalog_manager'), validate({ body: cmsSchema }), async (req, res) => {
  const db = getDb();
  const b = req.body;
  const ins = await db
    .prepare(
      `INSERT INTO cms_sections (page_key, section_type, title, subtitle, media_url, cta_label, cta_href, display_order, is_active)
       VALUES ('home', ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(b.sectionType, b.title || null, b.subtitle || null, b.mediaUrl || null, b.ctaLabel || null, b.ctaHref || null, b.displayOrder, b.isActive ? 1 : 0);
  await logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms.create', entityType: 'cms_section', entityId: ins.lastInsertRowid });
  return sendSuccess(res, { id: ins.lastInsertRowid, ...b }, undefined, 201);
});

// --- Storage Readiness Status ---
router.get('/admin/storage/status', requireRole('super_admin', 'catalog_manager'), async (_req, res) => {
  return sendSuccess(res, getStorageStatus());
});

// --- Structured Sales & GST Report Summary (for Printable PDF view) ---
router.get('/admin/reports/sales/summary', requireRole('super_admin', 'order_manager'), async (req, res) => {
  const db = getDb();
  const from = req.query.from ? String(req.query.from) : null;
  const to = req.query.to ? String(req.query.to) : null;

  const conditions = ['1 = 1'];
  const params = [];
  if (from) {
    conditions.push('o.created_at >= ?');
    params.push(from);
  }
  if (to) {
    conditions.push('o.created_at <= ?');
    params.push(to);
  }

  const rows = await db
    .prepare(
      `SELECT o.order_number AS orderNumber, o.status, o.currency,
              o.taxable_amount_paise AS taxableAmountPaise,
              o.cgst_paise AS cgstPaise, o.sgst_paise AS sgstPaise, o.igst_paise AS igstPaise,
              o.total_paise AS totalPaise, o.gstin, o.created_at AS createdAt,
              COALESCE(p.status, 'none') AS paymentStatus,
              COALESCE(p.provider, 'razorpay') AS paymentProvider,
              c.full_name AS customerName
       FROM orders o
       LEFT JOIN payments p ON p.order_id = o.id
       LEFT JOIN customers c ON c.id = o.customer_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY o.id DESC`
    )
    .all(...params);

  const buckets = {
    paid: { count: 0, totalPaise: 0, taxablePaise: 0, gstPaise: 0 },
    pending: { count: 0, totalPaise: 0 },
    failed: { count: 0, totalPaise: 0 },
    cancelled: { count: 0, totalPaise: 0 },
  };

  for (const r of rows) {
    if (r.status === 'cancelled') {
      buckets.cancelled.count += 1;
      buckets.cancelled.totalPaise += r.totalPaise;
    } else if (r.paymentStatus === 'captured') {
      buckets.paid.count += 1;
      buckets.paid.totalPaise += r.totalPaise;
      buckets.paid.taxablePaise += r.taxableAmountPaise;
      buckets.paid.gstPaise += r.cgstPaise + r.sgstPaise + r.igstPaise;
    } else if (r.paymentStatus === 'failed') {
      buckets.failed.count += 1;
      buckets.failed.totalPaise += r.totalPaise;
    } else {
      buckets.pending.count += 1;
      buckets.pending.totalPaise += r.totalPaise;
    }
  }

  return sendSuccess(res, {
    generatedAt: new Date().toISOString(),
    dateRange: { from, to },
    currency: 'INR',
    buckets,
    orders: rows,
  });
});

// --- Reports (CSV export backed by verified DB records) ---
router.get('/admin/reports/sales.csv', requireRole('super_admin', 'order_manager'), async (_req, res) => {
  const db = getDb();
  const rows = await db.prepare(
      `SELECT o.order_number, o.status, o.currency,
              o.taxable_amount_paise, o.cgst_paise, o.sgst_paise, o.igst_paise, o.total_paise,
              COALESCE(p.status, 'none') AS payment_status,
              o.gstin, o.created_at
       FROM orders o
       LEFT JOIN payments p ON p.order_id = o.id
       ORDER BY o.id DESC`
    ).all();

  const header = 'order_number,status,payment_status,currency,taxable_inr,cgst_inr,sgst_inr,igst_inr,total_inr,gstin,created_at';
  const lines = rows.map((r) => [
    r.order_number,
    r.status,
    r.payment_status,
    r.currency,
    (r.taxable_amount_paise / 100).toFixed(2),
    (r.cgst_paise / 100).toFixed(2),
    (r.sgst_paise / 100).toFixed(2),
    (r.igst_paise / 100).toFixed(2),
    (r.total_paise / 100).toFixed(2),
    r.gstin || '',
    r.created_at,
  ].join(','));

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="calliro_india_sales_gst_report.csv"');
  return res.send([header, ...lines].join('\n'));
});

// --- Audit Logs (super_admin ONLY) ---
router.get('/admin/audit-logs', requireRole('super_admin'), async (_req, res) => {
  const db = getDb();
  const rows = await db.prepare(
      `SELECT l.id, l.action, l.entity_type AS entityType, l.entity_id AS entityId,
              l.meta_json AS metaJson, l.created_at AS createdAt,
              u.email AS adminEmail, u.name AS adminName
       FROM admin_audit_logs l
       LEFT JOIN admin_users u ON u.id = l.admin_user_id
       ORDER BY l.id DESC LIMIT 100`
    ).all();
  return sendSuccess(res, rows);
});

// --- Store Settings & Client Self-Service Setup (super_admin ONLY) ---
const DEFAULT_CLIENT_SETTINGS = [
  { key: 'seller_legal_name', description: 'Registered Indian legal entity name for invoices' },
  { key: 'seller_gstin', description: 'Company GSTIN for tax invoices' },
  { key: 'seller_state_code', description: 'Seller GST state code (e.g. 24 for Gujarat, 27 for Maharashtra)' },
  { key: 'final_domain_name', description: 'Production domain name (e.g. https://callirobyharvika.com)' },
  { key: 'experience_center_addresses', description: 'Experience Center / store addresses' },
  { key: 'contact_email', description: 'Customer support email shown on storefront & invoices' },
  { key: 'contact_phone', description: 'Customer support phone number (India)' },
  { key: 'whatsapp_number', description: 'WhatsApp Business number for concierge inquiries' },
  { key: 'brand_instagram', description: 'Official Instagram URL' },
  { key: 'courier_partner', description: 'Selected courier partner: Shiprocket / Delhivery / BlueDart' },
  { key: 'free_shipping_threshold_paise', description: 'Free shipping threshold in INR paise' },
  { key: 'return_window_days', description: 'Exact return window in days' },
  { key: 'buyback_percentage', description: 'Buyback percentage policy' },
  { key: 'lifetime_exchange_formula', description: 'Lifetime exchange calculation formula' },
  { key: 'gst_policy_and_hsn', description: 'Approved GST slabs and HSN codes summary' },
  { key: 'making_charge_policy', description: 'Approved making-charge rules summary' },
  { key: 'checkout_live_enabled', description: 'Live checkout gate (server env CHECKOUT_LIVE_ENABLED must be true)' },
];

const settingUpsertSchema = z.object({
  key: z.string().trim().min(2).max(80).regex(/^[a-z0-9_]+$/),
  value: z.string().max(4000).nullable(),
  approvalStatus: z.enum(['Pending Client Approval', 'Approved']).default('Pending Client Approval'),
  description: z.string().trim().max(300).optional(),
});

router.get('/admin/settings', requireRole('super_admin'), async (_req, res) => {
  const db = getDb();
  const rows = await db.prepare('SELECT key, value_json, approval_status, description, updated_at FROM store_settings ORDER BY key').all();
  const rowMap = new Map(rows.map((r) => [r.key, r]));

  const settings = DEFAULT_CLIENT_SETTINGS.map((def) => {
    const existing = rowMap.get(def.key);
    let value = '';
    if (existing?.value_json !== null && existing?.value_json !== undefined) {
      try {
        const parsed = JSON.parse(existing.value_json);
        value = typeof parsed === 'string' ? parsed : JSON.stringify(parsed);
      } catch {
        value = String(existing.value_json);
      }
    }
    return {
      key: def.key,
      value,
      approvalStatus: existing?.approval_status || 'Pending Client Approval',
      description: existing?.description || def.description,
      updatedAt: existing?.updated_at || null,
    };
  });

  // Also include any custom keys already in DB outside the default list
  for (const r of rows) {
    if (!DEFAULT_CLIENT_SETTINGS.some((d) => d.key === r.key)) {
      let value = '';
      if (r.value_json !== null && r.value_json !== undefined) {
        try {
          const parsed = JSON.parse(r.value_json);
          value = typeof parsed === 'string' ? parsed : JSON.stringify(parsed);
        } catch {
          value = String(r.value_json);
        }
      }
      settings.push({
        key: r.key,
        value,
        approvalStatus: r.approval_status,
        description: r.description || '',
        updatedAt: r.updated_at || null,
      });
    }
  }

  const checklist = {
    publishedProducts: (await db.prepare("SELECT COUNT(*) AS c FROM products WHERE status = 'active' AND is_demo = 0").get()).c,
    totalCategories: (await db.prepare('SELECT COUNT(*) AS c FROM categories').get()).c,
    collectionsCount: (await db.prepare('SELECT COUNT(*) AS c FROM collections').get()).c,
    metalRatesApproved: (await db.prepare("SELECT COUNT(*) AS c FROM metal_rates WHERE approval_status = 'Approved'").get()).c,
    metalRatesTotal: (await db.prepare('SELECT COUNT(*) AS c FROM metal_rates').get()).c,
    gstApproved: (await db.prepare("SELECT COUNT(*) AS c FROM gst_configs WHERE approval_status = 'Approved'").get()).c,
    gstTotal: (await db.prepare('SELECT COUNT(*) AS c FROM gst_configs').get()).c,
    makingApproved: (await db.prepare("SELECT COUNT(*) AS c FROM making_charge_rules WHERE approval_status = 'Approved'").get()).c,
    makingTotal: (await db.prepare('SELECT COUNT(*) AS c FROM making_charge_rules').get()).c,
    pendingSettings: settings.filter((s) => s.approvalStatus !== 'Approved' || !s.value.trim()).length,
    totalSettings: settings.length,
  };

  // Read-only integration status from environment (NEVER return secret values)
  const integrations = {
    checkoutLiveEnabled: process.env.CHECKOUT_LIVE_ENABLED === 'true',
    razorpay: {
      mode: process.env.RAZORPAY_MODE || 'sandbox',
      configured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    },
    shipping: {
      provider: process.env.SHIPPING_PROVIDER || 'unconfigured',
      configured: Boolean(
        process.env.SHIPPING_PROVIDER &&
          process.env.SHIPPING_PROVIDER !== 'unconfigured' &&
          process.env.SHIPPING_API_KEY
      ),
    },
    otp: {
      provider: process.env.OTP_PROVIDER || 'local_dev_console',
      configured: Boolean(process.env.SMS_API_KEY || (process.env.EMAIL_SMTP_HOST && process.env.EMAIL_SMTP_USER)),
    },
    storage: getStorageStatus(),
    whatsapp: {
      configured: Boolean(process.env.WHATSAPP_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
    },
  };

  return sendSuccess(res, { settings, checklist, integrations });
});

router.put('/admin/settings', requireRole('super_admin'), validate({ body: settingUpsertSchema }), async (req, res, next) => {
  const db = getDb();
  const { key, value, approvalStatus, description } = req.body;

  // Server safety guard: cannot enable live checkout from Admin UI unless env allows it
  if (key === 'checkout_live_enabled' && value?.trim().toLowerCase() === 'true' && process.env.CHECKOUT_LIVE_ENABLED !== 'true') {
    return next(
      new AppError(
        403,
        'CHECKOUT_GATE_LOCKED',
        'Live checkout cannot be enabled from Admin UI while server env CHECKOUT_LIVE_ENABLED is false.'
      )
    );
  }

  const normalized = value === null || value.trim() === '' ? null : JSON.stringify(value.trim());
  const defaultDesc = DEFAULT_CLIENT_SETTINGS.find((d) => d.key === key)?.description || '';

  await db.prepare(
    `INSERT INTO store_settings (key, value_json, approval_status, description, updated_at)
     VALUES (?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
     ON CONFLICT(key) DO UPDATE SET
       value_json = excluded.value_json,
       approval_status = excluded.approval_status,
       description = COALESCE(NULLIF(excluded.description, ''), store_settings.description),
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
  ).run(key, normalized, approvalStatus, description ?? defaultDesc);

  await logAdminAction(db, {
    adminUserId: req.admin.sub,
    action: 'store_setting.upsert',
    entityType: 'store_setting',
    meta: { key, approvalStatus, hasValue: Boolean(normalized) },
  });

  return sendSuccess(res, { key, value: value?.trim() || '', approvalStatus });
});

export default router;
