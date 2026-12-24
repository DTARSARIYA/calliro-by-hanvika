import crypto from 'node:crypto';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { getDb } from '../config/db.js';
import { env } from '../config/env.js';
import { validate } from '../middleware/validate.js';
import { AppError, sendSuccess } from '../middleware/errorHandler.js';
import { evaluateCoupon } from '../services/couponService.js';
import { buildCheckoutQuote } from '../services/checkoutService.js';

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

function getOrCreateCart(db, req) {
  const customerId = resolveCustomerId(req);
  if (customerId) {
    let cart = db.prepare('SELECT * FROM carts WHERE customer_id = ?').get(customerId);
    if (!cart) {
      const ins = db.prepare('INSERT INTO carts (customer_id) VALUES (?)').run(customerId);
      cart = db.prepare('SELECT * FROM carts WHERE id = ?').get(ins.lastInsertRowid);
    }
    return cart;
  }

  let guestToken = String(req.headers['x-cart-token'] || '').trim();
  if (guestToken) {
    const existing = db.prepare('SELECT * FROM carts WHERE guest_token = ?').get(guestToken);
    if (existing) return existing;
  } else {
    guestToken = crypto.randomUUID();
  }

  const ins = db.prepare('INSERT INTO carts (guest_token) VALUES (?)').run(guestToken);
  return db.prepare('SELECT * FROM carts WHERE id = ?').get(ins.lastInsertRowid);
}

function serializeCart(db, cart) {
  const count = db.prepare('SELECT COUNT(*) AS c FROM cart_items WHERE cart_id = ?').get(cart.id).c;
  if (count === 0) {
    return {
      cartId: cart.id,
      guestToken: cart.guest_token || null,
      couponCode: cart.coupon_code || null,
      itemCount: 0,
      items: [],
      totals: null,
      blockingReasons: [],
      canProceedToPayment: false,
    };
  }
  const quote = buildCheckoutQuote(db, cart);
  return {
    cartId: cart.id,
    guestToken: cart.guest_token || null,
    couponCode: cart.coupon_code || null,
    itemCount: quote.items.reduce((sum, i) => sum + i.quantity, 0),
    ...quote,
  };
}

const addItemSchema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(10).default(1),
});

const updateItemSchema = z.object({
  quantity: z.number().int().min(1).max(10),
});

const couponSchema = z.object({
  code: z.string().trim().min(2).max(40),
});

router.get('/cart', (req, res) => {
  const db = getDb();
  const cart = getOrCreateCart(db, req);
  return sendSuccess(res, serializeCart(db, cart));
});

router.post('/cart/items', validate({ body: addItemSchema }), (req, res, next) => {
  const db = getDb();
  const { productId, variantId, quantity } = req.body;

  const variant = db
    .prepare(
      `SELECT v.*, p.is_demo, p.status AS product_status
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       WHERE v.id = ? AND v.product_id = ? AND v.is_active = 1`
    )
    .get(variantId, productId);

  if (!variant) {
    return next(new AppError(404, 'VARIANT_NOT_FOUND', 'Selected product variant was not found.'));
  }

  if (variant.is_demo === 1 && env.isProduction) {
    return next(new AppError(403, 'DEMO_BLOCKED', 'Demo products cannot be added in production.'));
  }

  const cart = getOrCreateCart(db, req);
  db.prepare(
    `INSERT INTO cart_items (cart_id, product_id, variant_id, quantity)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(cart_id, variant_id) DO UPDATE SET
       quantity = MIN(10, cart_items.quantity + excluded.quantity),
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
  ).run(cart.id, productId, variantId, quantity);

  return sendSuccess(res, serializeCart(db, cart), undefined, 201);
});

router.patch('/cart/items/:id', validate({ body: updateItemSchema }), (req, res, next) => {
  const db = getDb();
  const cart = getOrCreateCart(db, req);
  const itemId = Number(req.params.id);

  const existing = db
    .prepare('SELECT id FROM cart_items WHERE id = ? AND cart_id = ?')
    .get(itemId, cart.id);
  if (!existing) {
    return next(new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found.'));
  }

  db.prepare(
    "UPDATE cart_items SET quantity = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ? AND cart_id = ?"
  ).run(req.body.quantity, itemId, cart.id);

  return sendSuccess(res, serializeCart(db, cart));
});

router.delete('/cart/items/:id', (req, res, next) => {
  const db = getDb();
  const cart = getOrCreateCart(db, req);
  const resDel = db
    .prepare('DELETE FROM cart_items WHERE id = ? AND cart_id = ?')
    .run(Number(req.params.id), cart.id);
  if (resDel.changes === 0) {
    return next(new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found.'));
  }
  return sendSuccess(res, serializeCart(db, cart));
});

router.post('/cart/coupon', validate({ body: couponSchema }), (req, res, next) => {
  try {
    const db = getDb();
    const cart = getOrCreateCart(db, req);
    const quote = serializeCart(db, cart);
    const subtotal =
      quote.totals?.metalSubtotalPaise !== null && quote.totals?.metalSubtotalPaise !== undefined
        ? quote.totals.metalSubtotalPaise +
          (quote.totals.diamondSubtotalPaise || 0) +
          (quote.totals.makingSubtotalPaise || 0)
        : null;

    evaluateCoupon(db, req.body.code, subtotal);
    db.prepare(
      "UPDATE carts SET coupon_code = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
    ).run(req.body.code.toUpperCase(), cart.id);

    const updatedCart = db.prepare('SELECT * FROM carts WHERE id = ?').get(cart.id);
    return sendSuccess(res, serializeCart(db, updatedCart));
  } catch (err) {
    next(err);
  }
});

router.delete('/cart/coupon', (req, res) => {
  const db = getDb();
  const cart = getOrCreateCart(db, req);
  db.prepare(
    "UPDATE carts SET coupon_code = NULL, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
  ).run(cart.id);
  const updatedCart = db.prepare('SELECT * FROM carts WHERE id = ?').get(cart.id);
  return sendSuccess(res, serializeCart(db, updatedCart));
});

export default router;
