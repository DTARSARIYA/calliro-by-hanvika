import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import {
  applyThemeTokensToDocument,
  type ThemeSection,
  type ThemeSettings,
  type ThemeTemplateSeo,
} from '@/types/theme';

export type ThemeResourceType =
  | 'global'
  | 'home'
  | 'product'
  | 'collection'
  | 'page'
  | 'blog'
  | 'article'
  | 'cart'
  | 'search'
  | 'checkout'
  | 'auth'
  | 'account'
  | 'not_found';

export interface ResolvedThemeTemplate {
  id: number | null;
  resourceType: ThemeResourceType;
  handle: string;
  name: string;
  isDefault?: boolean;
  sections: ThemeSection[];
  settings: ThemeSettings | null;
  seo?: ThemeTemplateSeo | null;
  updatedAt?: string | null;
}

export const PREVIEW_IFRAME_NAME = 'calliro-theme-preview';

/**
 * Resolves any storefront pathname to its corresponding Theme Customizer template
 * resource type and optional slug/handle.
 */
export function resolveTemplateForRoute(pathname: string): {
  resourceType: ThemeResourceType;
  slug: string | null;
} {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { resourceType: 'home', slug: null };
  if (clean === '/jewelry' || clean === '/jewellery') {
    return { resourceType: 'collection', slug: null };
  }
  const colMatch = clean.match(/^\/(?:jewelry|jewellery)\/([^/]+)$/);
  if (colMatch) return { resourceType: 'collection', slug: decodeURIComponent(colMatch[1]) };

  const prodMatch = clean.match(/^\/products\/([^/]+)$/);
  if (prodMatch) return { resourceType: 'product', slug: decodeURIComponent(prodMatch[1]) };

  if (clean === '/search') return { resourceType: 'search', slug: null };
  if (clean === '/cart') return { resourceType: 'cart', slug: null };
  if (clean === '/checkout') return { resourceType: 'checkout', slug: null };
  if (clean === '/login') return { resourceType: 'auth', slug: null };
  if (clean === '/account' || clean.startsWith('/account/')) {
    return { resourceType: 'account', slug: null };
  }
  if (clean === '/style-guide' || clean === '/blog') {
    return { resourceType: 'blog', slug: null };
  }
  const artMatch = clean.match(/^\/style-guide\/([^/]+)$/);
  if (artMatch) return { resourceType: 'article', slug: decodeURIComponent(artMatch[1]) };

  const cmsPageMatch = clean.match(/^\/(?:pages|policies)\/([^/]+)$/);
  if (cmsPageMatch) return { resourceType: 'page', slug: decodeURIComponent(cmsPageMatch[1]) };

  const staticPages = [
    'about',
    'contact',
    'faqs',
    'appointments',
    'custom-ring-builder',
    'style-quiz',
    'compare',
    'track-order',
    'virtual-try-on',
  ];
  const stripped = clean.slice(1);
  if (staticPages.includes(stripped)) {
    return { resourceType: 'page', slug: stripped };
  }

  return { resourceType: 'not_found', slug: null };
}

/**
 * Returns true ONLY inside the Theme Customizer preview iframe.
 * Checking `window.name === PREVIEW_IFRAME_NAME` ensures draft preview mode
 * persists seamlessly across client-side navigations even when `?preview=draft`
 * is stripped from the URL, without ever leaking into public browser tabs.
 */
export function isPreviewDraftMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (new URLSearchParams(window.location.search).get('preview') === 'draft') {
      return true;
    }
    return window.self !== window.top && window.name === PREVIEW_IFRAME_NAME;
  } catch {
    return false;
  }
}

/**
 * Loads the active OS 2.0 theme template for any storefront route.
 * - Live public routes strictly receive `published_json`.
 * - Theme Customizer preview iframe receives `draft_json` and listens for
 *   live `postMessage` updates with zero reload & zero skeleton flash.
 */
export function useThemeTemplate(
  resourceType: ThemeResourceType,
  slug?: string | null
) {
  const [template, setTemplate] = useState<ResolvedThemeTemplate | null>(null);
  const [loading, setLoading] = useState(true);
  const previewDraft = isPreviewDraftMode();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams();
    if (slug) params.set('slug', slug);
    if (previewDraft) params.set('preview', 'draft');
    const qs = params.toString();

    apiFetch<ResolvedThemeTemplate>(
      `/cms/theme-template/${encodeURIComponent(resourceType)}${qs ? `?${qs}` : ''}`
    )
      .then((res) => {
        if (cancelled) return;
        setTemplate(res.data);
        if (res.data?.settings) {
          applyThemeTokensToDocument(res.data.settings);
        }
      })
      .catch(() => {
        if (!cancelled) setTemplate(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [resourceType, slug, previewDraft]);

  // Live bidirectional sync with /admin/theme when inside preview iframe
  useEffect(() => {
    if (!previewDraft || typeof window === 'undefined') return;

<<<<<<< HEAD
=======
    // Notify parent editor which route is currently open and ready for live draft state
    window.parent?.postMessage(
      {
        type: 'PREVIEW_ROUTE_CHANGED',
        resourceType,
        slug: slug || null,
        pathname: window.location.pathname,
      },
      window.location.origin
    );
    window.parent?.postMessage({ type: 'CALLIRO_PREVIEW_READY' }, window.location.origin);

>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const data = e.data;
      if (!data) return;

      const isLiveUpdate =
<<<<<<< HEAD
        (data.type === 'THEME_LIVE_UPDATE' || data.type === 'CALLIRO_THEME_PREVIEW') &&
        Array.isArray(data.sections);
      if (!isLiveUpdate) return;
      if (data.resourceType && data.resourceType !== resourceType) return;

      setTemplate((prev) => ({
        id: prev?.id ?? null,
        resourceType,
        handle: prev?.handle ?? 'default',
        name: prev?.name ?? resourceType,
        sections: data.sections as ThemeSection[],
        settings: (data.settings as ThemeSettings | null) ?? prev?.settings ?? null,
        updatedAt: new Date().toISOString(),
      }));
=======
        data.type === 'THEME_LIVE_UPDATE' || data.type === 'CALLIRO_THEME_PREVIEW';
      if (isLiveUpdate && Array.isArray(data.sections)) {
        if (data.resourceType && data.resourceType !== resourceType) return;
        if (data.settings) {
          applyThemeTokensToDocument(data.settings as Partial<ThemeSettings>);
        }
        setTemplate((prev) => ({
          id: prev?.id ?? null,
          resourceType,
          handle: prev?.handle ?? 'default',
          name: prev?.name ?? resourceType,
          sections: data.sections as ThemeSection[],
          settings: (data.settings as ThemeSettings | null) ?? prev?.settings ?? null,
          seo: (data.seo as ThemeTemplateSeo | null) ?? prev?.seo ?? null,
          updatedAt: new Date().toISOString(),
        }));
      }
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [previewDraft, resourceType, slug]);

  return {
    template,
    sections: template?.sections ?? [],
    settings: template?.settings ?? null,
    seo: template?.seo ?? null,
    loading,
    previewDraft,
  };
}
