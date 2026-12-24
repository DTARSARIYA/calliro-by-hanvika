import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { getDb, runInTransaction } from '../config/db.js';
import { requireCustomerAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError, sendSuccess } from '../middleware/errorHandler.js';
import { buildCheckoutQuote } from '../services/checkoutService.js';
import {
  createRazorpayOrder,
  verifyRazorpayPaymentSignature,
} from '../services/paymentService.js';

const router = Router();

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const quoteSchema = z.object({
  pincode: z.string().trim().optional(),
  buyerStateCode: z.string().trim().max(10).optional(),
});

const createOrderSchema = z.object({
  addressId: z.number().int().positive(),
  gstin: z
    .string()
    .trim()
    .transform((s) => s.toUpperCase())
    .refine((s) => !s || GSTIN_REGEX.test(s), 'Enter a valid 15-character Indian GSTIN.')
    .optional(),
  companyName: z.string().trim().max(150).optional(),
  notes: z.string().trim().max(500).optional(),
});

const verifyPaymentSchema = z.object({
  orderNumber: z.string().trim().min(5),
  razorpayOrderId: z.string().trim().min(5),
  razorpayPaymentId: z.string().trim().min(5),
  razorpaySignature: z.string().trim().min(10),
});

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CBH-${datePart}-${rand}`;
}

router.post('/checkout/quote', requireCustomerAuth, validate({ body: quoteSchema }), (req, res, next) => {
  try {
    const db = getDb();
    const cart = db.prepare('SELECT * FROM carts WHERE customer_id = ?').get(req.customer.sub);
    if (!cart) {
      throw new AppError(400, 'EMPTY_CART', 'Your bag is empty.');
    }
    const quote = buildCheckoutQuote(db, cart, {
      pincode: req.body.pincode || null,
      buyerStateCode: req.body.buyerStateCode || null,
    });
    return sendSuccess(res, quote);
  } catch (err) {
    next(err);
  }
});

router.post(
  '/checkout/razorpay/order',
  requireCustomerAuth,
  validate({ body: createOrderSchema }),
  async (req, res, next) => {
    try {
      const db = getDb();
      const cart = db.prepare('SELECT * FROM carts WHERE customer_id = ?').get(req.customer.sub);
      if (!cart) {
        throw new AppError(400, 'EMPTY_CART', 'Your bag is empty.');
      }

      const address = db
        .prepare('SELECT * FROM addresses WHERE id = ? AND customer_id = ?')
        .get(req.body.addressId, req.customer.sub);
      if (!address) {
        throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Selected delivery address was not found.');
      }

      const quote = buildCheckoutQuote(db, cart, {
        pincode: address.pincode,
        buyerStateCode: address.state_code || null,
      });

      if (!quote.canProceedToPayment) {
        throw new AppError(
          409,
          'CHECKOUT_BLOCKED',
          'Checkout cannot proceed until pending requirements are resolved.',
          quote.blockingReasons
        );
      }

      const orderNumber = generateOrderNumber();
      const rzpOrder = await createRazorpayOrder({
        amountPaise: quote.totals.finalTotalPaise,
        receipt: orderNumber,
        notes: { orderNumber, customerId: String(req.customer.sub) },
      });

      runInTransaction(db, () => {
        const ordIns = db
          .prepare(
            `INSERT INTO orders (
               order_number, customer_id, status, shipping_address_json,
               gstin, company_name,
               metal_subtotal_paise, diamond_subtotal_paise, making_subtotal_paise,
               discount_paise, shipping_paise, taxable_amount_paise,
               cgst_paise, sgst_paise, igst_paise, total_paise,
               currency, coupon_code, notes
             ) VALUES (?, ?, 'pending_payment', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', ?, ?)`
          )
          .run(
            orderNumber,
            req.customer.sub,
            JSON.stringify({
              label: address.label,
              recipientName: address.recipient_name,
              phone: address.phone,
              line1: address.line1,
              line2: address.line2,
              city: address.city,
              state: address.state,
              stateCode: address.state_code,
              pincode: address.pincode,
            }),
            req.body.gstin || null,
            req.body.companyName || null,
            quote.totals.metalSubtotalPaise,
            quote.totals.diamondSubtotalPaise,
            quote.totals.makingSubtotalPaise,
            quote.totals.discountPaise || 0,
            quote.totals.shippingPaise || 0,
            quote.totals.taxableAmountPaise,
            quote.totals.cgstPaise || 0,
            quote.totals.sgstPaise || 0,
            quote.totals.igstPaise || 0,
            quote.totals.finalTotalPaise,
            cart.coupon_code || null,
            req.body.notes || null
          );

        const orderId = ordIns.lastInsertRowid;

        const insertItem = db.prepare(
          `INSERT INTO order_items (order_id, product_id, variant_id, sku, title, metal_purity, ring_size, quantity, unit_breakup_json, line_total_paise)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        );
        for (const item of quote.items) {
          insertItem.run(
            orderId,
            item.productId,
            item.variantId,
            item.sku,
            item.title,
            item.metalPurity,
            item.ringSize,
            item.quantity,
            JSON.stringify(item.unitBreakup),
            item.lineTotalPaise
          );
        }

        db.prepare(
          `INSERT INTO order_status_history (order_id, status, note)
           VALUES (?, 'pending_payment', 'Order created awaiting verified Razorpay payment.')`
        ).run(orderId);

        db.prepare(
          `INSERT INTO payments (order_id, provider, razorpay_order_id, amount_paise, currency, status)
           VALUES (?, 'razorpay', ?, ?, 'INR', 'created')`
        ).run(orderId, rzpOrder.razorpayOrderId, rzpOrder.amountPaise);
      });

      return sendSuccess(res, {
        orderNumber,
        razorpay: rzpOrder,
        totals: quote.totals,
      }, undefined, 201);
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/checkout/razorpay/verify',
  requireCustomerAuth,
  validate({ body: verifyPaymentSchema }),
  (req, res, next) => {
    try {
      const db = getDb();
      const { orderNumber, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

      const order = db
        .prepare('SELECT * FROM orders WHERE order_number = ? AND customer_id = ?')
        .get(orderNumber, req.customer.sub);
      if (!order) {
        throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
      }

      const payment = db
        .prepare('SELECT * FROM payments WHERE order_id = ? AND razorpay_order_id = ?')
        .get(order.id, razorpayOrderId);
      if (!payment) {
        throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment record not found.');
      }

      // Idempotency: if already captured & confirmed, return cleanly
      if (payment.status === 'captured' && order.status !== 'pending_payment') {
        return sendSuccess(res, { orderNumber, status: order.status, verified: true });
      }

      const valid = verifyRazorpayPaymentSignature({
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
      });

      if (!valid) {
        db.prepare(
          "UPDATE payments SET status = 'failed', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
        ).run(payment.id);
        throw new AppError(400, 'INVALID_PAYMENT_SIGNATURE', 'Razorpay payment signature verification failed.');
      }

      runInTransaction(db, () => {
        db.prepare(
          `UPDATE payments
           SET razorpay_payment_id = ?, razorpay_signature = ?, status = 'captured',
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ?`
        ).run(razorpayPaymentId, razorpaySignature, payment.id);

        db.prepare(
          "UPDATE orders SET status = 'confirmed', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
        ).run(order.id);

        db.prepare(
          `INSERT INTO order_status_history (order_id, status, note)
           VALUES (?, 'confirmed', 'Payment signature verified via backend.')`
        ).run(order.id);

        // Decrement stock safely
        const items = db
          .prepare('SELECT variant_id, quantity FROM order_items WHERE order_id = ?')
          .all(order.id);
        const decStock = db.prepare(
          'UPDATE product_variants SET stock_qty = MAX(0, stock_qty - ?) WHERE id = ?'
        );
        for (const item of items) {
          if (item.variant_id) decStock.run(item.quantity, item.variant_id);
        }

        if (order.coupon_code) {
          db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = UPPER(?)').run(
            order.coupon_code
          );
        }

        // Clear customer cart
        const cart = db.prepare('SELECT id FROM carts WHERE customer_id = ?').get(req.customer.sub);
        if (cart) {
          db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cart.id);
          db.prepare('UPDATE carts SET coupon_code = NULL WHERE id = ?').run(cart.id);
        }
      });

      return sendSuccess(res, { orderNumber, status: 'confirmed', verified: true });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
