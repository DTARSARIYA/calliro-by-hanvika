import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Razorpay Sandbox Adapter (India — INR only).
 *
 * Security Rules:
 * - Never exposes RAZORPAY_KEY_SECRET or RAZORPAY_WEBHOOK_SECRET.
 * - Never simulates successful real payments.
 * - Refuses to enable live mode unless explicitly approved & configured.
 */

export async function createRazorpayOrder({ amountPaise, receipt, notes = {} }) {
  if (!env.razorpay.isConfigured) {
    throw new AppError(
      503,
      'RAZORPAY_NOT_CONFIGURED',
      'Razorpay sandbox credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env.'
    );
  }

  if (env.razorpay.mode !== 'sandbox' && !env.checkoutLiveEnabled) {
    throw new AppError(
      403,
      'LIVE_PAYMENTS_DISABLED',
      'Live payments are disabled. Keep RAZORPAY_MODE=sandbox until client approval.'
    );
  }

  const authHeader =
    'Basic ' +
    Buffer.from(`${env.razorpay.keyId}:${env.razorpay.keySecret}`).toString('base64');

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: Math.round(amountPaise),
      currency: 'INR',
      receipt,
      notes,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new AppError(
      502,
      'RAZORPAY_ORDER_FAILED',
      `Razorpay sandbox order creation failed (${response.status}).`,
      env.isProduction ? undefined : errText
    );
  }

  const order = await response.json();
  return {
    razorpayOrderId: order.id,
    amountPaise: order.amount,
    currency: order.currency,
    keyId: env.razorpay.keyId, // Public key only — NEVER keySecret
    mode: env.razorpay.mode,
  };
}

export function verifyRazorpayPaymentSignature({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  secretOverride = null,
}) {
  const secret = secretOverride ?? env.razorpay.keySecret;
  if (!secret) {
    throw new AppError(
      503,
      'RAZORPAY_NOT_CONFIGURED',
      'Razorpay secret is not configured for signature verification.'
    );
  }

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, 'hex'),
      Buffer.from(String(razorpaySignature), 'hex')
    );
  } catch {
    return false;
  }
}

export function verifyRazorpayWebhookSignature({
  rawBody,
  signatureHeader,
  secretOverride = null,
}) {
  const secret = secretOverride ?? env.razorpay.webhookSecret;
  if (!secret) {
    throw new AppError(
      503,
      'RAZORPAY_WEBHOOK_NOT_CONFIGURED',
      'Razorpay webhook secret is not configured.'
    );
  }

  if (!rawBody || !signatureHeader) {
    return false;
  }

  const payloadBuffer = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody));
  const expected = crypto.createHmac('sha256', secret).update(payloadBuffer).digest('hex');

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, 'hex'),
      Buffer.from(String(signatureHeader), 'hex')
    );
  } catch {
    return false;
  }
}
