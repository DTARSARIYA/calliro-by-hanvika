import { Router } from 'express';
import { getDb } from '../config/db.js';
import { AppError, sendSuccess } from '../middleware/errorHandler.js';
import { normalizeTarget } from '../services/otpService.js';

const router = Router();

const TRACKING_STAGES = ['confirmed', 'crafting', 'certified', 'shipped', 'delivered'];

/**
 * GET /api/v1/orders/track?orderNumber=...&contact=...
 * Public lookup requires BOTH exact orderNumber AND matching customer email or phone.
 */
router.get('/orders/track', async (req, res, next) => {
  const orderNumber = String(req.query.orderNumber || '').trim().toUpperCase();
  const rawContact = String(req.query.contact || '').trim();

  if (!orderNumber || !rawContact) {
    return next(
      new AppError(400, 'MISSING_LOOKUP_FIELDS', 'Please enter both order number and registered email/phone.')
    );
  }

  const db = getDb();
  const isEmail = rawContact.includes('@');
  const contact = normalizeTarget(rawContact, isEmail ? 'email' : 'phone');

  const order = await db.prepare(
      `SELECT o.id, o.order_number AS orderNumber, o.status, o.created_at AS createdAt,
              c.email, c.phone
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       WHERE UPPER(o.order_number) = ?
         AND (LOWER(COALESCE(c.email, '')) = ? OR COALESCE(c.phone, '') = ?)`
    )
    .get(orderNumber, contact, contact);

  if (!order) {
    return next(
      new AppError(404, 'ORDER_NOT_FOUND', 'No matching order found for those details.')
    );
  }

  const history = await db.prepare(
      `SELECT status, note, created_at AS createdAt
       FROM order_status_history
       WHERE order_id = ?
       ORDER BY id ASC`
    )
    .all(order.id);

  const shipment = await db.prepare(
      `SELECT courier_partner AS courierPartner, awb_tracking_id AS awbTrackingId,
              tracking_url AS trackingUrl, estimated_delivery_date AS estimatedDeliveryDate,
              shipped_at AS shippedAt, delivered_at AS deliveredAt, status
       FROM shipments
       WHERE order_id = ?
       ORDER BY id DESC LIMIT 1`
    )
    .get(order.id);

  return sendSuccess(res, {
    orderNumber: order.orderNumber,
    status: order.status,
    stages: TRACKING_STAGES,
    history,
    shipment: shipment || null,
    createdAt: order.createdAt,
  });
});

export default router;
