import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

let configured = false;

export function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
  );
}

function ensureConfigured() {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary environment variables are not configured.');
  }
  if (!configured) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
      secure: true,
    });
    configured = true;
  }
}

/**
 * Extracts `{ publicId, resourceType }` from a Cloudinary `secure_url`.
 * Returns `null` for local `/uploads/...` or non-Cloudinary URLs.
 */
export function extractCloudinaryPublicId(urlOrId, fallbackResourceType = 'image') {
  if (!urlOrId || typeof urlOrId !== 'string') return null;
  const trimmed = urlOrId.trim();
  if (!trimmed) return null;

  // Skip local or non-Cloudinary absolute URLs
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/images/') || trimmed.startsWith('/videos/')) {
    return null;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    if (!/^https?:\/\/res\.cloudinary\.com\//i.test(trimmed)) return null;
    try {
      const parsed = new URL(trimmed);
      // Format: /<cloud_name>/<resource_type>/upload/(v12345/)?<public_id>.<ext>
      const m = /^\/[^/]+\/(image|video|raw)\/upload\/(?:v\d+\/)?(.+?)(?:\.[^./?]+)?$/i.exec(
        parsed.pathname
      );
      if (!m) return null;
      return {
        resourceType: m[1].toLowerCase(),
        publicId: decodeURIComponent(m[2]),
      };
    } catch {
      return null;
    }
  }

  return {
    resourceType: fallbackResourceType,
    publicId: trimmed,
  };
}

/**
 * Uploads a validated base64 data URL (image or video) to Cloudinary.
 */
export async function uploadDataUrlToCloudinary(
  dataUrl,
  { folder = 'calliro/media', publicId, resourceType = 'auto' } = {}
) {
  ensureConfigured();

  const options = {
    folder,
    resource_type: resourceType || 'auto',
    use_filename: false,
    unique_filename: true,
    overwrite: false,
  };
  if (publicId) {
    options.public_id = publicId;
  }

  try {
    const result = await cloudinary.uploader.upload(dataUrl, options);
    return {
      url: result.secure_url,
      publicId: result.public_id,
      resourceType: result.resource_type,
      bytes: result.bytes,
      width: result.width,
      height: result.height,
      format: result.format,
      duration: result.duration,
    };
  } catch (err) {
    const message =
      err?.error?.message || err?.message || 'Cloudinary rejected the uploaded file.';
    const wrapped = new Error(`Cloudinary upload failed: ${message}`);
    wrapped.statusCode = err?.http_code && err.http_code >= 400 && err.http_code < 600 ? err.http_code : 502;
    throw wrapped;
  }
}

/**
 * Safely deletes a Cloudinary asset by publicId or `res.cloudinary.com` URL.
 * Never throws when given a legacy local `/uploads/...` path or when unconfigured.
 */
export async function deleteFromCloudinary(publicIdOrUrl, resourceType = 'image') {
  if (!isCloudinaryConfigured()) return { skipped: true };
  const extracted = extractCloudinaryPublicId(publicIdOrUrl, resourceType);
  if (!extracted) return { skipped: true };

  try {
    ensureConfigured();
    return await cloudinary.uploader.destroy(extracted.publicId, {
      resource_type: extracted.resourceType || resourceType || 'image',
      invalidate: true,
    });
  } catch {
    return { deleted: false };
  }
}
