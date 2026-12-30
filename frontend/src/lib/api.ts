import type { ApiEnvelope } from '@/types';

const configuredApiUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();

if (import.meta.env.PROD && !configuredApiUrl) {
  console.warn(
    '[Calliro API] VITE_API_URL is not set in this production build. Falling back to http://localhost:5000/api/v1.'
  );
}

export const API_BASE = (configuredApiUrl || 'http://localhost:5000/api/v1').replace(/\/+$/, '');

export const API_ORIGIN = API_BASE.replace(/\/api\/v1$/, '');

const LOCAL_UPLOADS_RE = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/uploads\/.+)$/i;

/**
 * Resolves backend-hosted `/uploads/...` URLs (including legacy localhost URLs
 * stored in SQLite) to the configured Render/backend `API_ORIGIN`, while leaving
 * Vercel static assets (`/images/...`, `/videos/...`), external HTTPS URLs, and
 * `data:` / `blob:` URLs untouched.
 */
export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/uploads/')) {
    return `${API_ORIGIN}${trimmed}`;
  }
  const localMatch = LOCAL_UPLOADS_RE.exec(trimmed);
  if (localMatch) {
    return `${API_ORIGIN}${localMatch[1]}`;
  }
  return trimmed;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiEnvelope<T>> {
  const url = `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    cache: 'no-store',
  });

  const json = (await res.json()) as ApiEnvelope<T>;
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message || `API request failed (${res.status})`);
  }
  return json;
}
