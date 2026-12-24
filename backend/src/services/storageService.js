import crypto from 'node:crypto';
import path from 'node:path';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const ALLOWED_PDF_MIME = new Set(['application/pdf']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Storage Adapter (Cloudflare R2 / AWS S3).
 *
 * Strictly validates file MIME types, extensions, and byte sizes.
 * Does NOT pretend cloud uploads succeed when S3/R2 credentials are missing.
 */
export function getStorageStatus() {
  return {
    provider: env.storage.provider,
    configured: env.storage.isConfigured,
    allowedImageMimeTypes: [...ALLOWED_IMAGE_MIME],
    allowedPdfMimeTypes: [...ALLOWED_PDF_MIME],
    maxImageBytes: MAX_IMAGE_BYTES,
    maxPdfBytes: MAX_PDF_BYTES,
    requiredEnvVars: [
      'STORAGE_PROVIDER',
      'S3_ENDPOINT',
      'S3_REGION',
      'S3_BUCKET',
      'S3_ACCESS_KEY_ID',
      'S3_SECRET_ACCESS_KEY',
      'S3_PUBLIC_BASE_URL',
    ],
  };
}

export function validateUploadMetadata({ kind = 'image', mimeType, sizeBytes, originalFilename }) {
  const allowedSet = kind === 'pdf' ? ALLOWED_PDF_MIME : ALLOWED_IMAGE_MIME;
  const maxBytes = kind === 'pdf' ? MAX_PDF_BYTES : MAX_IMAGE_BYTES;

  if (!allowedSet.has(String(mimeType || '').toLowerCase())) {
    throw new AppError(
      400,
      'INVALID_FILE_TYPE',
      `Unsupported ${kind} MIME type "${mimeType}". Allowed: ${[...allowedSet].join(', ')}.`
    );
  }

  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > maxBytes) {
    throw new AppError(
      400,
      'INVALID_FILE_SIZE',
      `File size must be between 1 byte and ${Math.round(maxBytes / (1024 * 1024))} MB.`
    );
  }

  const ext = path.extname(String(originalFilename || '')).toLowerCase().replace(/[^a-z0-9.]/g, '');
  const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  return { safeName, kind, mimeType, sizeBytes };
}

export function assertCloudStorageConfigured() {
  if (!env.storage.isConfigured) {
    throw new AppError(
      503,
      'STORAGE_NOT_CONFIGURED',
      'Cloud Object Storage (S3/R2) credentials are not configured yet. Configure S3_BUCKET, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY in backend/.env.'
    );
  }
}
