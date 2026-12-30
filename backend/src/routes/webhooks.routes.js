import { Router } from 'express';
import { getDb, runInTransaction } from '../config/db.js';
import { AppError, sendSuccess } from '../middleware/errorHandler.js';
import { verifyRazorpayWebhookSignature } from '../services/paymentService.js';

const router = Router();

/**
 * POST /api/v1/webhooks/razorpay
 * Verifies exact HMAC-SHA256 webhook signature over raw body
 * and processes events idempotently using `webhook_events`.
 */
router.post('/webhooks/razorpay', async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const eventId = req.headers['x-razorpay-event-id'] || req.body?.event_id;

    const isValid = verifyRazorpayWebhookSignature({
      rawBody: req.rawBody,
      signatureHeader: signature,
    });

    if (!isValid) {
      throw new AppError(400, 'INVALID_WEBHOOK_SIGNATURE', 'Webhook signature verification failed.');
    }

    const db = getDb();
    const eventType = String(req.body?.event || 'unknown');
    const resolvedEventId = String(eventId || `${eventType}:${Date.now()}`);

    // Idempotency check
    const existing = await db.prepare('SELECT id FROM webhook_events WHERE event_id = ?')
      .get(resolvedEventId);
    if (existing) {
      return sendSuccess(res, { duplicate: true, eventId: resolvedEventId });
    }

    await runInTransaction(db, async () => {
      await db.prepare(
        `INSERT INTO webhook_events (provider, event_id, event_type, payload_json)
         VALUES ('razorpay', ?, ?, ?)`
      ).run(resolvedEventId, eventType, JSON.stringify(req.body));

      const entity = req.body?.payload?.payment?.entity;
      if (entity?.order_id) {
        const payment = await db.prepare('SELECT * FROM payments WHERE razorpay_order_id = ?')
          .get(entity.order_id);

        if (payment) {
          if (eventType === 'payment.captured' && payment.status !== 'captured') {
            await db.prepare(
              `UPDATE payments
               SET razorpay_payment_id = COALESCE(razorpay_payment_id, ?),
                   method = COALESCE(method, ?),
                   status = 'captured',
                   raw_payload_json = ?,
                   updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
               WHERE id = ?`
            ).run(entity.id || null, entity.method || null, JSON.stringify(entity), payment.id);

            await db.prepare(
              `UPDATE orders
               SET status = CASE WHEN status = 'pending_payment' THEN 'confirmed' ELSE status END,
                   updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
               WHERE id = ?`
            ).run(payment.order_id);

            await db.prepare(
              `INSERT INTO order_status_history (order_id, status, note)
               VALUES (?, 'confirmed', 'Confirmed via verified Razorpay webhook.')`
            ).run(payment.order_id);
          } else if (eventType === 'payment.failed' && payment.status !== 'captured') {
            await db.prepare(
              `UPDATE payments
               SET status = 'failed',
                   raw_payload_json = ?,
                   updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
               WHERE id = ?`
            ).run(JSON.stringify(entity), payment.id);
          }
        }
      }
    });

    return sendSuccess(res, { processed: true, eventId: resolvedEventId });
  } catch (err) {
    next(err);
  }
});

export default router;
