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

function requireCheckoutCustomerAuth(req, res, next) {
  requireCustomerAuth(req, res, (err) => {
    if (err && (err.status === 401 || err.statusCode === 401)) {
      return next(new AppError(401, 'SIGN_IN_REQUIRED', 'Please sign in to place your order.'));
    }
    return next(err);
  });
}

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

router.post('/checkout/quote', requireCheckoutCustomerAuth, validate({ body: quoteSchema }), async (req, res, next) => {
  try {
    const db = getDb();
    const cart = await db.prepare('SELECT * FROM carts WHERE customer_id = ?').get(req.customer.sub);
    if (!cart) {
      throw new AppError(400, 'EMPTY_CART', 'Your bag is empty.');
    }
    const quote = await buildCheckoutQuote(db, cart, {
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
  requireCheckoutCustomerAuth,
  validate({ body: createOrderSchema }),
  async (req, res, next) => {
    try {
      const db = getDb();
      const cart = await db.prepare('SELECT * FROM carts WHERE customer_id = ?').get(req.customer.sub);
      if (!cart) {
        throw new AppError(400, 'EMPTY_CART', 'Your bag is empty.');
      }

      const address = await db.prepare('SELECT * FROM addresses WHERE id = ? AND customer_id = ?')
        .get(req.body.addressId, req.customer.sub);
      if (!address) {
        throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Selected delivery address was not found.');
      }

      const quote = await buildCheckoutQuote(db, cart, {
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

      await runInTransaction(db, async () => {
        const ordIns = await db.prepare(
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
          await insertItem.run(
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

        await db.prepare(
          `INSERT INTO order_status_history (order_id, status, note)
           VALUES (?, 'pending_payment', 'Order created awaiting verified Razorpay payment.')`
        ).run(orderId);

        await db.prepare(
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
  requireCheckoutCustomerAuth,
  validate({ body: verifyPaymentSchema }),
  async (req, res, next) => {
    try {
      const db = getDb();
      const { orderNumber, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

      const order = await db.prepare('SELECT * FROM orders WHERE order_number = ? AND customer_id = ?')
        .get(orderNumber, req.customer.sub);
      if (!order) {
        throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
      }

      const payment = await db.prepare('SELECT * FROM payments WHERE order_id = ? AND razorpay_order_id = ?')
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
        await db.prepare(
          "UPDATE payments SET status = 'failed', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
        ).run(payment.id);
        throw new AppError(400, 'INVALID_PAYMENT_SIGNATURE', 'Razorpay payment signature verification failed.');
      }

      await runInTransaction(db, async () => {
        await db.prepare(
          `UPDATE payments
           SET razorpay_payment_id = ?, razorpay_signature = ?, status = 'captured',
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ?`
        ).run(razorpayPaymentId, razorpaySignature, payment.id);

        await db.prepare(
          "UPDATE orders SET status = 'confirmed', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
        ).run(order.id);

        await db.prepare(
          `INSERT INTO order_status_history (order_id, status, note)
           VALUES (?, 'confirmed', 'Payment signature verified via backend.')`
        ).run(order.id);

        // Decrement stock safely
        const items = await db.prepare('SELECT variant_id, quantity FROM order_items WHERE order_id = ?')
          .all(order.id);
        const decStock = db.prepare(
          'UPDATE product_variants SET stock_qty = MAX(0, stock_qty - ?) WHERE id = ?'
        );
        for (const item of items) {
          if (item.variant_id) await decStock.run(item.quantity, item.variant_id);
        }

        if (order.coupon_code) {
          await db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = UPPER(?)').run(
            order.coupon_code
          );
        }

        // Clear customer cart
        const cart = await db.prepare('SELECT id FROM carts WHERE customer_id = ?').get(req.customer.sub);
        if (cart) {
          await db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cart.id);
          await db.prepare('UPDATE carts SET coupon_code = NULL WHERE id = ?').run(cart.id);
        }
      });

      return sendSuccess(res, { orderNumber, status: 'confirmed', verified: true });
    } catch (err) {
      next(err);
    }
  }
);

const placeOrderSchema = z.object({
  paymentMethod: z.enum(['cod', 'test_online']).default('cod'),
  addressId: z.number().int().positive().optional(),
  shippingAddress: z
    .object({
      recipientName: z.string().trim().min(2).max(120),
      phone: z.string().trim().min(8).max(20),
      email: z.string().trim().email().max(160).optional().or(z.literal('')),
      line1: z.string().trim().min(3).max(240),
      line2: z.string().trim().max(240).optional(),
      city: z.string().trim().min(2).max(100),
      state: z.string().trim().min(2).max(100),
      stateCode: z.string().trim().max(10).optional(),
      pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit Indian pincode.'),
    })
    .optional(),
  gstin: z
    .string()
    .trim()
    .transform((s) => s.toUpperCase())
    .refine((s) => !s || GSTIN_REGEX.test(s), 'Enter a valid 15-character Indian GSTIN.')
    .optional(),
  companyName: z.string().trim().max(150).optional(),
  notes: z.string().trim().max(500).optional(),
});

router.post(
  '/checkout/place-order',
  requireCheckoutCustomerAuth,
  validate({ body: placeOrderSchema }),
  async (req, res, next) => {
    try {
      const db = getDb();
      const customerId = req.customer.sub;
      const customer = await db.prepare('SELECT id, full_name, email, phone, is_active FROM customers WHERE id = ?')
        .get(customerId);
      if (!customer || customer.is_active !== 1) {
        throw new AppError(401, 'SIGN_IN_REQUIRED', 'Please sign in to place your order.');
      }

      const cart = await db.prepare('SELECT * FROM carts WHERE customer_id = ?').get(customerId);
      if (!cart) {
        throw new AppError(400, 'EMPTY_CART', 'Your bag is empty. Add a piece before checking out.');
      }

      let shippingSnapshot = null;

      if (req.body.addressId) {
        const address = await db.prepare('SELECT * FROM addresses WHERE id = ? AND customer_id = ?')
          .get(req.body.addressId, customerId);
        if (!address) {
          throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Selected delivery address was not found.');
        }
        shippingSnapshot = {
          label: address.label,
          recipientName: address.recipient_name || customer.full_name || 'Customer',
          phone: address.phone || customer.phone || '',
          email: customer.email || '',
          line1: address.line1,
          line2: address.line2 || '',
          city: address.city,
          state: address.state,
          stateCode: address.state_code || null,
          pincode: address.pincode,
        };
      } else if (req.body.shippingAddress) {
        const a = req.body.shippingAddress;
        shippingSnapshot = {
          label: 'Delivery',
          recipientName: a.recipientName || customer.full_name || 'Customer',
          phone: a.phone || customer.phone || '',
          email: a.email || customer.email || '',
          line1: a.line1,
          line2: a.line2 || '',
          city: a.city,
          state: a.state,
          stateCode: a.stateCode || null,
          pincode: a.pincode,
        };
      } else {
        throw new AppError(400, 'ADDRESS_REQUIRED', 'Please enter or select a delivery address.');
      }

      const quote = await buildCheckoutQuote(db, cart, {
        pincode: shippingSnapshot.pincode,
        buyerStateCode: shippingSnapshot.stateCode,
      });

      if (!quote.canProceedToPayment) {
        throw new AppError(
          409,
          'CHECKOUT_BLOCKED',
          quote.blockingReasons[0] || 'Checkout cannot proceed right now.',
          quote.blockingReasons
        );
      }

      const isPaid = req.body.paymentMethod === 'test_online';
      const orderStatus = 'confirmed';
      const paymentStatus = isPaid ? 'captured' : 'pending';
      const orderNumber = generateOrderNumber();
      let createdOrderId = null;

      await runInTransaction(db, async () => {
        const ordIns = await db.prepare(
            `INSERT INTO orders (
               order_number, customer_id, status, shipping_address_json,
               gstin, company_name,
               metal_subtotal_paise, diamond_subtotal_paise, making_subtotal_paise,
               discount_paise, shipping_paise, taxable_amount_paise,
               cgst_paise, sgst_paise, igst_paise, total_paise,
               currency, coupon_code, notes
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', ?, ?)`
          )
          .run(
            orderNumber,
            customerId,
            orderStatus,
            JSON.stringify(shippingSnapshot),
            req.body.gstin || null,
            req.body.companyName || null,
            quote.totals.metalSubtotalPaise ?? 0,
            quote.totals.diamondSubtotalPaise ?? 0,
            quote.totals.makingSubtotalPaise ?? 0,
            quote.totals.discountPaise ?? 0,
            quote.totals.shippingPaise ?? 0,
            quote.totals.taxableAmountPaise ?? quote.totals.finalTotalPaise,
            quote.totals.cgstPaise ?? 0,
            quote.totals.sgstPaise ?? 0,
            quote.totals.igstPaise ?? 0,
            quote.totals.finalTotalPaise,
            cart.coupon_code || null,
            req.body.notes || null
          );

        createdOrderId = Number(ordIns.lastInsertRowid);

        const insertItem = db.prepare(
          `INSERT INTO order_items (order_id, product_id, variant_id, sku, title, metal_purity, ring_size, quantity, unit_breakup_json, line_total_paise)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        );
        const decStock = db.prepare(
          'UPDATE product_variants SET stock_qty = MAX(0, stock_qty - ?) WHERE id = ?'
        );

        for (const item of quote.items) {
          await insertItem.run(
            createdOrderId,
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
          if (item.variantId) {
            await decStock.run(item.quantity, item.variantId);
          }
        }

        await db.prepare(
          `INSERT INTO order_status_history (order_id, status, note)
           VALUES (?, ?, ?)`
        ).run(
          createdOrderId,
          orderStatus,
          isPaid
            ? 'Order confirmed via Test Online Payment (local working mode).'
            : 'Order placed with Cash on Delivery (COD).'
        );

        await db.prepare(
          `INSERT INTO payments (order_id, provider, razorpay_order_id, amount_paise, currency, status)
           VALUES (?, ?, ?, ?, 'INR', ?)`
        ).run(
          createdOrderId,
          req.body.paymentMethod === 'test_online' ? 'test_online' : 'cod',
          `${req.body.paymentMethod.toUpperCase()}-${orderNumber}`,
          quote.totals.finalTotalPaise,
          paymentStatus
        );

        if (cart.coupon_code) {
          await db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = UPPER(?)').run(
            cart.coupon_code
          );
        }

        await db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cart.id);
        await db.prepare('UPDATE carts SET coupon_code = NULL WHERE id = ?').run(cart.id);
      });

      return sendSuccess(
        res,
        {
          orderId: createdOrderId,
          orderNumber,
          customerId,
          status: orderStatus,
          paymentMethod: req.body.paymentMethod,
          paymentStatus: isPaid ? 'paid' : 'pending',
          totalPaise: quote.totals.finalTotalPaise,
          totals: quote.totals,
          items: quote.items,
          shippingAddress: shippingSnapshot,
        },
        undefined,
        201
      );
    } catch (err) {
      next(err);
    }
  }
);

export default router;
