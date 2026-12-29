import type { ApiEnvelope } from '@/types';

export const API_BASE =
  ((import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:5000/api/v1').replace(/\/+$/, '');

export const API_ORIGIN = API_BASE.replace(/\/api\/v1$/, '');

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
