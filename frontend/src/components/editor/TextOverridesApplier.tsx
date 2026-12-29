import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { apiFetch } from '@/lib/api';
import { isPreviewDraftMode, resolveTemplateForRoute } from '@/lib/useThemeTemplate';

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'INPUT',
  'TEXTAREA',
  'SELECT',
  'OPTION',
  'CODE',
  'PRE',
]);

/**
 * Safely applies `themeSettings.textOverrides` (key = original trimmed text,
 * value = custom replacement text) across all storefront pages, including
 * buttons, headings, nav labels, micro-copy, and even 2-letter words.
 *
 * Uses a WeakMap to remember each Text node's original value so edits and
 * resets restore seamlessly without page reloads. Never runs inside `/admin/*`.
 */
export function TextOverridesApplier() {
  const location = useLocation();
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const originalsRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const isAdmin = location.pathname.startsWith('/admin');
  const inPreview = isPreviewDraftMode();

  // Load overrides from home (global site-wide) merged with active route template
  useEffect(() => {
    if (isAdmin) return;
    let cancelled = false;
    const qs = inPreview ? '?preview=draft' : '';
    const { resourceType, slug } = resolveTemplateForRoute(location.pathname);
    const routeParams = new URLSearchParams();
    if (slug) routeParams.set('slug', slug);
    if (inPreview) routeParams.set('preview', 'draft');
    const routeQs = routeParams.toString();

    const homeReq = apiFetch<{ settings?: { textOverrides?: Record<string, string> } | null }>(
      `/cms/theme-template/home${qs}`
    ).catch(() => null);
    const routeReq =
      resourceType !== 'home'
        ? apiFetch<{ settings?: { textOverrides?: Record<string, string> } | null }>(
            `/cms/theme-template/${encodeURIComponent(resourceType)}${routeQs ? `?${routeQs}` : ''}`
          ).catch(() => null)
        : Promise.resolve(null);

    Promise.all([homeReq, routeReq]).then(([homeRes, routeRes]) => {
      if (cancelled) return;
      const merged: Record<string, string> = {
        ...(homeRes?.data?.settings?.textOverrides || {}),
        ...(routeRes?.data?.settings?.textOverrides || {}),
      };
      setOverrides(merged);
    });

    return () => {
      cancelled = true;
    };
  }, [isAdmin, inPreview, location.pathname]);

  // Listen for live text override updates inside preview iframe
  useEffect(() => {
    if (isAdmin || !inPreview || typeof window === 'undefined') return;
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const data = e.data;
      if (
        (data?.type === 'THEME_LIVE_UPDATE' || data?.type === 'CALLIRO_THEME_PREVIEW') &&
        data.settings &&
        typeof data.settings.textOverrides === 'object' &&
        data.settings.textOverrides !== null
      ) {
        setOverrides(data.settings.textOverrides as Record<string, string>);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [isAdmin, inPreview]);

  // Apply overrides to all eligible DOM Text nodes & re-apply on mutations
  useEffect(() => {
    if (isAdmin || typeof document === 'undefined') return;
    const hasKeys = Object.keys(overrides).length > 0;
    const originals = originalsRef.current;

    const applyToTree = () => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          if (SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
          if (parent.closest('[data-editor-overlay="true"]')) return NodeFilter.FILTER_REJECT;
          if (parent.closest('[data-no-text-override="true"]')) return NodeFilter.FILTER_REJECT;
          const text = node.nodeValue;
          if (!text || !text.trim()) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });

      let current = walker.nextNode();
      while (current) {
        const textNode = current as Text;
        const currVal = textNode.nodeValue ?? '';
        let origVal = originals.get(textNode);

        if (origVal === undefined) {
          if (!hasKeys) {
            current = walker.nextNode();
            continue;
          }
          origVal = currVal;
          originals.set(textNode, origVal);
        }

        const trimmedOrig = origVal.trim();
        const replacement = overrides[trimmedOrig];
        if (typeof replacement === 'string') {
          const lead = origVal.match(/^\s*/)?.[0] || '';
          const trail = origVal.match(/\s*$/)?.[0] || '';
          const nextVal = `${lead}${replacement}${trail}`;
          if (textNode.nodeValue !== nextVal) {
            textNode.nodeValue = nextVal;
          }
        } else if (textNode.nodeValue !== origVal) {
          textNode.nodeValue = origVal;
        }
        current = walker.nextNode();
      }
    };

    applyToTree();

    let raf = 0;
    const observer = new MutationObserver(() => {
      if (!hasKeys) return;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(applyToTree);
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [isAdmin, overrides, location.pathname, location.search]);

  return null;
}
