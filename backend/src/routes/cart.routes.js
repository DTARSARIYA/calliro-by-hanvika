import crypto from 'node:crypto';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { getDb, runInTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { requireCustomerAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError, sendSuccess } from '../middleware/errorHandler.js';
import { evaluateCoupon } from '../services/couponService.js';
import { buildCheckoutQuote } from '../services/checkoutService.js';
import { computeCustomStudioPricePaise, inferStudioType } from '../services/customStudioPricing.js';

const router = Router();

function resolveCustomerId(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ') && env.jwtSecret) {
    try {
      const payload = jwt.verify(header.slice(7).trim(), env.jwtSecret);
      if (payload.scope === 'customer') return payload.sub;
    } catch {
      return null;
    }
  }
  return null;
}

async function getOrCreateCart(db, req) {
  const customerId = resolveCustomerId(req);
  if (customerId) {
    let cart = await db.prepare('SELECT * FROM carts WHERE customer_id = ?').get(customerId);
    if (!cart) {
      const ins = await db.prepare('INSERT INTO carts (customer_id) VALUES (?)').run(customerId);
      cart = await db.prepare('SELECT * FROM carts WHERE id = ?').get(ins.lastInsertRowid);
    }
    return cart;
  }

  let guestToken = String(req.headers['x-cart-token'] || '').trim();
  if (guestToken) {
    const existing = await db.prepare('SELECT * FROM carts WHERE guest_token = ?').get(guestToken);
    if (existing) return existing;
  } else {
    guestToken = crypto.randomUUID();
  }

  const ins = await db.prepare('INSERT INTO carts (guest_token) VALUES (?)').run(guestToken);
  return await db.prepare('SELECT * FROM carts WHERE id = ?').get(ins.lastInsertRowid);
}

async function loadCustomCartItems(db, cartId) {
  try {
    const rows = await db
      .prepare('SELECT * FROM custom_cart_items WHERE cart_id = ? ORDER BY id ASC')
      .all(cartId);
    return rows.map((r) => ({
      cartItemId: -Number(r.id),
      customItemId: Number(r.id),
      isCustom: true,
      productId: 0,
      variantId: 0,
      slug: r.studio_type === 'necklace' ? 'custom-necklace-builder' : 'custom-ring-builder',
      sku: r.sku,
      title: r.title,
      metalPurity: r.metal_purity,
      metalType: r.metal_type,
      ringSize: r.ring_size || null,
      quantity: Number(r.quantity),
      isDemo: false,
      stockQty: 10,
      unitPricePaise: Number(r.unit_price_paise),
      lineTotalPaise: Number(r.unit_price_paise) * Number(r.quantity),
      customConfig: (() => {
        try {
          return JSON.parse(r.config_json || '{}');
        } catch {
          return {};
        }
      })(),
    }));
  } catch {
    // Gracefully return empty if migration 010 has not been applied yet
    return [];
  }
}

async function serializeCart(db, cart) {
  const count = (await db.prepare('SELECT COUNT(*) AS c FROM cart_items WHERE cart_id = ?').get(cart.id)).c;
  const customItems = await loadCustomCartItems(db, cart.id);
  const customSubtotalPaise = customItems.reduce((sum, i) => sum + (i.lineTotalPaise || 0), 0);
  const customCount = customItems.reduce((sum, i) => sum + (i.quantity || 0), 0);

  if (count === 0) {
    return {
      cartId: cart.id,
      guestToken: cart.guest_token || null,
      couponCode: cart.coupon_code || null,
      itemCount: customCount,
      items: customItems,
      totals:
        customItems.length > 0
          ? {
              metalSubtotalPaise: customSubtotalPaise,
              diamondSubtotalPaise: 0,
              makingSubtotalPaise: 0,
              discountPaise: 0,
              shippingPaise: 0,
              taxableAmountPaise: customSubtotalPaise,
              cgstPaise: 0,
              sgstPaise: 0,
              igstPaise: 0,
              gstTotalPaise: 0,
              grandTotalPaise: customSubtotalPaise,
            }
          : null,
      blockingReasons: [],
      canProceedToPayment: false,
    };
  }
  const quote = await buildCheckoutQuote(db, cart);
  const combinedItems = [...quote.items, ...customItems];
  const totals = quote.totals
    ? {
        ...quote.totals,
        grandTotalPaise: (quote.totals.grandTotalPaise ?? 0) + customSubtotalPaise,
      }
    : null;
  return {
    cartId: cart.id,
    guestToken: cart.guest_token || null,
    couponCode: cart.coupon_code || null,
    itemCount: combinedItems.reduce((sum, i) => sum + i.quantity, 0),
    ...quote,
    items: combinedItems,
    totals,
  };
}

const addCustomItemSchema = z.object({
  title: z.string().trim().min(2).max(160),
  studioType: z.enum(['bracelet', 'necklace', 'ring']).optional(),
  metalPurity: z.string().trim().min(2).max(20),
  metalType: z.string().trim().min(2).max(60),
  ringSize: z.string().trim().max(40).nullable().optional(),
  charms: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string().optional(),
        quantity: z.number().int().min(1).max(5).default(1),
      })
    )
    .max(5)
    .optional(),
  config: z.record(z.unknown()).optional(),
});

const addItemSchema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(10).default(1),
  engravingText: z.string().trim().max(18).optional().nullable().default(''),
});

const updateItemSchema = z.object({
  quantity: z.number().int().min(1).max(10),
});

const couponSchema = z.object({
  code: z.string().trim().min(2).max(40),
});

export async function mergeGuestCartIntoCustomer(db, rawGuestToken, customerId) {
  const guestToken = String(rawGuestToken || '').trim();
  if (!guestToken || !customerId) {
    return { merged: 0, guestCartFound: false };
  }

  return await runInTransaction(db, async () => {
    const guestCart = await db.prepare('SELECT * FROM carts WHERE guest_token = ?').get(guestToken);
    if (!guestCart || guestCart.customer_id === customerId) {
      return { merged: 0, guestCartFound: false };
    }

    let userCart = await db.prepare('SELECT * FROM carts WHERE customer_id = ?').get(customerId);
    if (!userCart) {
      const ins = await db.prepare('INSERT INTO carts (customer_id) VALUES (?)').run(customerId);
      userCart = await db
        .prepare('SELECT * FROM carts WHERE id = ?')
        .get(ins.lastInsertRowid);
    }

    const guestItems = await db
      .prepare('SELECT product_id, variant_id, COALESCE(engraving_text, \'\') AS engraving_text, quantity FROM cart_items WHERE cart_id = ?')
      .all(guestCart.id);

    const upsertItem = db.prepare(
      `INSERT INTO cart_items (cart_id, product_id, variant_id, engraving_text, quantity)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(cart_id, variant_id, engraving_text) DO UPDATE SET
         quantity = MIN(10, cart_items.quantity + excluded.quantity),
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
    );

    let mergedCount = 0;
    for (const item of guestItems) {
      await upsertItem.run(
        userCart.id,
        item.product_id,
        item.variant_id,
        item.engraving_text || '',
        item.quantity
      );
      mergedCount += 1;
    }

    if (guestCart.coupon_code && !userCart.coupon_code) {
      await db.prepare(
        "UPDATE carts SET coupon_code = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
      ).run(guestCart.coupon_code, userCart.id);
    }

    await db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(guestCart.id);
    // Transfer any custom studio items from guest cart to customer cart
    try {
      await db.prepare('UPDATE custom_cart_items SET cart_id = ? WHERE cart_id = ?').run(userCart.id, guestCart.id);
    } catch {
      // Ignore if migration 010 is not yet applied
    }
    await db.prepare('DELETE FROM carts WHERE id = ?').run(guestCart.id);

    return { merged: mergedCount, guestCartFound: true };
  });
}

router.post('/cart/merge', requireCustomerAuth, async (req, res) => {
  const db = getDb();
  const guestToken = req.headers['x-cart-token'] || req.body?.guestCartToken || '';
  const result = await mergeGuestCartIntoCustomer(db, guestToken, req.customer.sub);
  const cart = await getOrCreateCart(db, req);
  return sendSuccess(res, { ...await serializeCart(db, cart), mergeResult: result });
});

router.get('/cart', async (req, res) => {
  const db = getDb();
  const cart = await getOrCreateCart(db, req);
  return sendSuccess(res, await serializeCart(db, cart));
});

router.post('/cart/items', requireCustomerAuth, validate({ body: addItemSchema }), async (req, res, next) => {
  const db = getDb();
  const { productId, variantId, quantity, engravingText } = req.body;
  const normalizedEngraving = String(engravingText || '').trim().slice(0, 18);

  const variant = await db.prepare(
    `SELECT v.*, p.is_demo, p.status AS product_status
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       WHERE v.id = ? AND v.product_id = ? AND v.is_active = 1`
  ).get(variantId, productId);

  if (!variant) {
    return next(new AppError(404, 'VARIANT_NOT_FOUND', 'Selected product variant was not found.'));
  }

  if (variant.is_demo === 1 && env.isProduction) {
    return next(new AppError(403, 'DEMO_BLOCKED', 'Demo products cannot be added in production.'));
  }

  const cart = await getOrCreateCart(db, req);
  await db.prepare(
    `INSERT INTO cart_items (cart_id, product_id, variant_id, engraving_text, quantity)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(cart_id, variant_id, engraving_text) DO UPDATE SET
       quantity = MIN(10, cart_items.quantity + excluded.quantity),
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
  ).run(cart.id, productId, variantId, normalizedEngraving, quantity);

  return sendSuccess(res, await serializeCart(db, cart), undefined, 201);
});

router.patch('/cart/items/:id', validate({ body: updateItemSchema }), async (req, res, next) => {
  const db = getDb();
  const cart = await getOrCreateCart(db, req);
  const itemId = Number(req.params.id);

  const existing = await db.prepare('SELECT id FROM cart_items WHERE id = ? AND cart_id = ?').get(itemId, cart.id);
  if (!existing) {
    return next(new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found.'));
  }

  await db.prepare(
    "UPDATE cart_items SET quantity = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ? AND cart_id = ?"
  ).run(req.body.quantity, itemId, cart.id);

  return sendSuccess(res, await serializeCart(db, cart));
});

router.delete('/cart/items/:id', async (req, res, next) => {
  const db = getDb();
  const cart = await getOrCreateCart(db, req);
  const resDel = await db.prepare('DELETE FROM cart_items WHERE id = ? AND cart_id = ?').run(Number(req.params.id), cart.id);
  if (resDel.changes === 0) {
    return next(new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found.'));
  }
  return sendSuccess(res, await serializeCart(db, cart));
});

router.post('/cart/custom-items', requireCustomerAuth, validate({ body: addCustomItemSchema }), async (req, res, next) => {
  try {
    const db = getDb();
    const { title, metalPurity, metalType, ringSize, charms, config } = req.body;
    const studioType = req.body.studioType || inferStudioType(title);
    const pricing = computeCustomStudioPricePaise({
      studioType,
      metalPurity,
      charms: charms || [],
    });

    const cart = await getOrCreateCart(db, req);
    const sku = `CUSTOM-${studioType.toUpperCase()}-${Date.now().toString().slice(-6)}`;
    const configJson = JSON.stringify({
      ...(config || {}),
      studioType,
      charms: charms || [],
      serverPricing: pricing,
    });

    await db.prepare(
      `INSERT INTO custom_cart_items
         (cart_id, sku, studio_type, title, metal_type, metal_purity, ring_size, config_json, quantity, unit_price_paise)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
    ).run(
      cart.id,
      sku,
      studioType,
      title,
      metalType,
      metalPurity,
      ringSize || null,
      configJson,
      pricing.unitPricePaise
    );

    return sendSuccess(res, await serializeCart(db, cart), undefined, 201);
  } catch (err) {
    next(err);
  }
});

router.patch('/cart/custom-items/:id', requireCustomerAuth, validate({ body: updateItemSchema }), async (req, res, next) => {
  const db = getDb();
  const cart = await getOrCreateCart(db, req);
  const customId = Math.abs(Number(req.params.id));

  const existing = await db.prepare('SELECT id FROM custom_cart_items WHERE id = ? AND cart_id = ?').get(customId, cart.id);
  if (!existing) {
    return next(new AppError(404, 'CART_ITEM_NOT_FOUND', 'Custom cart item not found.'));
  }

  await db.prepare(
    "UPDATE custom_cart_items SET quantity = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ? AND cart_id = ?"
  ).run(req.body.quantity, customId, cart.id);

  return sendSuccess(res, await serializeCart(db, cart));
});

router.delete('/cart/custom-items/:id', requireCustomerAuth, async (req, res, next) => {
  const db = getDb();
  const cart = await getOrCreateCart(db, req);
  const customId = Math.abs(Number(req.params.id));
  const resDel = await db.prepare('DELETE FROM custom_cart_items WHERE id = ? AND cart_id = ?').run(customId, cart.id);
  if (resDel.changes === 0) {
    return next(new AppError(404, 'CART_ITEM_NOT_FOUND', 'Custom cart item not found.'));
  }
  return sendSuccess(res, await serializeCart(db, cart));
});

router.post('/cart/coupon', validate({ body: couponSchema }), async (req, res, next) => {
  try {
    const db = getDb();
    const cart = await getOrCreateCart(db, req);
    const quote = await serializeCart(db, cart);
    const subtotal =
      quote.totals?.metalSubtotalPaise !== null && quote.totals?.metalSubtotalPaise !== undefined
        ? quote.totals.metalSubtotalPaise +
        (quote.totals.diamondSubtotalPaise || 0) +
        (quote.totals.makingSubtotalPaise || 0)
        : null;

    await evaluateCoupon(db, req.body.code, subtotal);
    await db.prepare(
      "UPDATE carts SET coupon_code = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
    ).run(req.body.code.toUpperCase(), cart.id);

    const updatedCart = await db.prepare('SELECT * FROM carts WHERE id = ?').get(cart.id);
    return sendSuccess(res, await serializeCart(db, updatedCart));
  } catch (err) {
    next(err);
  }
});

router.delete('/cart/coupon', async (req, res) => {
  const db = getDb();
  const cart = await getOrCreateCart(db, req);
  await db.prepare(
    "UPDATE carts SET coupon_code = NULL, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
  ).run(cart.id);
  const updatedCart = await db.prepare('SELECT * FROM carts WHERE id = ?').get(cart.id);
  return sendSuccess(res, await serializeCart(db, updatedCart));
});

export default router;
