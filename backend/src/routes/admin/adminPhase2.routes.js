import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../../config/db.js';
import { requireAdminAuth, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { AppError, sendSuccess } from '../../middleware/errorHandler.js';
import { logAdminAction } from '../../services/auditService.js';

const router = Router();
router.use('/admin', requireAdminAuth);

// --- Appointments (IN-06) ---
router.get('/admin/appointments', requireRole('super_admin', 'order_manager', 'support'), async (_req, res) => {
  const db = getDb();
  let rows;
  try {
    rows = await db
      .prepare(
        `SELECT id, reference_code AS referenceCode, appointment_type AS appointmentType,
                full_name AS fullName, phone, email, preferred_date AS preferredDate,
                preferred_slot AS preferredSlot, location_label AS locationLabel,
                topic, notes, status, meeting_link AS meetingLink, admin_note AS adminNote,
                created_at AS createdAt, updated_at AS updatedAt
         FROM appointments ORDER BY id DESC`
      )
      .all();
  } catch {
    rows = await db
      .prepare(
        `SELECT id, reference_code AS referenceCode, appointment_type AS appointmentType,
                full_name AS fullName, phone, email, preferred_date AS preferredDate,
                preferred_slot AS preferredSlot, location_label AS locationLabel,
                topic, notes, status, meeting_link AS meetingLink, NULL AS adminNote,
                created_at AS createdAt, updated_at AS updatedAt
         FROM appointments ORDER BY id DESC`
      )
      .all();
  }
  return sendSuccess(res, rows, { total: rows.length });
});

router.patch(
  '/admin/appointments/:id',
  requireRole('super_admin', 'order_manager', 'support'),
  validate({
    body: z.object({
      status: z.enum(['requested', 'confirmed', 'completed', 'cancelled']),
      meetingLink: z.string().trim().max(400).optional().nullable(),
      adminNote: z.string().trim().max(600).optional().nullable(),
    }),
  }),
  async (req, res, next) => {
    const db = getDb();
    const id = Number(req.params.id);
    let upd;
    try {
      upd = await db
        .prepare(
          `UPDATE appointments
           SET status = ?, meeting_link = ?, admin_note = ?, updated_by_admin_id = ?,
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ?`
        )
        .run(
          req.body.status,
          req.body.meetingLink || null,
          req.body.adminNote || null,
          req.admin.sub,
          id
        );
    } catch {
      upd = await db
        .prepare(
          `UPDATE appointments
           SET status = ?, meeting_link = ?, updated_by_admin_id = ?,
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ?`
        )
        .run(req.body.status, req.body.meetingLink || null, req.admin.sub, id);
    }
    if (upd.changes === 0) return next(new AppError(404, 'APPOINTMENT_NOT_FOUND', 'Appointment not found.'));
    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'appointment.update', entityType: 'appointment', entityId: id, meta: req.body });
    return sendSuccess(res, { id, ...req.body });
  }
);

// --- Custom Ring Requests (IN-07) ---
router.get('/admin/custom-rings', requireRole('super_admin', 'catalog_manager', 'order_manager', 'support'), async (_req, res) => {
  const db = getDb();
  const rows = await db.prepare(
      `SELECT id, reference_code AS referenceCode, contact_name AS contactName,
              contact_phone AS contactPhone, setting_style AS settingStyle,
              metal_type AS metalType, metal_purity AS metalPurity,
              diamond_shape AS diamondShape, diamond_carat AS diamondCarat,
              ring_size AS ringSize, engraving_text AS engravingText,
              status, estimated_price_paise AS estimatedPricePaise, created_at AS createdAt
       FROM custom_ring_builds ORDER BY id DESC`
    )
    .all();
  return sendSuccess(res, rows, { total: rows.length });
});

router.patch(
  '/admin/custom-rings/:id',
  requireRole('super_admin', 'catalog_manager', 'order_manager'),
  validate({
    body: z.object({
      status: z.enum(['draft', 'submitted', 'quoted', 'approved', 'cancelled']),
      estimatedPricePaise: z.number().int().nonnegative().optional().nullable(),
    }),
  }),
  async (req, res, next) => {
    const db = getDb();
    const id = Number(req.params.id);
    const upd = await db.prepare(
        `UPDATE custom_ring_builds
         SET status = ?, estimated_price_paise = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      )
      .run(req.body.status, req.body.estimatedPricePaise ?? null, id);
    if (upd.changes === 0) return next(new AppError(404, 'CUSTOM_RING_NOT_FOUND', 'Custom ring request not found.'));
    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'custom_ring.update', entityType: 'custom_ring_build', entityId: id, meta: req.body });
    return sendSuccess(res, { id, ...req.body });
  }
);

// --- Digital Certificate Vault Admin (IN-08) ---
router.get('/admin/certificates', requireRole('super_admin', 'catalog_manager', 'order_manager'), async (_req, res) => {
  const db = getDb();
  const rows = await db.prepare(
      `SELECT id, qr_token AS qrToken, cert_lab AS certLab, cert_number AS certNumber,
              cert_pdf_url AS certPdfUrl, bis_hallmark_code AS bisHallmarkCode,
              verification_status AS verificationStatus, verified_at AS verifiedAt
       FROM digital_certificates ORDER BY id DESC`
    )
    .all();
  return sendSuccess(res, rows, { total: rows.length });
});

router.post(
  '/admin/certificates',
  requireRole('super_admin', 'catalog_manager'),
  validate({
    body: z.object({
      customerId: z.number().int().positive().optional().nullable(),
      orderId: z.number().int().positive().optional().nullable(),
      productId: z.number().int().positive().optional().nullable(),
      certLab: z.enum(['IGI', 'SGL']),
      certNumber: z.string().trim().min(3).max(80),
      certPdfUrl: z.string().trim().max(500).optional().nullable(),
      bisHallmarkCode: z.string().trim().max(60).optional().nullable(),
    }),
  }),
  async (req, res, next) => {
    try {
      const db = getDb();
      const b = req.body;
      const qrToken = `CBH-CERT-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
      const ins = await db.prepare(
          `INSERT INTO digital_certificates (
             qr_token, customer_id, order_id, product_id, cert_lab, cert_number,
             cert_pdf_url, bis_hallmark_code, verification_status
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending_verification')`
        )
        .run(
          qrToken, b.customerId ?? null, b.orderId ?? null, b.productId ?? null,
          b.certLab, b.certNumber, b.certPdfUrl || null, b.bisHallmarkCode || null
        );
      await logAdminAction(db, { adminUserId: req.admin.sub, action: 'certificate.create', entityType: 'digital_certificate', entityId: ins.lastInsertRowid, meta: { certNumber: b.certNumber } });
      return sendSuccess(res, { id: ins.lastInsertRowid, qrToken, verificationStatus: 'pending_verification' }, undefined, 201);
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        return next(new AppError(409, 'DUPLICATE_CERT', 'Certificate number already exists.'));
      }
      next(err);
    }
  }
);

router.patch(
  '/admin/certificates/:id',
  requireRole('super_admin'),
  validate({ body: z.object({ verificationStatus: z.enum(['pending_verification', 'verified', 'revoked']) }) }),
  async (req, res, next) => {
    const db = getDb();
    const id = Number(req.params.id);
    const upd = await db.prepare(
        `UPDATE digital_certificates
         SET verification_status = ?,
             verified_by_admin_id = CASE WHEN ? = 'verified' THEN ? ELSE verified_by_admin_id END,
             verified_at = CASE WHEN ? = 'verified' THEN strftime('%Y-%m-%dT%H:%M:%fZ', 'now') ELSE verified_at END,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      )
      .run(req.body.verificationStatus, req.body.verificationStatus, req.admin.sub, req.body.verificationStatus, id);
    if (upd.changes === 0) return next(new AppError(404, 'CERTIFICATE_NOT_FOUND', 'Certificate not found.'));
    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'certificate.verify', entityType: 'digital_certificate', entityId: id, meta: req.body });
    return sendSuccess(res, { id, ...req.body });
  }
);

// --- Complete Stage 2 Admin Gaps: CMS update/delete, Coupons update/delete, Settings update, Customer status ---
router.put(
  '/admin/cms/sections/:id',
  requireRole('super_admin', 'catalog_manager'),
  validate({
    body: z.object({
      title: z.string().trim().max(160).optional().nullable(),
      subtitle: z.string().trim().max(320).optional().nullable(),
      mediaUrl: z.string().trim().max(500).optional().nullable(),
      ctaLabel: z.string().trim().max(60).optional().nullable(),
      ctaHref: z.string().trim().max(240).optional().nullable(),
      displayOrder: z.number().int().min(0),
      isActive: z.boolean(),
    }),
  }),
  async (req, res, next) => {
    const db = getDb();
    const id = Number(req.params.id);
    const b = req.body;
    const upd = await db.prepare(
        `UPDATE cms_sections
         SET title = ?, subtitle = ?, media_url = ?, cta_label = ?, cta_href = ?,
             display_order = ?, is_active = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      )
      .run(b.title || null, b.subtitle || null, b.mediaUrl || null, b.ctaLabel || null, b.ctaHref || null, b.displayOrder, b.isActive ? 1 : 0, id);
    if (upd.changes === 0) return next(new AppError(404, 'CMS_NOT_FOUND', 'CMS section not found.'));
    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms.update', entityType: 'cms_section', entityId: id, meta: { isActive: b.isActive } });
    return sendSuccess(res, { id, ...b });
  }
);

router.delete('/admin/cms/sections/:id', requireRole('super_admin'), async (req, res, next) => {
  const db = getDb();
  const id = Number(req.params.id);
  const del = await db.prepare('DELETE FROM cms_sections WHERE id = ?').run(id);
  if (del.changes === 0) return next(new AppError(404, 'CMS_NOT_FOUND', 'CMS section not found.'));
  await logAdminAction(db, { adminUserId: req.admin.sub, action: 'cms.delete', entityType: 'cms_section', entityId: id });
  return sendSuccess(res, { deleted: true });
});

router.put(
  '/admin/coupons/:id',
  requireRole('super_admin'),
  validate({ body: z.object({ isActive: z.boolean() }) }),
  async (req, res, next) => {
    const db = getDb();
    const id = Number(req.params.id);
    const upd = await db.prepare("UPDATE coupons SET is_active = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?")
      .run(req.body.isActive ? 1 : 0, id);
    if (upd.changes === 0) return next(new AppError(404, 'COUPON_NOT_FOUND', 'Coupon not found.'));
    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'coupon.toggle', entityType: 'coupon', entityId: id, meta: req.body });
    return sendSuccess(res, { id, isActive: req.body.isActive });
  }
);

router.put(
  '/admin/settings/:key',
  requireRole('super_admin'),
  validate({
    body: z.object({
      value: z.unknown(),
      approvalStatus: z.enum(['Pending Client Approval', 'Approved']),
    }),
  }),
  async (req, res, next) => {
    const db = getDb();
    const key = req.params.key;
    const upd = await db.prepare(
        `UPDATE store_settings
         SET value_json = ?, approval_status = ?, updated_by = ?,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE key = ?`
      )
      .run(req.body.value === null ? null : JSON.stringify(req.body.value), req.body.approvalStatus, req.admin.sub, key);
    if (upd.changes === 0) return next(new AppError(404, 'SETTING_NOT_FOUND', 'Setting not found.'));
    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'setting.update', entityType: 'store_setting', entityId: key, meta: { approvalStatus: req.body.approvalStatus } });
    return sendSuccess(res, { key, ...req.body });
  }
);

router.patch(
  '/admin/customers/:id/status',
  requireRole('super_admin'),
  validate({ body: z.object({ isActive: z.boolean() }) }),
  async (req, res, next) => {
    const db = getDb();
    const id = Number(req.params.id);
    const upd = await db.prepare("UPDATE customers SET is_active = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?")
      .run(req.body.isActive ? 1 : 0, id);
    if (upd.changes === 0) return next(new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.'));
    await logAdminAction(db, { adminUserId: req.admin.sub, action: 'customer.status', entityType: 'customer', entityId: id, meta: req.body });
    return sendSuccess(res, { id, isActive: req.body.isActive });
  }
);

router.get('/admin/orders/:id', requireRole('super_admin', 'order_manager', 'support'), async (req, res, next) => {
  const db = getDb();
  const order = await db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(req.params.id));
  if (!order) return next(new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.'));
  const items = await db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  const history = await db.prepare('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY id ASC').all(order.id);
  const shipment = await db.prepare('SELECT * FROM shipments WHERE order_id = ? ORDER BY id DESC LIMIT 1').get(order.id);
  const giftOptions = await db.prepare('SELECT * FROM order_gift_options WHERE order_id = ?').get(order.id);
  return sendSuccess(res, { order, items, history, shipment: shipment || null, giftOptions: giftOptions || null });
});

export default router;
