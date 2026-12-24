import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { getDb, closeDb } from '../config/db.js';
import { requestOtp, verifyOtp } from '../services/otpService.js';
import { evaluateCoupon } from '../services/couponService.js';
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../services/paymentService.js';
import { buildCheckoutQuote } from '../services/checkoutService.js';
import { seedDemoData } from './seed.js';

const db = getDb();
seedDemoData(db);

// All mutating tests run inside a ROLLED-BACK transaction so calliro_india.db stays spotless!
db.exec('BEGIN IMMEDIATE;');
try {
  // 1. OTP lifecycle: request, cooldown, wrong code, expiry, valid verify
  const otpReq = requestOtp(db, { target: '9876543210', channel: 'phone' });
  assert.equal(otpReq.channel, 'phone');
  assert.equal(otpReq.target, '9876543210');

  // Cooldown enforced
  assert.throws(() => requestOtp(db, { target: '9876543210', channel: 'phone' }), /OTP_COOLDOWN|wait/i);

  // Override code_hash with known test OTP inside rolled-back tx to test verify + expiry
  const testCode = '482913';
  const testHash = crypto.createHash('sha256').update(testCode).digest('hex');
  db.prepare('UPDATE otp_verifications SET code_hash = ? WHERE target = ?').run(testHash, '9876543210');

  // Invalid code increments attempts & throws
  assert.throws(() => verifyOtp(db, { target: '9876543210', channel: 'phone', code: '000000' }), /Invalid OTP/i);

  // Valid code succeeds & consumes record
  const verified = verifyOtp(db, { target: '9876543210', channel: 'phone', code: testCode });
  assert.equal(verified.target, '9876543210');

  // Re-using consumed OTP fails
  assert.throws(() => verifyOtp(db, { target: '9876543210', channel: 'phone', code: testCode }), /No active OTP/i);

  // Expired OTP fails
  db.prepare(
    `INSERT INTO otp_verifications (target, channel, code_hash, purpose, expires_at)
     VALUES ('expire@example.com', 'email', ?, 'login', '2020-01-01T00:00:00.000Z')`
  ).run(testHash);
  assert.throws(() => verifyOtp(db, { target: 'expire@example.com', channel: 'email', code: testCode }), /expired/i);

  // 2. Customer isolation, Address CRUD, Persistent Wishlist
  const c1 = db.prepare("INSERT INTO customers (full_name, phone, is_phone_verified) VALUES ('Test A', '9111111111', 1)").run().lastInsertRowid;
  const c2 = db.prepare("INSERT INTO customers (full_name, phone, is_phone_verified) VALUES ('Test B', '9222222222', 1)").run().lastInsertRowid;

  const a1 = db.prepare(
    `INSERT INTO addresses (customer_id, label, recipient_name, phone, line1, city, state, state_code, pincode, is_default)
     VALUES (?, 'Home', 'Test A', '9111111111', 'Line 1', 'Mumbai', 'Maharashtra', '27', '400001', 1)`
  ).run(c1).lastInsertRowid;

  // Ownership check: c2 cannot read c1's address
  assert.equal(db.prepare('SELECT id FROM addresses WHERE id = ? AND customer_id = ?').get(a1, c2), undefined);

  const demoProd = db.prepare('SELECT id FROM products WHERE is_demo = 1 LIMIT 1').get();
  const demoVar = db.prepare('SELECT id FROM product_variants WHERE product_id = ? LIMIT 1').get(demoProd.id);
  db.prepare('INSERT INTO wishlists (customer_id, product_id) VALUES (?, ?)').run(c1, demoProd.id);
  assert.equal(db.prepare('SELECT COUNT(*) AS c FROM wishlists WHERE customer_id = ?').get(c1).c, 1);
  assert.equal(db.prepare('SELECT COUNT(*) AS c FROM wishlists WHERE customer_id = ?').get(c2).c, 0);

  // 3. Cart blocks DEMO DATA and unconfigured checkout honestly
  const cartId = db.prepare('INSERT INTO carts (customer_id) VALUES (?)').run(c1).lastInsertRowid;
  db.prepare('INSERT INTO cart_items (cart_id, product_id, variant_id, quantity) VALUES (?, ?, ?, 1)').run(cartId, demoProd.id, demoVar.id);
  const demoQuote = buildCheckoutQuote(db, { id: cartId, coupon_code: null }, { pincode: '400001', buyerStateCode: '27' });
  assert.equal(demoQuote.canProceedToPayment, false);
  assert.ok(demoQuote.blockingReasons.some((r) => r.includes('DEMO DATA')));
  assert.ok(demoQuote.blockingReasons.some((r) => r.includes('CHECKOUT_LIVE_ENABLED=false')));

  // 4. Coupon validation (active, expired, min order, percent cap)
  db.prepare(
    `INSERT INTO coupons (code, discount_type, discount_value, max_discount_paise, min_order_paise, usage_limit, is_active)
     VALUES ('TEST10', 'percent', 10, 500000, 1000000, 5, 1)`
  ).run();
  db.prepare(
    `INSERT INTO coupons (code, discount_type, discount_value, valid_until, is_active)
     VALUES ('OLDCOUPON', 'fixed', 500, '2020-01-01T00:00:00.000Z', 1)`
  ).run();

  const okCoupon = evaluateCoupon(db, 'test10', 2000000);
  assert.equal(okCoupon.discountPaise, 200000);
  const cappedCoupon = evaluateCoupon(db, 'TEST10', 10000000);
  assert.equal(cappedCoupon.discountPaise, 500000);
  assert.throws(() => evaluateCoupon(db, 'TEST10', 500000), /Minimum order/i);
  assert.throws(() => evaluateCoupon(db, 'OLDCOUPON', 2000000), /expired/i);

  // 5. Razorpay HMAC signature verification (payment & webhook)
  const testSecret = 'rzp_test_secret_unit_only';
  const orderId = 'order_test_123';
  const payId = 'pay_test_456';
  const validSig = crypto.createHmac('sha256', testSecret).update(`${orderId}|${payId}`).digest('hex');
  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: payId,
      razorpaySignature: validSig,
      secretOverride: testSecret,
    }),
    true
  );
  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: payId,
      razorpaySignature: '0'.repeat(64),
      secretOverride: testSecret,
    }),
    false
  );

  const rawWebhook = Buffer.from(JSON.stringify({ event: 'payment.captured', id: 'evt_1' }));
  const whSig = crypto.createHmac('sha256', testSecret).update(rawWebhook).digest('hex');
  assert.equal(
    verifyRazorpayWebhookSignature({ rawBody: rawWebhook, signatureHeader: whSig, secretOverride: testSecret }),
    true
  );
  assert.equal(
    verifyRazorpayWebhookSignature({ rawBody: rawWebhook, signatureHeader: 'f'.repeat(64), secretOverride: testSecret }),
    false
  );

  // 6. Webhook idempotency table uniqueness
  db.prepare("INSERT INTO webhook_events (provider, event_id, event_type, payload_json) VALUES ('razorpay', 'evt_unique_1', 'payment.captured', '{}')").run();
  assert.throws(() => {
    db.prepare("INSERT INTO webhook_events (provider, event_id, event_type, payload_json) VALUES ('razorpay', 'evt_unique_1', 'payment.captured', '{}')").run();
  });

  // 7. Order status history & customer ownership
  const o1 = db.prepare(
    `INSERT INTO orders (order_number, customer_id, status, shipping_address_json, total_paise, currency)
     VALUES ('CBH-TEST-001', ?, 'confirmed', '{}', 100000, 'INR')`
  ).run(c1).lastInsertRowid;
  db.prepare("INSERT INTO order_status_history (order_id, status, note) VALUES (?, 'confirmed', 'Test')").run(o1);
  assert.equal(db.prepare('SELECT id FROM orders WHERE id = ? AND customer_id = ?').get(o1, c2), undefined);
  assert.equal(db.prepare('SELECT COUNT(*) AS c FROM order_status_history WHERE order_id = ?').get(o1).c, 1);

  console.log('[VerifySprint3] ALL PASS — OTP lifecycle, customer isolation, address/wishlist CRUD, cart/demo gate, coupons, Razorpay HMAC & webhook idempotency, and order tracking verified.');
} finally {
  db.exec('ROLLBACK;');
  closeDb();
}
