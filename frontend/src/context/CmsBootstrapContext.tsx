import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiFetch } from '@/lib/api';
import { isPreviewDraftMode, type ResolvedThemeTemplate } from '@/lib/useThemeTemplate';
import { applyThemeTokensToDocument, type ThemeSection, type ThemeSettings } from '@/types/theme';

export interface CmsNavItem {
  id: string;
  label: string;
  href: string;
  visible?: boolean;
  openInNewTab?: boolean;
  badge?: string;
}

export interface CmsMenu {
  menuKey: string;
  title: string;
  items: CmsNavItem[];
}

export interface CmsBootstrapData {
  globalTemplate: ResolvedThemeTemplate | null;
  menus: Record<string, CmsMenu>;
  publicSettings: Record<string, unknown>;
  loading: boolean;
}

const DEFAULT_BOOTSTRAP: CmsBootstrapData = {
  globalTemplate: null,
  menus: {},
  publicSettings: {},
  loading: false,
};

const CmsBootstrapContext = createContext<CmsBootstrapData>(DEFAULT_BOOTSTRAP);

export function CmsBootstrapProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CmsBootstrapData>({
    globalTemplate: null,
    menus: {},
    publicSettings: {},
    loading: true,
  });

  useEffect(() => {
    let cancelled = false;
    const previewDraft = isPreviewDraftMode();
    apiFetch<{
      globalTemplate: ResolvedThemeTemplate | null;
      menus: Record<string, CmsMenu>;
      publicSettings: Record<string, unknown>;
    }>(`/cms/bootstrap${previewDraft ? '?preview=draft' : ''}`)
      .then((res) => {
        if (cancelled) return;
        const gt = res.data?.globalTemplate || null;
        if (gt?.settings) {
          applyThemeTokensToDocument(gt.settings);
        }
        setState({
          globalTemplate: gt,
          menus: res.data?.menus || {},
          publicSettings: res.data?.publicSettings || {},
          loading: false,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setState((prev) => ({ ...prev, loading: false }));
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Listen for live Theme Editor updates to global header/footer/announcement
  useEffect(() => {
    if (typeof window === 'undefined' || !isPreviewDraftMode()) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const data = e.data;
      if (!data) return;
      const isLive =
        data.type === 'CALLIRO_THEME_PREVIEW' || data.type === 'THEME_LIVE_UPDATE';
      if (isLive && Array.isArray(data.sections)) {
        if (data.settings) {
          applyThemeTokensToDocument(data.settings as Partial<ThemeSettings>);
        }
        setState((prev) => {
          const globalSections = (data.sections as ThemeSection[]).filter(
            (s) =>
              s.type === 'announcement_bar' ||
              s.type === 'header' ||
              s.type === 'footer'
          );
          if (globalSections.length === 0) return prev;
          const prevSections = prev.globalTemplate?.sections || [];
          const merged = [...prevSections];
          for (const gs of globalSections) {
            const idx = merged.findIndex((x) => x.type === gs.type);
            if (idx >= 0) merged[idx] = gs;
            else merged.push(gs);
          }
          return {
            ...prev,
            globalTemplate: {
              id: prev.globalTemplate?.id ?? null,
              resourceType: 'global',
              handle: 'default',
              name: 'Global Chrome',
              sections: merged,
              settings: (data.settings as ThemeSettings | null) ?? prev.globalTemplate?.settings ?? null,
              updatedAt: new Date().toISOString(),
            },
          };
        });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <CmsBootstrapContext.Provider value={state}>
      {children}
    </CmsBootstrapContext.Provider>
  );
}

export function useCmsBootstrap() {
  return useContext(CmsBootstrapContext);
}
