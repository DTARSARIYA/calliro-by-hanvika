import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

const OTP_EXPIRY_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_SECONDS = 60;

export function normalizeTarget(target, channel) {
  const raw = String(target || '').trim();
  if (channel === 'email') {
    return raw.toLowerCase();
  }
  // Normalize Indian phone numbers to 10-digit string (strips +91 / spaces / dashes)
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

export function isValidTarget(normalized, channel) {
  if (channel === 'email') {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
  }
  return /^[6-9][0-9]{9}$/.test(normalized);
}

function hashOtp(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 999999));
}

export async function requestOtp(db, { target, channel, purpose = 'login' }) {
  const normalized = normalizeTarget(target, channel);
  if (!isValidTarget(normalized, channel)) {
    throw new AppError(
      400,
      'INVALID_CONTACT',
      channel === 'email'
        ? 'Please enter a valid email address.'
        : 'Please enter a valid 10-digit Indian mobile number.'
    );
  }

  // Enforce resend cooldown
  const latest = await db
    .prepare(
      `SELECT created_at FROM otp_verifications
       WHERE target = ? AND channel = ? AND purpose = ?
       ORDER BY id DESC LIMIT 1`
    )
    .get(normalized, channel, purpose);

  if (latest) {
    const elapsedMs = Date.now() - Date.parse(latest.created_at);
    const cooldownMs = OTP_RESEND_COOLDOWN_SECONDS * 1000;
    if (elapsedMs < cooldownMs) {
      const waitSec = Math.ceil((cooldownMs - elapsedMs) / 1000);
      throw new AppError(
        429,
        'OTP_COOLDOWN',
        `Please wait ${waitSec} seconds before requesting another OTP.`
      );
    }
  }

  // In production, refuse to use the local dev console adapter
  if (env.isProduction && env.otp.provider === 'local_dev_console') {
    throw new AppError(
      503,
      'OTP_PROVIDER_NOT_CONFIGURED',
      'SMS/Email OTP provider is not configured for production.'
    );
  }

  const code = generateSixDigitOtp();
  const codeHash = hashOtp(code);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000).toISOString();

  await db.prepare(
    `INSERT INTO otp_verifications (target, channel, code_hash, purpose, expires_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(normalized, channel, codeHash, purpose, expiresAt);

  // Strictly local development console adapter — NEVER logs OTPs in production
  if (!env.isProduction && env.otp.provider === 'local_dev_console') {
    console.log(`[OTP LOCAL DEV ADAPTER] channel=${channel} target=${normalized} code=${code} expires=${expiresAt}`);
  }

  return {
    target: normalized,
    channel,
    expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
    resendCooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    provider: env.otp.provider,
    adapterNotice:
      env.otp.provider === 'local_dev_console'
        ? 'Local development OTP adapter active. Check backend server console for the code.'
        : null,
  };
}

export async function verifyOtp(db, { target, channel, code, purpose = 'login' }) {
  const normalized = normalizeTarget(target, channel);
  if (!isValidTarget(normalized, channel)) {
    throw new AppError(400, 'INVALID_CONTACT', 'Invalid email or phone number.');
  }

  const record = await db
    .prepare(
      `SELECT * FROM otp_verifications
       WHERE target = ? AND channel = ? AND purpose = ? AND consumed_at IS NULL
       ORDER BY id DESC LIMIT 1`
    )
    .get(normalized, channel, purpose);

  if (!record) {
    throw new AppError(400, 'OTP_NOT_FOUND', 'No active OTP found. Please request a new code.');
  }

  if (Date.parse(record.expires_at) < Date.now()) {
    throw new AppError(400, 'OTP_EXPIRED', 'OTP has expired. Please request a new code.');
  }

  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    throw new AppError(
      429,
      'OTP_MAX_ATTEMPTS',
      'Maximum verification attempts reached. Please request a new OTP.'
    );
  }

  const incomingHash = hashOtp(String(code || '').trim());
  const matches = crypto.timingSafeEqual(
    Buffer.from(incomingHash, 'hex'),
    Buffer.from(record.code_hash, 'hex')
  );

  if (!matches) {
    await db.prepare('UPDATE otp_verifications SET attempts = attempts + 1 WHERE id = ?').run(record.id);
    throw new AppError(400, 'OTP_INVALID', 'Invalid OTP code.');
  }

  await db.prepare(
    "UPDATE otp_verifications SET consumed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
  ).run(record.id);

  return { target: normalized, channel };
}
