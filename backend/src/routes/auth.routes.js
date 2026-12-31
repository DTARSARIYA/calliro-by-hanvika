import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { getDb } from '../config/db.js';
import { env } from '../config/env.js';
import { validate } from '../middleware/validate.js';
import { otpLimiter } from '../middleware/rateLimit.js';
import { requireCustomerAuth } from '../middleware/auth.js';
import { AppError, sendSuccess } from '../middleware/errorHandler.js';
import { mergeGuestCartIntoCustomer } from './cart.routes.js';

const router = Router();

function normalizeIndianPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.').max(100),
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  phone: z.string().trim().min(10, 'Please enter a valid 10-digit Indian mobile number.').max(16),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  password: z.string().min(1, 'Password is required.').max(128),
});

function issueCustomerToken(customer) {
  return jwt.sign(
    {
      sub: customer.id,
      scope: 'customer',
      email: customer.email,
      phone: customer.phone,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function serializeCustomer(customer) {
  return {
    id: customer.id,
    fullName: customer.full_name,
    email: customer.email,
    phone: customer.phone,
    isEmailVerified: customer.is_email_verified === 1,
    isPhoneVerified: customer.is_phone_verified === 1,
  };
}

router.post('/auth/register', otpLimiter, validate({ body: registerSchema }), async (req, res, next) => {
  try {
    if (!env.jwtSecret) {
      throw new AppError(
        503,
        'AUTH_NOT_CONFIGURED',
        'JWT_SECRET is not configured in backend/.env.'
      );
    }

    const email = req.body.email.toLowerCase();
    const phone = normalizeIndianPhone(req.body.phone);
    if (!/^[6-9][0-9]{9}$/.test(phone)) {
      throw new AppError(400, 'INVALID_PHONE', 'Please enter a valid 10-digit Indian mobile number.');
    }

    const db = getDb();
    const existingEmail = await db.prepare('SELECT id FROM customers WHERE LOWER(email) = ?').get(email);
    if (existingEmail) {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists. Please sign in.');
    }

    const existingPhone = await db.prepare('SELECT id FROM customers WHERE phone = ?').get(phone);
    if (existingPhone) {
      throw new AppError(409, 'PHONE_EXISTS', 'An account with this mobile number already exists.');
    }

    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const ins = await db.prepare(
        `INSERT INTO customers (full_name, email, phone, password_hash, is_email_verified, is_phone_verified, is_active)
         VALUES (?, ?, ?, ?, 0, 0, 1)`
      )
      .run(req.body.fullName, email, phone, passwordHash);

    const customer = await db.prepare('SELECT * FROM customers WHERE id = ?').get(ins.lastInsertRowid);
    const guestCartToken = req.headers['x-cart-token'] || req.body?.guestCartToken;
    if (guestCartToken) {
      await mergeGuestCartIntoCustomer(db, guestCartToken, customer.id);
    }
    const token = issueCustomerToken(customer);

    return sendSuccess(res, { token, customer: serializeCustomer(customer) }, undefined, 201);
  } catch (err) {
    next(err);
  }
});

router.post('/auth/login', otpLimiter, validate({ body: loginSchema }), async (req, res, next) => {
  try {
    if (!env.jwtSecret) {
      throw new AppError(
        503,
        'AUTH_NOT_CONFIGURED',
        'JWT_SECRET is not configured in backend/.env.'
      );
    }

    const db = getDb();
    const email = req.body.email.toLowerCase();
    const customer = await db.prepare('SELECT * FROM customers WHERE LOWER(email) = ?').get(email);

    if (!customer || !customer.password_hash) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    if (customer.is_active !== 1) {
      throw new AppError(403, 'ACCOUNT_DISABLED', 'Your account has been disabled.');
    }

    const ok = await bcrypt.compare(req.body.password, customer.password_hash);
    if (!ok) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const guestCartToken = req.headers['x-cart-token'] || req.body?.guestCartToken;
    if (guestCartToken) {
      await mergeGuestCartIntoCustomer(db, guestCartToken, customer.id);
    }

    const token = issueCustomerToken(customer);
    return sendSuccess(res, { token, customer: serializeCustomer(customer) });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/logout', async (_req, res) => {
  return sendSuccess(res, { loggedOut: true });
});

router.get('/auth/me', requireCustomerAuth, async (req, res, next) => {
  const db = getDb();
  const customer = await db.prepare(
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
