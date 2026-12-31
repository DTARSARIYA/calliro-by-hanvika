import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getDb, runInTransaction } from '../config/db.js';
import { requireCustomerAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError, sendSuccess } from '../middleware/errorHandler.js';
import { isValidIndianPincode } from '../services/shippingService.js';
import { calculatePriceBreakup } from '../services/pricingService.js';

async function getSellerStateCode(db) {
  const row = await db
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
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(100),
  email: z.string().trim().email('Please enter a valid email address.').max(160).optional().nullable(),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9][0-9]{9}$/, 'Enter a valid 10-digit Indian mobile number.')
    .optional()
    .nullable(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters.').max(128),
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
router.get('/account/profile', async (req, res, next) => {
  const db = getDb();
  const c = await db.prepare(
      `SELECT id, full_name AS fullName, email, phone,
              is_email_verified AS isEmailVerified,
              is_phone_verified AS isPhoneVerified,
              created_at AS createdAt
       FROM customers WHERE id = ?`
    ).get(req.customer.sub);
  if (!c) return next(new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.'));
  return sendSuccess(res, {
    ...c,
    isEmailVerified: c.isEmailVerified === 1,
    isPhoneVerified: c.isPhoneVerified === 1,
  });
});

router.put('/account/profile', validate({ body: profileSchema }), async (req, res, next) => {
  try {
    const db = getDb();
    const existing = await db
      .prepare('SELECT id, email, phone, is_email_verified, is_phone_verified FROM customers WHERE id = ?')
      .get(req.customer.sub);

    if (!existing) {
      return next(new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.'));
    }

    const nextEmail =
      req.body.email !== undefined && req.body.email !== null && String(req.body.email).trim() !== ''
        ? String(req.body.email).trim().toLowerCase()
        : existing.email;

    const nextPhone =
      req.body.phone !== undefined && req.body.phone !== null && String(req.body.phone).trim() !== ''
        ? String(req.body.phone).trim()
        : existing.phone;

    const emailChanged = Boolean(nextEmail && nextEmail.toLowerCase() !== String(existing.email || '').toLowerCase());
    const phoneChanged = Boolean(nextPhone && nextPhone !== String(existing.phone || ''));

    if (emailChanged) {
      const dupEmail = await db
        .prepare('SELECT id FROM customers WHERE LOWER(email) = ? AND id != ?')
        .get(nextEmail, req.customer.sub);
      if (dupEmail) {
        return next(new AppError(409, 'EMAIL_EXISTS', 'This email address is already linked to another account.'));
      }
    }

    if (phoneChanged) {
      const dupPhone = await db
        .prepare('SELECT id FROM customers WHERE phone = ? AND id != ?')
        .get(nextPhone, req.customer.sub);
      if (dupPhone) {
        return next(new AppError(409, 'PHONE_EXISTS', 'This mobile number is already linked to another account.'));
      }
    }

    await db
      .prepare(
        `UPDATE customers
         SET full_name = ?,
             email = ?,
             phone = ?,
             is_email_verified = CASE WHEN ? = 1 THEN 0 ELSE is_email_verified END,
             is_phone_verified = CASE WHEN ? = 1 THEN 0 ELSE is_phone_verified END,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      )
      .run(
        req.body.fullName,
        nextEmail,
        nextPhone,
        emailChanged ? 1 : 0,
        phoneChanged ? 1 : 0,
        req.customer.sub
      );

    const updated = await db
      .prepare(
        `SELECT id, full_name AS fullName, email, phone,
                is_email_verified AS isEmailVerified,
                is_phone_verified AS isPhoneVerified
         FROM customers WHERE id = ?`
      )
      .get(req.customer.sub);

    return sendSuccess(res, {
      ...updated,
      isEmailVerified: updated.isEmailVerified === 1,
      isPhoneVerified: updated.isPhoneVerified === 1,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/account/password', validate({ body: changePasswordSchema }), async (req, res, next) => {
  try {
    const db = getDb();
    const customer = await db
      .prepare('SELECT id, password_hash FROM customers WHERE id = ?')
      .get(req.customer.sub);

    if (!customer || !customer.password_hash) {
      return next(new AppError(400, 'PASSWORD_UNAVAILABLE', 'Password change is not available for this account.'));
    }

    const ok = await bcrypt.compare(req.body.currentPassword, customer.password_hash);
    if (!ok) {
      return next(new AppError(401, 'INVALID_CURRENT_PASSWORD', 'Current password is incorrect.'));
    }

    const newHash = await bcrypt.hash(req.body.newPassword, 12);
    await db
      .prepare("UPDATE customers SET password_hash = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?")
      .run(newHash, req.customer.sub);

    return sendSuccess(res, { updated: true });
  } catch (err) {
    next(err);
  }
});

// --- Addresses ---
router.get('/account/addresses', async (req, res) => {
  const db = getDb();
  const rows = (await db.prepare(
      `SELECT id, label, recipient_name AS recipientName, phone, line1, line2,
              city, state, state_code AS stateCode, pincode, is_default AS isDefault
       FROM addresses
       WHERE customer_id = ?
       ORDER BY is_default DESC, id DESC`
    ).all(req.customer.sub))
    .map((r) => ({ ...r, isDefault: r.isDefault === 1 }));
  return sendSuccess(res, rows);
});

router.post('/account/addresses', validate({ body: addressSchema }), async (req, res) => {
  const db = getDb();
  const b = req.body;
  const createdId = await runInTransaction(db, async () => {
    const existingCount = (await db.prepare('SELECT COUNT(*) AS c FROM addresses WHERE customer_id = ?').get(req.customer.sub)).c;
    const makeDefault = b.isDefault || existingCount === 0 ? 1 : 0;
    if (makeDefault === 1) {
      await db.prepare('UPDATE addresses SET is_default = 0 WHERE customer_id = ?').run(req.customer.sub);
    }
    const result = await db.prepare(
        `INSERT INTO addresses (customer_id, label, recipient_name, phone, line1, line2, city, state, state_code, pincode, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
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
      );
    return result.lastInsertRowid;
  });

  const addr = await db
    .prepare(
      `SELECT id, label, recipient_name AS recipientName, phone, line1, line2,
              city, state, state_code AS stateCode, pincode, is_default AS isDefault
       FROM addresses WHERE id = ?`
    )
    .get(createdId);
  return sendSuccess(res, { ...addr, isDefault: addr.isDefault === 1 }, undefined, 201);
});

router.put('/account/addresses/:id', validate({ body: addressSchema }), async (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const existing = await db.prepare('SELECT id FROM addresses WHERE id = ? AND customer_id = ?').get(id, req.customer.sub);
  if (!existing) {
    return next(new AppError(404, 'ADDRESS_NOT_FOUND', 'Address not found.'));
  }

  const b = req.body;
  await runInTransaction(db, async () => {
    if (b.isDefault) {
      await db.prepare('UPDATE addresses SET is_default = 0 WHERE customer_id = ?').run(req.customer.sub);
    }
    await db.prepare(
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

  const addr = await db.prepare(
      `SELECT id, label, recipient_name AS recipientName, phone, line1, line2,
              city, state, state_code AS stateCode, pincode, is_default AS isDefault
       FROM addresses WHERE id = ?`
    ).get(id);
  return sendSuccess(res, { ...addr, isDefault: addr.isDefault === 1 });
});

router.delete('/account/addresses/:id', async (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const resDel = await db.prepare('DELETE FROM addresses WHERE id = ? AND customer_id = ?').run(id, req.customer.sub);
  if (resDel.changes === 0) {
    return next(new AppError(404, 'ADDRESS_NOT_FOUND', 'Address not found.'));
  }
  return sendSuccess(res, { deleted: true });
});

// --- Persistent Wishlist ---
router.get('/account/wishlist', async (req, res) => {
  const db = getDb();
  const sellerStateCode = await getSellerStateCode(db);
  const rows = await db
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

  const result = [];
  for (const r of rows) {
    const img = await getPrimaryImage.get(r.productId);
    const variant =
      (r.variantId ? await getVariantById.get(r.variantId, r.productId) : null) ||
      (await getDefaultVariant.get(r.productId)) ||
      null;
    const priceBreakup = variant
      ? await calculatePriceBreakup(db, r, variant, { sellerStateCode })
      : null;

    result.push({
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
    });
  }

  return sendSuccess(res, result);
});

router.get('/account/wishlist/:productId', async (req, res, next) => {
  const productId = Number(req.params.productId);
  if (!Number.isInteger(productId) || productId <= 0) {
    return next(new AppError(400, 'INVALID_PRODUCT_ID', 'Invalid product ID.'));
  }
  const db = getDb();
  const row = await db
    .prepare('SELECT id FROM wishlists WHERE customer_id = ? AND product_id = ?')
    .get(req.customer.sub, productId);
  return sendSuccess(res, { inWishlist: Boolean(row) });
});

router.post('/account/wishlist', validate({ body: wishlistAddSchema }), async (req, res, next) => {
  const db = getDb();
  const product = await db.prepare('SELECT id FROM products WHERE id = ?').get(req.body.productId);
  if (!product) {
    return next(new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.'));
  }

  await db.prepare(
    `INSERT INTO wishlists (customer_id, product_id, variant_id)
     VALUES (?, ?, ?)
     ON CONFLICT(customer_id, product_id) DO UPDATE SET variant_id = excluded.variant_id`
  ).run(req.customer.sub, req.body.productId, req.body.variantId || null);

  return sendSuccess(res, { saved: true, productId: req.body.productId }, undefined, 201);
});

router.delete('/account/wishlist/:productId', async (req, res) => {
  const db = getDb();
  await db.prepare('DELETE FROM wishlists WHERE customer_id = ? AND product_id = ?').run(
    req.customer.sub,
    Number(req.params.productId)
  );
  return sendSuccess(res, { removed: true });
});

const CANCELLABLE_ORDER_STATUSES = new Set([
  'pending_payment',
  'confirmed',
  'crafting',
  'certified',
]);

const cancelOrderSchema = z.object({
  reason: z.string().trim().max(300).optional().nullable(),
});

// --- Customer Order History & Details (strict ownership) ---
router.get('/account/orders', async (req, res) => {
  const db = getDb();
  const rows = await db
    .prepare(
      `SELECT o.id, o.order_number AS orderNumber, o.status,
              o.total_paise AS totalPaise, o.currency, o.created_at AS createdAt,
              s.courier_partner AS courierPartner, s.awb_tracking_id AS awbTrackingId,
              s.tracking_url AS trackingUrl, s.estimated_delivery_date AS estimatedDeliveryDate,
              s.shipped_at AS shippedAt, s.delivered_at AS deliveredAt
       FROM orders o
       LEFT JOIN shipments s ON s.order_id = o.id
       WHERE o.customer_id = ?
       ORDER BY o.id DESC`
    )
    .all(req.customer.sub);

  if (rows.length === 0) {
    return sendSuccess(res, []);
  }

  const orderIds = rows.map((r) => r.id);
  const placeholders = orderIds.map(() => '?').join(', ');

  const allItems = await db
    .prepare(
      `SELECT oi.id, oi.order_id AS orderId, oi.sku, oi.title,
              oi.metal_purity AS metalPurity, oi.ring_size AS ringSize,
              oi.quantity, oi.line_total_paise AS lineTotalPaise,
              p.slug AS productSlug,
              (SELECT url FROM product_images img WHERE img.product_id = oi.product_id ORDER BY img.display_order ASC, img.id ASC LIMIT 1) AS imageUrl
       FROM order_items oi
       LEFT JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id IN (${placeholders})
       ORDER BY oi.id ASC`
    )
    .all(...orderIds);

  const allHistory = await db
    .prepare(
      `SELECT id, order_id AS orderId, status, note, created_at AS createdAt
       FROM order_status_history
       WHERE order_id IN (${placeholders})
       ORDER BY id ASC`
    )
    .all(...orderIds);

  const itemsByOrder = new Map();
  for (const item of allItems) {
    if (!itemsByOrder.has(item.orderId)) itemsByOrder.set(item.orderId, []);
    itemsByOrder.get(item.orderId).push({
      id: item.id,
      sku: item.sku,
      title: item.title,
      productSlug: item.productSlug || null,
      imageUrl: item.imageUrl || null,
      metalPurity: item.metalPurity || null,
      ringSize: item.ringSize || null,
      quantity: item.quantity,
      lineTotalPaise: item.lineTotalPaise,
    });
  }

  const historyByOrder = new Map();
  for (const h of allHistory) {
    if (!historyByOrder.has(h.orderId)) historyByOrder.set(h.orderId, []);
    historyByOrder.get(h.orderId).push({
      id: h.id,
      status: h.status,
      note: h.note || null,
      createdAt: h.createdAt,
    });
  }

  const enriched = rows.map((row) => ({
    ...row,
    canCancel: CANCELLABLE_ORDER_STATUSES.has(row.status),
    items: itemsByOrder.get(row.id) || [],
    statusHistory: historyByOrder.get(row.id) || [],
  }));

  return sendSuccess(res, enriched);
});

router.post('/account/orders/:orderNumber/cancel', validate({ body: cancelOrderSchema }), async (req, res, next) => {
  try {
    const db = getDb();
    const orderNumber = String(req.params.orderNumber || '').trim();
    const order = await db
      .prepare('SELECT id, order_number, status FROM orders WHERE order_number = ? AND customer_id = ?')
      .get(orderNumber, req.customer.sub);

    if (!order) {
      return next(new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.'));
    }

    if (order.status === 'cancelled') {
      return next(new AppError(409, 'ALREADY_CANCELLED', 'This order is already cancelled.'));
    }

    if (order.status === 'delivered') {
      return next(new AppError(409, 'CANNOT_CANCEL_DELIVERED', 'Delivered orders cannot be cancelled.'));
    }

    if (order.status === 'shipped') {
      return next(
        new AppError(
          409,
          'CANNOT_CANCEL_SHIPPED',
          'This order has already been shipped. Please contact concierge for assistance.'
        )
      );
    }

    const reasonText = req.body?.reason ? String(req.body.reason).trim() : '';
    const historyNote = reasonText
      ? `Cancelled by customer — ${reasonText}`
      : 'Cancelled by customer';

    await runInTransaction(db, async () => {
      // Guard status atomically so concurrent cancel requests cannot double-restore stock
      const upd = await db
        .prepare(
          `UPDATE orders
           SET status = 'cancelled', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ? AND status IN ('pending_payment', 'confirmed', 'crafting', 'certified')`
        )
        .run(order.id);

      if (upd.changes === 0) {
        throw new AppError(409, 'CANCEL_CONFLICT', 'Order status changed and can no longer be cancelled.');
      }

      await db
        .prepare(
          `INSERT INTO order_status_history (order_id, status, note, updated_by_admin_id)
           VALUES (?, 'cancelled', ?, NULL)`
        )
        .run(order.id, historyNote);

      const items = await db
        .prepare('SELECT variant_id, quantity FROM order_items WHERE order_id = ?')
        .all(order.id);

      const restoreStock = db.prepare(
        'UPDATE product_variants SET stock_qty = stock_qty + ? WHERE id = ?'
      );
      for (const item of items) {
        if (item.variant_id) {
          await restoreStock.run(item.quantity, item.variant_id);
        }
      }
    });

    return sendSuccess(res, {
      orderNumber: order.order_number,
      status: 'cancelled',
      note: historyNote,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/account/orders/:orderNumber', async (req, res, next) => {
  const db = getDb();
  const order = await db.prepare('SELECT * FROM orders WHERE order_number = ? AND customer_id = ?').get(req.params.orderNumber, req.customer.sub);

  if (!order) {
    return next(new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.'));
  }

  const items = (await db.prepare(
      `SELECT oi.id, oi.sku, oi.title, oi.metal_purity AS metalPurity, oi.ring_size AS ringSize,
              oi.quantity, oi.unit_breakup_json AS unitBreakupJson, oi.line_total_paise AS lineTotalPaise,
              p.slug AS productSlug,
              (SELECT url FROM product_images img WHERE img.product_id = oi.product_id ORDER BY img.display_order ASC, img.id ASC LIMIT 1) AS imageUrl
       FROM order_items oi
       LEFT JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = ?
       ORDER BY oi.id ASC`
    ).all(order.id))
    .map((i) => ({ ...i, unitBreakup: JSON.parse(i.unitBreakupJson) }));

  const history = await db.prepare(
      `SELECT status, note, created_at AS createdAt
       FROM order_status_history
       WHERE order_id = ?
       ORDER BY id ASC`
    ).all(order.id);

  const payment = await db.prepare(
      `SELECT provider, razorpay_order_id AS razorpayOrderId, razorpay_payment_id AS razorpayPaymentId,
              method, amount_paise AS amountPaise, currency, status
       FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1`
    ).get(order.id);

  const shipment = await db.prepare(
      `SELECT courier_partner AS courierPartner, awb_tracking_id AS awbTrackingId,
              tracking_url AS trackingUrl, estimated_delivery_date AS estimatedDeliveryDate,
              shipped_at AS shippedAt, delivered_at AS deliveredAt, status
       FROM shipments WHERE order_id = ? ORDER BY id DESC LIMIT 1`
    ).get(order.id);

  return sendSuccess(res, {
    orderNumber: order.order_number,
    status: order.status,
    canCancel: CANCELLABLE_ORDER_STATUSES.has(order.status),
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
