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

const SWR_PREFIX = 'calliro_swr_v1:';
const SWR_TTL_MS = 5 * 60 * 1000; // 5 minutes
const CACHEABLE_PATH_RE = /^\/(?:cms\/(?:bootstrap|home|theme-template\/|pages|faqs|looks|blog)|products|categories)/i;
const SKIP_CACHE_PATH_RE = /^\/(?:admin|auth|account|cart|checkout|orders)/i;

function canUseSwrCache(path: string, options: RequestInit): boolean {
  if (typeof window === 'undefined') return false;
  const method = (options.method || 'GET').toUpperCase();
  if (method !== 'GET') return false;
  if (path.includes('preview=draft')) return false;
  if (SKIP_CACHE_PATH_RE.test(path)) return false;
  return CACHEABLE_PATH_RE.test(path);
}

export function clearPublicApiCache(): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(SWR_PREFIX)) keysToRemove.push(k);
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore storage quota/privacy errors
  }
}

function readSwrCache<T>(key: string): ApiEnvelope<T> | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts: number; data: ApiEnvelope<T> };
    if (!parsed || typeof parsed.ts !== 'number' || !parsed.data?.success) return null;
    if (Date.now() - parsed.ts > SWR_TTL_MS) {
      window.localStorage.removeItem(key);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeSwrCache<T>(key: string, data: ApiEnvelope<T>): void {
  try {
    window.localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // Ignore storage quota/privacy errors
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiEnvelope<T>> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const method = (options.method || 'GET').toUpperCase();
  const url = `${API_BASE}${normalizedPath}`;

  // Clear public SWR cache on any /admin mutation so storefront stays fresh
  if (method !== 'GET' && normalizedPath.startsWith('/admin')) {
    clearPublicApiCache();
  }

  const useCache = canUseSwrCache(normalizedPath, options);
  const cacheKey = `${SWR_PREFIX}${url}`;

  const networkFetch = async (): Promise<ApiEnvelope<T>> => {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      cache: useCache ? 'default' : 'no-store',
    });

    const json = (await res.json()) as ApiEnvelope<T>;
    if (!res.ok || !json.success) {
      throw new Error(json.error?.message || `API request failed (${res.status})`);
    }
    if (useCache) {
      writeSwrCache(cacheKey, json);
    }
    return json;
  };

  if (useCache) {
    const cached = readSwrCache<T>(cacheKey);
    if (cached) {
      // Stale-while-revalidate: serve instantly, refresh silently in background
      networkFetch().catch(() => {});
      return cached;
    }
  }

  return networkFetch();
}
