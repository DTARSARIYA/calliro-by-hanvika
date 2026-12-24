import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { getDb } from '../config/db.js';
import { env } from '../config/env.js';
import { validate } from '../middleware/validate.js';
import { otpLimiter } from '../middleware/rateLimit.js';
import { requireCustomerAuth } from '../middleware/auth.js';
import { AppError, sendSuccess } from '../middleware/errorHandler.js';
import { requestOtp, verifyOtp } from '../services/otpService.js';

const router = Router();

const requestOtpSchema = z.object({
  channel: z.enum(['email', 'phone']),
  target: z.string().min(5).max(120),
});

const verifyOtpSchema = z.object({
  channel: z.enum(['email', 'phone']),
  target: z.string().min(5).max(120),
  code: z.string().regex(/^[0-9]{6}$/, 'OTP must be a 6-digit code.'),
  fullName: z.string().trim().min(2).max(100).optional(),
});

router.post('/auth/otp/request', otpLimiter, validate({ body: requestOtpSchema }), (req, res, next) => {
  try {
    const db = getDb();
    const result = requestOtp(db, {
      target: req.body.target,
      channel: req.body.channel,
      purpose: 'login',
    });
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

router.post('/auth/otp/verify', otpLimiter, validate({ body: verifyOtpSchema }), (req, res, next) => {
  try {
    if (!env.jwtSecret) {
      throw new AppError(
        503,
        'AUTH_NOT_CONFIGURED',
        'JWT_SECRET is not configured in backend/.env. Cannot issue session token.'
      );
    }

    const db = getDb();
    const { target, channel } = verifyOtp(db, {
      target: req.body.target,
      channel: req.body.channel,
      code: req.body.code,
      purpose: 'login',
    });

    const column = channel === 'email' ? 'email' : 'phone';
    const verifiedCol = channel === 'email' ? 'is_email_verified' : 'is_phone_verified';

    let customer = db.prepare(`SELECT * FROM customers WHERE ${column} = ?`).get(target);
    if (!customer) {
      const insert = db
        .prepare(
          `INSERT INTO customers (full_name, ${column}, ${verifiedCol})
           VALUES (?, ?, 1)`
        )
        .run(req.body.fullName || null, target);
      customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(insert.lastInsertRowid);
    } else {
      db.prepare(
        `UPDATE customers
         SET ${verifiedCol} = 1,
             full_name = COALESCE(full_name, ?),
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      ).run(req.body.fullName || null, customer.id);
      customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(customer.id);
    }

    if (customer.is_active !== 1) {
      throw new AppError(403, 'ACCOUNT_DISABLED', 'Your account has been disabled.');
    }

    const token = jwt.sign(
      {
        sub: customer.id,
        scope: 'customer',
        email: customer.email,
        phone: customer.phone,
      },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    return sendSuccess(res, {
      token,
      customer: {
        id: customer.id,
        fullName: customer.full_name,
        email: customer.email,
        phone: customer.phone,
        isEmailVerified: customer.is_email_verified === 1,
        isPhoneVerified: customer.is_phone_verified === 1,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/logout', (_req, res) => {
  return sendSuccess(res, { loggedOut: true });
});

router.get('/auth/me', requireCustomerAuth, (req, res, next) => {
  const db = getDb();
  const customer = db
    .prepare(
      `SELECT id, full_name AS fullName, email, phone,
              is_email_verified AS isEmailVerified,
              is_phone_verified AS isPhoneVerified,
              created_at AS createdAt
       FROM customers WHERE id = ? AND is_active = 1`
    )
    .get(req.customer.sub);

  if (!customer) {
    return next(new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer account not found.'));
  }

  return sendSuccess(res, {
    ...customer,
    isEmailVerified: customer.isEmailVerified === 1,
    isPhoneVerified: customer.isPhoneVerified === 1,
  });
});

export default router;
