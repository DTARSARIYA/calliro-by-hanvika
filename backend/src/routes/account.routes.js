import { Router } from 'express';
import { z } from 'zod';
import { getDb, runInTransaction } from '../config/db.js';
import { requireCustomerAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError, sendSuccess } from '../middleware/errorHandler.js';
import { isValidIndianPincode } from '../services/shippingService.js';
import { calculatePriceBreakup } from '../services/pricingService.js';

function getSellerStateCode(db) {
  const row = db
    .prepare("SELECT value_json, approval_status FROM store_settings WHERE key = 'seller_state_code'")
    .get();
  if (!row || !row.value_json || row.approval_status !== 'Approved') return null;
  try {
    return JSON.parse(row.value_json);
  } catch {
    return null;
  }
}

const router = Router();
router.use('/account', requireCustomerAuth);

const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
});

const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Home'),
  recipientName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^[6-9][0-9]{9}$/, 'Enter a valid 10-digit Indian mobile number.'),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  stateCode: z.string().trim().max(10).optional().nullable(),
  pincode: z.string().trim().refine((p) => isValidIndianPincode(p), 'Enter a valid 6-digit Indian pincode.'),
  isDefault: z.boolean().optional().default(false),
});

const wishlistAddSchema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive().optional().nullable(),
});

// --- Profile ---
router.get('/account/profile', (req, res, next) => {
  const db = getDb();
  const c = db
    .prepare(
      `SELECT id, full_name AS fullName, email, phone,
              is_email_verified AS isEmailVerified,
              is_phone_verified AS isPhoneVerified,
              created_at AS createdAt
       FROM customers WHERE id = ?`
    )
    .get(req.customer.sub);
  if (!c) return next(new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.'));
  return sendSuccess(res, {
    ...c,
    isEmailVerified: c.isEmailVerified === 1,
    isPhoneVerified: c.isPhoneVerified === 1,
  });
});

router.put('/account/profile', validate({ body: profileSchema }), (req, res) => {
  const db = getDb();
  db.prepare(
    "UPDATE customers SET full_name = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
  ).run(req.body.fullName, req.customer.sub);

  const updated = db
    .prepare('SELECT id, full_name AS fullName, email, phone FROM customers WHERE id = ?')
    .get(req.customer.sub);
  return sendSuccess(res, updated);
});

// --- Addresses ---
router.get('/account/addresses', (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, label, recipient_name AS recipientName, phone, line1, line2,
              city, state, state_code AS stateCode, pincode, is_default AS isDefault
       FROM addresses
       WHERE customer_id = ?
       ORDER BY is_default DESC, id DESC`
    )
    .all(req.customer.sub)
    .map((r) => ({ ...r, isDefault: r.isDefault === 1 }));
  return sendSuccess(res, rows);
});

router.post('/account/addresses', validate({ body: addressSchema }), (req, res) => {
  const db = getDb();
  const b = req.body;
  const createdId = runInTransaction(db, () => {
    const existingCount = db
      .prepare('SELECT COUNT(*) AS c FROM addresses WHERE customer_id = ?')
      .get(req.customer.sub).c;
    const makeDefault = b.isDefault || existingCount === 0 ? 1 : 0;
    if (makeDefault === 1) {
      db.prepare('UPDATE addresses SET is_default = 0 WHERE customer_id = ?').run(req.customer.sub);
    }
    return db
      .prepare(
        `INSERT INTO addresses (customer_id, label, recipient_name, phone, line1, line2, city, state, state_code, pincode, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        req.customer.sub,
        b.label,
        b.recipientName,
        b.phone,
        b.line1,
        b.line2 || null,
        b.city,
        b.state,
        b.stateCode || null,
        b.pincode,
        makeDefault
      ).lastInsertRowid;
  });

  const addr = db
    .prepare(
      `SELECT id, label, recipient_name AS recipientName, phone, line1, line2,
              city, state, state_code AS stateCode, pincode, is_default AS isDefault
       FROM addresses WHERE id = ?`
    )
    .get(createdId);
  return sendSuccess(res, { ...addr, isDefault: addr.isDefault === 1 }, undefined, 201);
});

router.put('/account/addresses/:id', validate({ body: addressSchema }), (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const existing = db
    .prepare('SELECT id FROM addresses WHERE id = ? AND customer_id = ?')
    .get(id, req.customer.sub);
  if (!existing) {
    return next(new AppError(404, 'ADDRESS_NOT_FOUND', 'Address not found.'));
  }

  const b = req.body;
  runInTransaction(db, () => {
    if (b.isDefault) {
      db.prepare('UPDATE addresses SET is_default = 0 WHERE customer_id = ?').run(req.customer.sub);
    }
    db.prepare(
      `UPDATE addresses
       SET label = ?, recipient_name = ?, phone = ?, line1 = ?, line2 = ?,
           city = ?, state = ?, state_code = ?, pincode = ?,
           is_default = CASE WHEN ? = 1 THEN 1 ELSE is_default END,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ? AND customer_id = ?`
    ).run(
      b.label,
      b.recipientName,
      b.phone,
      b.line1,
      b.line2 || null,
      b.city,
      b.state,
      b.stateCode || null,
      b.pincode,
      b.isDefault ? 1 : 0,
      id,
      req.customer.sub
    );
  });

  const addr = db
    .prepare(
      `SELECT id, label, recipient_name AS recipientName, phone, line1, line2,
              city, state, state_code AS stateCode, pincode, is_default AS isDefault
       FROM addresses WHERE id = ?`
    )
    .get(id);
  return sendSuccess(res, { ...addr, isDefault: addr.isDefault === 1 });
});

router.delete('/account/addresses/:id', (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const resDel = db
    .prepare('DELETE FROM addresses WHERE id = ? AND customer_id = ?')
    .run(id, req.customer.sub);
  if (resDel.changes === 0) {
    return next(new AppError(404, 'ADDRESS_NOT_FOUND', 'Address not found.'));
  }
  return sendSuccess(res, { deleted: true });
});

// --- Persistent Wishlist ---
router.get('/account/wishlist', (req, res) => {
  const db = getDb();
  const sellerStateCode = getSellerStateCode(db);
  const rows = db
    .prepare(
      `SELECT w.id, w.product_id AS productId, w.variant_id AS variantId,
              w.created_at AS createdAt,
              p.*,
              c.name AS categoryName, c.slug AS categorySlug
       FROM wishlists w
       JOIN products p ON p.id = w.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE w.customer_id = ?
       ORDER BY w.id DESC`
    )
    .all(req.customer.sub);

  const getPrimaryImage = db.prepare(
    "SELECT url FROM product_images WHERE product_id = ? AND asset_type = 'image' ORDER BY display_order ASC, id ASC LIMIT 1"
  );
  const getVariantById = db.prepare(
    'SELECT * FROM product_variants WHERE id = ? AND product_id = ? AND is_active = 1'
  );
  const getDefaultVariant = db.prepare(
    'SELECT * FROM product_variants WHERE product_id = ? AND is_active = 1 ORDER BY is_default DESC, id ASC LIMIT 1'
  );

  const result = rows.map((r) => {
    const img = getPrimaryImage.get(r.productId);
    const variant =
      (r.variantId ? getVariantById.get(r.variantId, r.productId) : null) ||
      getDefaultVariant.get(r.productId) ||
      null;
    const priceBreakup = variant
      ? calculatePriceBreakup(db, r, variant, { sellerStateCode })
      : null;

    return {
      id: r.id,
      productId: r.productId,
      variantId: r.variantId || null,
      name: r.name,
      slug: r.slug,
      occasion: r.occasion || null,
      isDemo: r.is_demo === 1,
      isReadyToShip: r.is_ready_to_ship === 1 || variant?.is_ready_to_ship === 1,
      categoryName: r.categoryName,
      categorySlug: r.categorySlug,
      imageUrl: img?.url || null,
      defaultVariantId: variant?.id || null,
      sku: variant?.sku || '',
      metalType: variant?.metal_type || '',
      metalPurity: variant?.metal_purity || null,
      diamondCarat: variant?.diamond_carat ?? null,
      diamondShape: variant?.diamond_shape || null,
      stockQty: variant?.stock_qty ?? 0,
      displayPricePaise: priceBreakup?.finalTotalPaise ?? null,
      createdAt: r.createdAt,
    };
  });

  return sendSuccess(res, result);
});

router.get('/account/wishlist/:productId', (req, res, next) => {
  const productId = Number(req.params.productId);
  if (!Number.isInteger(productId) || productId <= 0) {
    return next(new AppError(400, 'INVALID_PRODUCT_ID', 'Invalid product ID.'));
  }
  const db = getDb();
  const row = db
    .prepare('SELECT id FROM wishlists WHERE customer_id = ? AND product_id = ?')
    .get(req.customer.sub, productId);
  return sendSuccess(res, { inWishlist: Boolean(row) });
});

router.post('/account/wishlist', validate({ body: wishlistAddSchema }), (req, res, next) => {
  const db = getDb();
  const product = db
    .prepare('SELECT id FROM products WHERE id = ?')
    .get(req.body.productId);
  if (!product) {
    return next(new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.'));
  }

  db.prepare(
    `INSERT INTO wishlists (customer_id, product_id, variant_id)
     VALUES (?, ?, ?)
     ON CONFLICT(customer_id, product_id) DO UPDATE SET variant_id = excluded.variant_id`
  ).run(req.customer.sub, req.body.productId, req.body.variantId || null);

  return sendSuccess(res, { saved: true, productId: req.body.productId }, undefined, 201);
});

router.delete('/account/wishlist/:productId', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM wishlists WHERE customer_id = ? AND product_id = ?').run(
    req.customer.sub,
    Number(req.params.productId)
  );
  return sendSuccess(res, { removed: true });
});

// --- Customer Order History & Details (strict ownership) ---
router.get('/account/orders', (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT o.id, o.order_number AS orderNumber, o.status,
              o.total_paise AS totalPaise, o.currency, o.created_at AS createdAt,
              s.courier_partner AS courierPartner, s.awb_tracking_id AS awbTrackingId
       FROM orders o
       LEFT JOIN shipments s ON s.order_id = o.id
       WHERE o.customer_id = ?
       ORDER BY o.id DESC`
    )
    .all(req.customer.sub);
  return sendSuccess(res, rows);
});

router.get('/account/orders/:orderNumber', (req, res, next) => {
  const db = getDb();
  const order = db
    .prepare('SELECT * FROM orders WHERE order_number = ? AND customer_id = ?')
    .get(req.params.orderNumber, req.customer.sub);

  if (!order) {
    return next(new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.'));
  }

  const items = db
    .prepare(
      `SELECT id, sku, title, metal_purity AS metalPurity, ring_size AS ringSize,
              quantity, unit_breakup_json AS unitBreakupJson, line_total_paise AS lineTotalPaise
       FROM order_items WHERE order_id = ?`
    )
    .all(order.id)
    .map((i) => ({ ...i, unitBreakup: JSON.parse(i.unitBreakupJson) }));

  const history = db
    .prepare(
      `SELECT status, note, created_at AS createdAt
       FROM order_status_history
       WHERE order_id = ?
       ORDER BY id ASC`
    )
    .all(order.id);

  const payment = db
    .prepare(
      `SELECT provider, razorpay_order_id AS razorpayOrderId, razorpay_payment_id AS razorpayPaymentId,
              method, amount_paise AS amountPaise, currency, status
       FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1`
    )
    .get(order.id);

  const shipment = db
    .prepare(
      `SELECT courier_partner AS courierPartner, awb_tracking_id AS awbTrackingId,
              tracking_url AS trackingUrl, estimated_delivery_date AS estimatedDeliveryDate,
              shipped_at AS shippedAt, delivered_at AS deliveredAt, status
       FROM shipments WHERE order_id = ? ORDER BY id DESC LIMIT 1`
    )
    .get(order.id);

  return sendSuccess(res, {
    orderNumber: order.order_number,
    status: order.status,
    currency: order.currency,
    gstin: order.gstin,
    companyName: order.company_name,
    invoiceNumber: order.invoice_number,
    shippingAddress: JSON.parse(order.shipping_address_json),
    billingAddress: order.billing_address_json ? JSON.parse(order.billing_address_json) : null,
    totals: {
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
    },
    couponCode: order.coupon_code,
    items,
    statusHistory: history,
    payment: payment || null,
    shipment: shipment || null,
    createdAt: order.created_at,
  });
});

export default router;
