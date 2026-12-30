import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { getDb } from '../../config/db.js';
import { env } from '../../config/env.js';
import { validate } from '../../middleware/validate.js';
import { requireAdminAuth } from '../../middleware/auth.js';
import { otpLimiter } from '../../middleware/rateLimit.js';
import { AppError, sendSuccess } from '../../middleware/errorHandler.js';
import { logAdminAction } from '../../services/auditService.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
});

router.post('/admin/auth/login', otpLimiter, validate({ body: loginSchema }), async (req, res, next) => {
  try {
    if (!env.adminJwtSecret) {
      throw new AppError(
        503,
        'ADMIN_AUTH_NOT_CONFIGURED',
        'ADMIN_JWT_SECRET is not configured in backend/.env.'
      );
    }

    const db = getDb();
    const admin = await db.prepare(
        `SELECT u.id, u.name, u.email, u.password_hash, u.is_active,
                r.name AS role, r.permissions_json
         FROM admin_users u
         JOIN admin_roles r ON r.id = u.role_id
         WHERE LOWER(u.email) = LOWER(?)`
      )
      .get(req.body.email);

    if (!admin || admin.is_active !== 1) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid admin email or password.');
    }

    const ok = await bcrypt.compare(req.body.password, admin.password_hash);
    if (!ok) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid admin email or password.');
    }

    await db.prepare(
      "UPDATE admin_users SET last_login_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
    ).run(admin.id);

    await logAdminAction(db, {
      adminUserId: admin.id,
      action: 'admin.login',
      entityType: 'admin_user',
      entityId: admin.id,
    });

    const token = jwt.sign(
      {
        sub: admin.id,
        scope: 'admin',
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
      env.adminJwtSecret,
      { expiresIn: env.adminJwtExpiresIn }
    );

    return sendSuccess(res, {
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        permissions: JSON.parse(admin.permissions_json || '[]'),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/auth/me', requireAdminAuth, async (req, res, next) => {
  const db = getDb();
  const admin = await db.prepare(
      `SELECT u.id, u.name, u.email, u.last_login_at AS lastLoginAt,
              r.name AS role, r.permissions_json
       FROM admin_users u
       JOIN admin_roles r ON r.id = u.role_id
       WHERE u.id = ? AND u.is_active = 1`
    )
    .get(req.admin.sub);

  if (!admin) {
    return next(new AppError(401, 'ADMIN_NOT_FOUND', 'Admin account not found.'));
  }

  return sendSuccess(res, {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    lastLoginAt: admin.lastLoginAt,
    permissions: JSON.parse(admin.permissions_json || '[]'),
  });
});

export default router;
