import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  History,
  Monitor,
  MoreHorizontal,
  MousePointerClick,
  PanelLeft,
  PanelRight,
  Plus,
  RotateCcw,
  Redo2,
  Smartphone,
  Tablet,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  ConfirmDialog,
  MediaPickerModal,
  PolarisButton,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { ThemeSectionContentInspector } from '@/components/admin/ThemeSectionContentInspector';
import { ThemeTemplateDropdown } from '@/components/admin/ThemeTemplateDropdown';
import {
  ThemeAssignResourcesModal,
  ThemeSectionLibraryModal,
} from '@/components/admin/ThemeSectionLibraryModal';
import { ThemeVersionHistoryModal } from '@/components/admin/ThemeVersionHistoryModal';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { apiFetch } from '@/lib/api';
import { PREVIEW_IFRAME_NAME, type ThemeResourceType } from '@/lib/useThemeTemplate';
import {
  BODY_FONT_OPTIONS,
  cloneDefaultSectionByIdOrType,
  cloneDefaultTheme,
  cloneDefaultThemeSettings,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_THEME_SETTINGS,
  DISPLAY_FONT_OPTIONS,
  getAllowedBlocksForSection,
  type HeroSlide,
  type SectionAdvancedSettings,
  type SectionLibraryEntry,
  type SectionStyleSettings,
  type TemplatesPayload,
  type ThemeBlock,
  type ThemeSection,
  type ThemeSettings,
  type ThemeTemplateSeo,
  type ThemeTemplateSummary,
} from '@/types/theme';

const VIEWPORT_WIDTHS = {
  desktop: 1280,
  wide: 1440,
  tablet: 768,
  mobile: 390,
};

type ZoomMode = 'fit' | '0.65' | '0.75' | '0.85' | '1';

export default function ThemeCustomizerPage() {
  const { token } = useAdminAuth();
  const [templatesData, setTemplatesData] = useState<TemplatesPayload | null>(null);
  const [activeTemplate, setActiveTemplate] = useState<ThemeTemplateSummary | null>(null);
  const [assignedIds, setAssignedIds] = useState<number[]>([]);
  const [previewResourceSlug, setPreviewResourceSlug] = useState<string>('');
  const [assignModalOpen, setAssignModalOpen] = useState(false);

  const [sections, setSections] = useState<ThemeSection[]>(DEFAULT_HOMEPAGE_SECTIONS);
  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(DEFAULT_THEME_SETTINGS);
  const [templateSeo, setTemplateSeo] = useState<ThemeTemplateSeo>({
    metaTitle: '',
    metaDescription: '',
    ogImage: '',
  });
  const [selectedId, setSelectedId] = useState<string>('sec-hero');
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [expandedSectionIds, setExpandedSectionIds] = useState<Record<string, boolean>>({ 'sec-hero': true });
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [inspectMode, setInspectMode] = useState(true);
  const [textEditMode, setTextEditMode] = useState(false);

  // Panel & viewport controls (starts as sleek 60px icon rail on /admin/theme)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [leftOpen, setLeftOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [rightOpen, setRightOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [leftTab, setLeftTab] = useState<'sections' | 'settings'>('sections');
  const [inspectorTab, setInspectorTab] = useState<'content' | 'style' | 'advanced'>('content');
  const [viewport, setViewport] = useState<'desktop' | 'wide' | 'tablet' | 'mobile'>('desktop');
  const [zoomMode, setZoomMode] = useState<ZoomMode>('fit');

  // Undo / Redo history stack
  const [historyPast, setHistoryPast] = useState<Array<{ sections: ThemeSection[]; settings: ThemeSettings }>>([]);
  const [historyFuture, setHistoryFuture] = useState<Array<{ sections: ThemeSection[]; settings: ThemeSettings }>>([]);

  const [dirty, setDirty] = useState(false);
  const [hasDraftChanges, setHasDraftChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<{ sections: ThemeSection[]; settings: ThemeSettings } | null>(null);
  const [resetMenuOpen, setResetMenuOpen] = useState(false);
  const [resetConfirm, setResetConfirm] = useState<null | 'section' | 'settings' | 'all'>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [versionHistoryOpen, setVersionHistoryOpen] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<
    | null
    | { kind: 'desktop' | 'mobile' | 'section' | 'logo' | 'og' | 'auth_modal' | 'promo_banner' }
    | { kind: 'card_item'; itemIndex: number }
  >(null);
  const [dragSectionId, setDragSectionId] = useState<string | null>(null);
  const [dragOverSectionId, setDragOverSectionId] = useState<string | null>(null);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const templatesDataRef = useRef<TemplatesPayload | null>(null);
  const activeTemplateRef = useRef<ThemeTemplateSummary | null>(null);
  const [iframeSrc, setIframeSrc] = useState<string>('/?preview=draft');
  const [canvasSize, setCanvasSize] = useState({ width: 720, height: 640 });

  useEffect(() => {
    templatesDataRef.current = templatesData;
  }, [templatesData]);

  useEffect(() => {
    activeTemplateRef.current = activeTemplate;
  }, [activeTemplate]);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) setCanvasSize({ width: rect.width, height: rect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const loadTemplateById = useCallback(
    async (tmpl: ThemeTemplateSummary) => {
      if (!token) return;
      try {
        const res = await apiFetch<{
          id: number;
          draft: ThemeSection[];
          settings?: ThemeSettings | null;
          seo?: ThemeTemplateSeo | null;
          assignedIds: number[];
          hasDraftChanges: boolean;
        }>(`/admin/cms/theme/templates/${tmpl.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setActiveTemplate(tmpl);
        setAssignedIds(res.data.assignedIds || []);
        setSelectedBlockId(null);
        if (res.data.settings) {
          setThemeSettings({ ...DEFAULT_THEME_SETTINGS, ...res.data.settings });
        }
        setTemplateSeo({
          metaTitle: res.data.seo?.metaTitle || '',
          metaDescription: res.data.seo?.metaDescription || '',
          ogImage: res.data.seo?.ogImage || '',
        });
        let loadedSections =
          Array.isArray(res.data.draft) && res.data.draft.length > 0
            ? res.data.draft
            : tmpl.resourceType === 'home'
              ? DEFAULT_HOMEPAGE_SECTIONS
              : [];
        if (tmpl.resourceType === 'home') {
          const existingIds = new Set(loadedSections.map((s) => s.id));
          const missing = DEFAULT_HOMEPAGE_SECTIONS.filter(
            (def) =>
              !existingIds.has(def.id) &&
              ['sec-marquee', 'sec-occasions', 'sec-services', 'sec-faq', 'sec-newsletter'].includes(
                def.id
              )
          );
          if (missing.length > 0) {
            const footerIdx = loadedSections.findIndex((s) => s.group === 'footer');
            if (footerIdx >= 0) {
              loadedSections = [
                ...loadedSections.slice(0, footerIdx),
                ...missing,
                ...loadedSections.slice(footerIdx),
              ];
            } else {
              loadedSections = [...loadedSections, ...missing];
            }
          }
        }
        if (
          (tmpl.resourceType === 'collection' || tmpl.resourceType === 'search') &&
          !loadedSections.some((s) => s.type === 'product_grid')
        ) {
          loadedSections = [
            ...loadedSections,
            {
              id: tmpl.resourceType === 'search' ? 'search-grid' : 'col-grid',
              type: 'product_grid',
              label: 'Filters & Product Grid',
              group: 'body',
              visible: true,
              blocks: [],
              config: {
                filterLayout: 'horizontal',
                gridColumns: 4,
                showFilters: true,
                showSort: true,
                showItemCount: true,
                showPromoBanner: true,
                showSeoDirectory: true,
              },
            },
          ];
        }
        setSections(loadedSections);
        if (loadedSections[0]) setSelectedId(loadedSections[0].id);
        setHasDraftChanges(res.data.hasDraftChanges);
        setDirty(false);
      } catch {
        // ignore
      }
    },
    [token]
  );

  const loadTemplatesList = useCallback(async () => {
    if (!token) return null;
    try {
      const res = await apiFetch<TemplatesPayload>('/admin/cms/theme/templates', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTemplatesData(res.data);
      return res.data;
    } catch {
      return null;
    }
  }, [token]);

  const loadTheme = useCallback(async () => {
    if (!token) return;
    const payload = await loadTemplatesList();
    const homeTmpl = payload?.grouped?.home?.[0];
    if (homeTmpl) {
      await loadTemplateById(homeTmpl);
    }
  }, [token, loadTemplatesList, loadTemplateById]);

  useEffect(() => {
    loadTheme();
  }, [loadTheme]);

  // Real-time push to preview iframe (supports both HomePage & all secondary templates)
  const pushPreview = useCallback(
    (nextSections: ThemeSection[], nextSettings: ThemeSettings, slideIdx: number) => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      const resourceType = activeTemplateRef.current?.resourceType || 'home';
      win.postMessage(
        {
          type: 'CALLIRO_THEME_PREVIEW',
          resourceType,
          sections: nextSections,
          settings: nextSettings,
          seo: templateSeo,
          activeHeroSlideIndex: slideIdx,
        },
        window.location.origin
      );
      win.postMessage(
        {
          type: 'THEME_LIVE_UPDATE',
          resourceType,
          sections: nextSections,
          settings: nextSettings,
        },
        window.location.origin
      );
      win.postMessage(
        { type: 'EDITOR_SET_INSPECT', enabled: inspectMode },
        window.location.origin
      );
      win.postMessage(
        { type: 'EDITOR_SET_TEXT_EDIT', enabled: textEditMode },
        window.location.origin
      );
    },
    [inspectMode, textEditMode, templateSeo]
  );

  useEffect(() => {
    pushPreview(sections, themeSettings, activeSlideIdx);
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.postMessage(
        { type: 'EDITOR_SET_SLIDE', index: activeSlideIdx },
        window.location.origin
      );
    }
  }, [sections, themeSettings, activeSlideIdx, inspectMode, textEditMode, pushPreview]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === 'CALLIRO_PREVIEW_READY') {
        pushPreview(sections, themeSettings, activeSlideIdx);
      }
      if (e.data?.type === 'PREVIEW_ROUTE_CHANGED' && e.data.resourceType) {
        const resType = e.data.resourceType as ThemeResourceType;
        const routeSlug = typeof e.data.slug === 'string' ? e.data.slug : '';
        const list = templatesDataRef.current?.grouped?.[resType] || [];
        const matched =
          (routeSlug ? list.find((t) => t.handle === routeSlug) : null) ||
          list.find((t) => t.isDefault) ||
          list[0] ||
          null;
        if (matched && matched.id !== activeTemplateRef.current?.id) {
          setPreviewResourceSlug(routeSlug);
          void loadTemplateById(matched);
        } else if (routeSlug) {
          setPreviewResourceSlug(routeSlug);
        }
      }
      if (e.data?.type === 'EDITOR_SELECT_NODE' && (e.data.sectionId || e.data.sectionType)) {
        const match =
          sections.find((s) => s.id === e.data.sectionId) ||
          (e.data.sectionType ? sections.find((s) => s.type === e.data.sectionType) : undefined);
        if (match) {
          setSelectedId(match.id);
          setSelectedBlockId(e.data.blockId || null);
          setExpandedSectionIds((prev) => ({ ...prev, [match.id]: true }));
          setRightOpen(true);
          setInspectorTab('content');
        } else if (e.data.sectionId || e.data.sectionType) {
          const secType = (e.data.sectionType || 'rich_text') as ThemeSection['type'];
          const defaultSec: ThemeSection =
            cloneDefaultSectionByIdOrType(String(e.data.sectionId || ''), secType) || {
              id: String(e.data.sectionId || `sec-${secType}`),
              type: secType,
              label:
                secType === 'footer'
                  ? 'Footer'
                  : secType === 'header'
                    ? 'Header'
                    : secType === 'announcement_bar'
                      ? 'Announcement Bar'
                      : String(secType),
              group:
                secType === 'footer'
                  ? 'footer'
                  : secType === 'header' || secType === 'announcement_bar'
                    ? 'header'
                    : 'body',
              visible: true,
              blocks: [],
              config: {},
            };
          setSections((prev) => {
            if (prev.some((s) => s.id === defaultSec.id || (defaultSec.type && s.type === defaultSec.type))) {
              return prev;
            }
            if (defaultSec.group === 'header') return [defaultSec, ...prev];
            if (defaultSec.group === 'footer') return [...prev, defaultSec];
            const footerIdx = prev.findIndex((s) => s.group === 'footer');
            if (footerIdx >= 0) {
              return [...prev.slice(0, footerIdx), defaultSec, ...prev.slice(footerIdx)];
            }
            return [...prev, defaultSec];
          });
          setSelectedId(defaultSec.id);
          setSelectedBlockId(e.data.blockId || null);
          setExpandedSectionIds((prev) => ({ ...prev, [defaultSec.id]: true }));
          setRightOpen(true);
          setInspectorTab('content');
        }
      }
      if (e.data?.type === 'EDITOR_SET_TEXT_OVERRIDE' && typeof e.data.originalText === 'string') {
        const key = e.data.originalText.trim();
        const val = String(e.data.newText ?? '');
        if (!key) return;
        pushHistory(sections, themeSettings);
        setThemeSettings((prev) => ({
          ...prev,
          textOverrides: { ...(prev.textOverrides || {}), [key]: val },
        }));
        setDirty(true);
        notify('Text updated — Save Draft or Publish to persist.');
      }
      if (e.data?.type === 'EDITOR_DELETE_TEXT_OVERRIDE' && typeof e.data.originalText === 'string') {
        const key = e.data.originalText.trim();
        if (!key) return;
        pushHistory(sections, themeSettings);
        setThemeSettings((prev) => {
          const next = { ...(prev.textOverrides || {}) };
          delete next[key];
          return { ...prev, textOverrides: next };
        });
        setDirty(true);
        notify('Text restored to default.');
      }
      if (e.data?.type === 'EDITOR_SET_SLIDE' && typeof e.data.index === 'number') {
        setActiveSlideIdx(e.data.index);
      }
      if (e.data?.type === 'EDITOR_INSERT_AFTER' && e.data.sectionId) {
        setSelectedId(e.data.sectionId);
        setAddOpen(true);
      }
      if (e.data?.type === 'EDITOR_SECTION_ACTION' && e.data.sectionId && e.data.action) {
        const sid = e.data.sectionId as string;
        const target = sections.find((s) => s.id === sid);
        if (!target) return;
        if (e.data.action === 'toggle_hide') {
          pushHistory(sections, themeSettings);
          setSections((prev) =>
            prev.map((s) => (s.id === sid ? { ...s, visible: !s.visible } : s))
          );
          setDirty(true);
        } else if (e.data.action === 'duplicate') {
          pushHistory(sections, themeSettings);
          const copy: ThemeSection = {
            ...JSON.parse(JSON.stringify(target)),
            id: `${target.type}-${Date.now().toString(36)}`,
            label: `${target.label} (Copy)`,
          };
          setSections((prev) => {
            const idx = prev.findIndex((s) => s.id === sid);
            const next = [...prev];
            next.splice(idx >= 0 ? idx + 1 : prev.length, 0, copy);
            return next;
          });
          setSelectedId(copy.id);
          setDirty(true);
        } else if (e.data.action === 'delete' && sections.length > 1) {
          pushHistory(sections, themeSettings);
          setSections((prev) => prev.filter((s) => s.id !== sid));
          setDirty(true);
        }
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [sections, themeSettings, activeSlideIdx, pushPreview, loadTemplateById]);

  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'EDITOR_SET_SELECTED', sectionId: selectedId },
      window.location.origin
    );
  }, [selectedId]);

  const selected = sections.find((s) => s.id === selectedId) || sections[0] || null;
  const activeSlides = selected?.type === 'hero' ? selected.slides || [] : [];
  const activeSlide = activeSlides[activeSlideIdx] || activeSlides[0] || null;

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }

  function pushHistory(currSections: ThemeSection[], currSettings: ThemeSettings) {
    setHistoryPast((prev) => [
      ...prev.slice(-24),
      {
        sections: JSON.parse(JSON.stringify(currSections)) as ThemeSection[],
        settings: JSON.parse(JSON.stringify(currSettings)) as ThemeSettings,
      },
    ]);
    setHistoryFuture([]);
  }

  function handleUndo() {
    if (historyPast.length === 0) return;
    const prev = historyPast[historyPast.length - 1];
    setHistoryFuture((f) => [
      {
        sections: JSON.parse(JSON.stringify(sections)) as ThemeSection[],
        settings: JSON.parse(JSON.stringify(themeSettings)) as ThemeSettings,
      },
      ...f.slice(0, 24),
    ]);
    setHistoryPast((p) => p.slice(0, -1));
    setSections(prev.sections);
    setThemeSettings(prev.settings);
    setDirty(true);
  }

  function handleRedo() {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryPast((p) => [
      ...p.slice(-24),
      {
        sections: JSON.parse(JSON.stringify(sections)) as ThemeSection[],
        settings: JSON.parse(JSON.stringify(themeSettings)) as ThemeSettings,
      },
    ]);
    setHistoryFuture((f) => f.slice(1));
    setSections(next.sections);
    setThemeSettings(next.settings);
    setDirty(true);
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function updateSection(id: string, patch: Partial<ThemeSection>) {
    pushHistory(sections, themeSettings);
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    setDirty(true);
  }

  function updateStyle(patch: Partial<SectionStyleSettings>) {
    if (!selected) return;
    updateSection(selected.id, { style: { ...(selected.style || {}), ...patch } });
  }

  function updateAdvanced(patch: Partial<SectionAdvancedSettings>) {
    if (!selected) return;
    updateSection(selected.id, { advanced: { ...(selected.advanced || {}), ...patch } });
  }

  function updateSlide(patch: Partial<HeroSlide>) {
    if (!selected || selected.type !== 'hero' || !activeSlide) return;
    const nextSlides = activeSlides.map((sl, i) => (i === activeSlideIdx ? { ...sl, ...patch } : sl));
    updateSection(selected.id, { slides: nextSlides });
  }

  function updateThemeToken<K extends keyof ThemeSettings>(key: K, val: ThemeSettings[K]) {
    setThemeSettings((prev) => ({ ...prev, [key]: val }));
    setDirty(true);
  }

  function addSlide() {
    if (!selected || selected.type !== 'hero') return;
    const next: HeroSlide = {
      id: `slide-${Date.now()}`,
      eyebrow: 'New Arrival',
      heading: 'Timeless Diamond Pieces',
      body: 'Discover certified lab-grown diamond jewellery crafted for everyday elegance.',
      ctaLabel: 'Explore Jewellery',
      ctaHref: '/jewelry',
      secondaryLabel: 'Book a Visit',
      secondaryHref: '/appointments',
      desktopImage: '/images/calliro/hero-plain-gold.jpg',
      mobileImage: '/images/calliro/hero-plain-gold.jpg',
      textAlign: 'left',
      overlayOpacity: 50,
      overlayColor: '#181210',
      textColor: 'light',
      focalPoint: 'top',
    };
    const nextSlides = [...activeSlides, next];
    updateSection(selected.id, { slides: nextSlides });
    setActiveSlideIdx(nextSlides.length - 1);
  }

  function duplicateSlide(idx: number) {
    if (!selected || selected.type !== 'hero') return;
    const src = activeSlides[idx];
    if (!src) return;
    const copy: HeroSlide = { ...src, id: `slide-${Date.now()}` };
    const nextSlides = [...activeSlides.slice(0, idx + 1), copy, ...activeSlides.slice(idx + 1)];
    updateSection(selected.id, { slides: nextSlides });
    setActiveSlideIdx(idx + 1);
  }

  function deleteSlide(idx: number) {
    if (!selected || selected.type !== 'hero' || activeSlides.length <= 1) return;
    const nextSlides = activeSlides.filter((_, i) => i !== idx);
    updateSection(selected.id, { slides: nextSlides });
    setActiveSlideIdx(Math.max(0, idx - 1));
  }

  function reorderSectionByDrop(sourceId: string, targetId: string) {
    if (!sourceId || !targetId || sourceId === targetId) return;
    const fromIdx = sections.findIndex((s) => s.id === sourceId);
    const toIdx = sections.findIndex((s) => s.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    if ((sections[fromIdx].group || 'body') !== (sections[toIdx].group || 'body')) return;
    pushHistory(sections, themeSettings);
    const copy = [...sections];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setSections(copy);
    setDirty(true);
  }

  function moveSection(id: string, dir: -1 | 1) {
    const idx = sections.findIndex((s) => s.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= sections.length) return;
    if ((sections[target].group || 'body') !== (sections[idx].group || 'body')) return;
    const copy = [...sections];
    const [row] = copy.splice(idx, 1);
    copy.splice(target, 0, row);
    setSections(copy);
    setDirty(true);
  }

  async function saveDraft() {
    if (!token) return;
    setSaving(true);
    try {
      if (activeTemplate) {
        await apiFetch(`/admin/cms/theme/templates/${activeTemplate.id}/draft`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ sections, settings: themeSettings, seo: templateSeo }),
        });
      } else {
        await apiFetch('/admin/cms/theme/home', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ sections, settings: themeSettings }),
        });
      }
      setDirty(false);
      setHasDraftChanges(true);
      await loadTemplatesList();
      notify('Draft saved. Live storefront is unchanged until published.');
    } finally {
      setSaving(false);
    }
  }

  async function publishLive() {
    if (!token) return;
    setPublishing(true);
    try {
      if (activeTemplate) {
        await apiFetch(`/admin/cms/theme/templates/${activeTemplate.id}/draft`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ sections, settings: themeSettings, seo: templateSeo }),
        });
        await apiFetch(`/admin/cms/theme/templates/${activeTemplate.id}/publish`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } else {
        await apiFetch('/admin/cms/theme/home', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ sections, settings: themeSettings }),
        });
        await apiFetch('/admin/cms/theme/home/publish', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      setDirty(false);
      setHasDraftChanges(false);
      await loadTemplatesList();
      notify('Published live to storefront.');
    } finally {
      setPublishing(false);
    }
  }

  function computePreviewUrl(
    tmpl: ThemeTemplateSummary | null,
    explicitSlug: string,
    data: TemplatesPayload | null
  ): string {
    if (!tmpl || tmpl.resourceType === 'home' || tmpl.resourceType === 'global') {
      return '/?preview=draft';
    }
    const opts =
      tmpl.resourceType === 'product' ||
      tmpl.resourceType === 'collection' ||
      tmpl.resourceType === 'page' ||
      tmpl.resourceType === 'article'
        ? data?.resources?.[tmpl.resourceType] || []
        : [];
    const slug = explicitSlug || opts[0]?.slug || '';
    if (tmpl.resourceType === 'product') {
      return slug ? `/products/${slug}?preview=draft` : '/jewelry?preview=draft';
    }
    if (tmpl.resourceType === 'collection') {
      return slug ? `/jewelry/${slug}?preview=draft` : '/jewelry?preview=draft';
    }
    if (tmpl.resourceType === 'page') {
      return slug ? `/pages/${slug}?preview=draft` : '/about?preview=draft';
    }
    if (tmpl.resourceType === 'blog') return '/style-guide?preview=draft';
    if (tmpl.resourceType === 'article') {
      return slug ? `/style-guide/${slug}?preview=draft` : '/style-guide?preview=draft';
    }
    if (tmpl.resourceType === 'cart') return '/cart?preview=draft';
    if (tmpl.resourceType === 'search') return '/search?preview=draft';
    if (tmpl.resourceType === 'checkout') return '/checkout?preview=draft';
    if (tmpl.resourceType === 'auth') return '/login?preview=draft';
    if (tmpl.resourceType === 'account') return '/account?preview=draft';
    if (tmpl.resourceType === 'not_found') return '/__calliro_404_preview__?preview=draft';
    return '/?preview=draft';
  }

  async function handleSelectTemplate(tmpl: ThemeTemplateSummary) {
    if (dirty && !window.confirm('You have unsaved draft changes. Switch templates anyway?')) {
      return;
    }
    setPreviewResourceSlug('');
    await loadTemplateById(tmpl);
    setIframeSrc(computePreviewUrl(tmpl, '', templatesData));
  }

  async function handleCreateTemplate(
    resourceType: 'product' | 'collection' | 'page' | 'article',
    name: string
  ) {
    if (!token) return;
    const res = await apiFetch<ThemeTemplateSummary>('/admin/cms/theme/templates', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ resourceType, name }),
    });
    await loadTemplatesList();
    await loadTemplateById(res.data);
    notify(`Created template "${name}".`);
  }

  async function handleDeleteTemplate(tmpl: ThemeTemplateSummary) {
    if (!token || tmpl.isDefault) return;
    if (!window.confirm(`Delete custom template "${tmpl.name}"? Assigned items will revert to Default.`)) return;
    await apiFetch(`/admin/cms/theme/templates/${tmpl.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const payload = await loadTemplatesList();
    if (activeTemplate?.id === tmpl.id && payload?.grouped?.home?.[0]) {
      await loadTemplateById(payload.grouped.home[0]);
    }
    notify(`Deleted template "${tmpl.name}".`);
  }

  async function handleSaveAssignments(nextIds: number[]) {
    if (!token || !activeTemplate) return;
    await apiFetch(`/admin/cms/theme/templates/${activeTemplate.id}/assignments`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ resourceIds: nextIds }),
    });
    setAssignedIds(nextIds);
    await loadTemplatesList();
    notify('Template assignments updated.');
  }

  function addSectionFromLibrary(entry: SectionLibraryEntry) {
    const id = `sec-${entry.type}-${Date.now()}`;
    const newSec: ThemeSection = { ...entry.defaultSection(), id };
    setSections((prev) => [...prev, newSec]);
    setSelectedId(id);
    setSelectedBlockId(null);
    setExpandedSectionIds((prev) => ({ ...prev, [id]: true }));
    setDirty(true);
    setTimeout(() => {
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'EDITOR_SCROLL_TO_SECTION', sectionId: id },
        window.location.origin
      );
    }, 150);
  }

  function addBlockToSection(sec: ThemeSection, blockDef: { type: string; label: string; defaultSettings: Record<string, any> }) {
    const newBlock: ThemeBlock = {
      id: `blk-${blockDef.type}-${Date.now()}`,
      type: blockDef.type,
      label: blockDef.label,
      visible: true,
      settings: { ...blockDef.defaultSettings },
    };
    const nextBlocks = [...(sec.blocks || []), newBlock];
    updateSection(sec.id, { blocks: nextBlocks });
    setSelectedId(sec.id);
    setSelectedBlockId(newBlock.id);
    setExpandedSectionIds((prev) => ({ ...prev, [sec.id]: true }));
  }

  function updateBlock(secId: string, blockId: string, patch: Partial<ThemeBlock>) {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== secId) return s;
        return {
          ...s,
          blocks: (s.blocks || []).map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
        };
      })
    );
    setDirty(true);
  }

  function duplicateSection(sec: ThemeSection) {
    const copy: ThemeSection = {
      ...JSON.parse(JSON.stringify(sec)),
      id: `sec-${sec.type}-${Date.now()}`,
      label: `${sec.label} (Copy)`,
    };
    const idx = sections.findIndex((s) => s.id === sec.id);
    setSections((prev) => [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)]);
    setSelectedId(copy.id);
    setDirty(true);
  }

  function deleteSection(id: string) {
    setSections((prev) => prev.filter((s) => s.id !== id));
    if (selectedId === id) {
      setSelectedId(sections[0]?.id || '');
      setSelectedBlockId(null);
    }
    setDirty(true);
  }

  function deleteBlock(secId: string, blockId: string) {
    setSections((prev) =>
      prev.map((s) =>
        s.id === secId ? { ...s, blocks: (s.blocks || []).filter((b) => b.id !== blockId) } : s
      )
    );
    if (selectedBlockId === blockId) setSelectedBlockId(null);
    setDirty(true);
  }

  function performReset(kind: 'section' | 'settings' | 'all') {
    const snapshot = {
      sections: JSON.parse(JSON.stringify(sections)) as ThemeSection[],
      settings: JSON.parse(JSON.stringify(themeSettings)) as ThemeSettings,
    };
    setUndoSnapshot(snapshot);

    if (kind === 'all') {
      const fresh = cloneDefaultTheme();
      setSections(fresh.sections);
      setThemeSettings(fresh.settings);
      setSelectedId('sec-hero');
      setActiveSlideIdx(0);
      setDirty(true);
      setToast('Theme reset to Calliro defaults (loaded as Draft).');
    } else if (kind === 'settings') {
      setThemeSettings(cloneDefaultThemeSettings());
      setDirty(true);
      setToast('Global Theme Settings reset to defaults (loaded as Draft).');
    } else if (kind === 'section' && selected) {
      const freshSection = cloneDefaultSectionByIdOrType(selected.id, selected.type);
      if (freshSection) {
        setSections((prev) =>
          prev.map((s) => (s.id === selected.id ? { ...freshSection, id: selected.id } : s))
        );
        setToast(`"${selected.label}" reset to Calliro default (Draft).`);
      } else {
        setSections((prev) =>
          prev.map((s) => (s.id === selected.id ? { ...s, style: {}, advanced: {} } : s))
        );
        setToast(`Style & Advanced reset for custom section "${selected.label}" (Draft).`);
      }
      setActiveSlideIdx(0);
      setDirty(true);
    }

    setResetConfirm(null);
    setResetMenuOpen(false);
    window.setTimeout(() => {
      setToast(null);
      setUndoSnapshot(null);
    }, 8000);
  }

  function handleUndoReset() {
    if (!undoSnapshot) return;
    setSections(undoSnapshot.sections);
    setThemeSettings(undoSnapshot.settings);
    setUndoSnapshot(null);
    setToast('Reset undone — previous edits restored.');
    window.setTimeout(() => setToast(null), 2600);
  }

  async function discardChanges() {
    if (!token) return;
    await apiFetch('/admin/cms/theme/home/discard', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    setDirty(false);
    await loadTheme();
    notify('Reverted to published theme.');
  }

  const headerSections = sections.filter((s) => s.group === 'header');
  const bodySections = sections.filter((s) => !s.group || s.group === 'body');
  const footerSections = sections.filter((s) => s.group === 'footer');

  const targetWidth = VIEWPORT_WIDTHS[viewport];
  const fitScale = Math.min(1, Math.max(320, canvasSize.width - 28) / targetWidth);
  const scale = zoomMode === 'fit' ? fitScale : Number(zoomMode);
  const frameHeight = Math.max(520, Math.round((canvasSize.height - 28) / scale));

  const previewOptions = (() => {
    if (
      activeTemplate &&
      (activeTemplate.resourceType === 'product' ||
        activeTemplate.resourceType === 'collection' ||
        activeTemplate.resourceType === 'page' ||
        activeTemplate.resourceType === 'article')
    ) {
      const raw = templatesData?.resources?.[activeTemplate.resourceType];
      return Array.isArray(raw) ? raw : [];
    }
    return [];
  })();

  const selectedBlock =
    selected && selectedBlockId
      ? (selected.blocks || []).find((b) => b.id === selectedBlockId) || null
      : null;

  const renderSectionRow = (sec: ThemeSection) => {
    const isSel = sec.id === selected?.id && !selectedBlockId;
    const isExpanded = Boolean(expandedSectionIds[sec.id]);
    const allowedBlocks = getAllowedBlocksForSection(sec.type);
    const hasBlocksArea = allowedBlocks.length > 0 || (sec.blocks && sec.blocks.length > 0);

    const isBodySection = !sec.group || sec.group === 'body';
    const isDragTarget = dragOverSectionId === sec.id && dragSectionId !== sec.id;

    return (
      <div
        key={sec.id}
        draggable={isBodySection}
        onDragStart={(e) => {
          if (!isBodySection) return;
          setDragSectionId(sec.id);
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', sec.id);
        }}
        onDragOver={(e) => {
          if (!isBodySection || !dragSectionId || dragSectionId === sec.id) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (dragOverSectionId !== sec.id) setDragOverSectionId(sec.id);
        }}
        onDragLeave={() => {
          if (dragOverSectionId === sec.id) setDragOverSectionId(null);
        }}
        onDrop={(e) => {
          if (!isBodySection) return;
          e.preventDefault();
          const sourceId = dragSectionId || e.dataTransfer.getData('text/plain');
          setDragSectionId(null);
          setDragOverSectionId(null);
          reorderSectionByDrop(sourceId, sec.id);
        }}
        onDragEnd={() => {
          setDragSectionId(null);
          setDragOverSectionId(null);
        }}
        className={isDragTarget ? 'border-t-2 border-[#003049]' : ''}
      >
        <div
          onClick={() => {
            setSelectedId(sec.id);
            setSelectedBlockId(null);
            iframeRef.current?.contentWindow?.postMessage(
              { type: 'EDITOR_SCROLL_TO_SECTION', sectionId: sec.id },
              window.location.origin
            );
          }}
          className={`flex min-h-[40px] cursor-pointer items-center justify-between gap-1.5 px-3 py-2 transition-colors ${
            isSel ? 'bg-[#FFFFFF] text-[#003049]' : 'hover:bg-[#FAFAFA]'
          } ${dragSectionId === sec.id ? 'opacity-45' : ''}`}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            {isBodySection && (
              <span
                title="Drag to reorder"
                className="cursor-grab text-[#9A9A9A] hover:text-[#003049] active:cursor-grabbing"
              >
                <GripVertical className="h-3.5 w-3.5" />
              </span>
            )}
            {hasBlocksArea ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setExpandedSectionIds((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }));
                }}
                className="cursor-pointer rounded p-0.5 text-[#616161] hover:bg-[#E3E3E3]"
              >
                {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
              </button>
            ) : (
              <span className="w-4 shrink-0" />
            )}
            <p className={`truncate text-[13.5px] font-medium ${sec.visible ? 'text-[#002235]' : 'text-[#8A8A8A] line-through'}`}>
              {sec.label}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
            {(!sec.group || sec.group === 'body') && (
              <>
                <button type="button" title="Move up" onClick={() => moveSection(sec.id, -1)} className="cursor-pointer rounded p-1 text-[#616161] hover:bg-[#E3E3E3]">
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" title="Move down" onClick={() => moveSection(sec.id, 1)} className="cursor-pointer rounded p-1 text-[#616161] hover:bg-[#E3E3E3]">
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button type="button" title="Duplicate section" onClick={() => duplicateSection(sec)} className="cursor-pointer rounded p-1 text-[#616161] hover:bg-[#E3E3E3]">
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              title={sec.visible ? 'Hide section' : 'Show section'}
              onClick={() => updateSection(sec.id, { visible: !sec.visible })}
              className="cursor-pointer rounded p-1 text-[#616161] hover:bg-[#E3E3E3]"
            >
              {sec.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            </button>
            {(!sec.group || sec.group === 'body') && (
              <button
                type="button"
                title="Delete section"
                onClick={() => deleteSection(sec.id)}
                className="cursor-pointer rounded p-1 text-[#8A8A8A] hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Nested Dynamic Blocks Tree */}
        {isExpanded && hasBlocksArea && (
          <div className="border-t border-[#F3F3F3] bg-[#FCFCFC] pb-1.5 pl-6 pr-2 pt-1">
            {(sec.blocks || []).map((blk) => {
              const blkSel = selected?.id === sec.id && selectedBlockId === blk.id;
              return (
                <div
                  key={blk.id}
                  onClick={() => {
                    setSelectedId(sec.id);
                    setSelectedBlockId(blk.id);
                    setRightOpen(true);
                    setInspectorTab('content');
                  }}
                  className={`flex cursor-pointer items-center justify-between gap-1 rounded px-2 py-1 text-[11px] ${
                    blkSel ? 'bg-[#FFFFFF] font-medium text-[#003049]' : 'text-[#4A4A4A] hover:bg-[#F1F1F1]'
                  }`}
                >
                  <span className={`truncate ${blk.visible ? '' : 'line-through opacity-60'}`}>
                    {blk.settings?.title || blk.settings?.heading || blk.settings?.question || blk.settings?.text || blk.label}
                  </span>
                  <div className="flex shrink-0 items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => updateBlock(sec.id, blk.id, { visible: !blk.visible })}
                      className="cursor-pointer rounded p-0.5 hover:bg-white"
                    >
                      {blk.visible ? <Eye className="h-2.5 w-2.5" /> : <EyeOff className="h-2.5 w-2.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBlock(sec.id, blk.id)}
                      className="cursor-pointer rounded p-0.5 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
              );
            })}
            {allowedBlocks.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1 px-1">
                {allowedBlocks.slice(0, 3).map((def) => (
                  <button
                    key={def.type}
                    type="button"
                    onClick={() => addBlockToSection(sec, def)}
                    className="inline-flex cursor-pointer items-center gap-0.5 rounded border border-dashed border-[#C9C9C9] bg-white px-2 py-0.5 text-[10px] font-medium text-[#003049] hover:border-[#003049]"
                  >
                    <Plus className="h-2.5 w-2.5" /> {def.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <AdminShell
      title="Theme Customizer"
      sidebarCollapsed={sidebarCollapsed}
      noPadding
      actions={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={historyPast.length === 0}
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="hidden cursor-pointer rounded-lg border border-white/20 p-1.5 text-white/85 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 sm:inline-flex"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={historyFuture.length === 0}
            onClick={handleRedo}
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
            className="hidden cursor-pointer rounded-lg border border-white/20 p-1.5 text-white/85 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 sm:inline-flex"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            title={sidebarCollapsed ? 'Expand Admin Sidebar' : 'Collapse Admin Sidebar to Icon Rail'}
            onClick={() => setSidebarCollapsed((p) => !p)}
            className="hidden cursor-pointer items-center gap-1 rounded-lg border border-white/20 px-2.5 py-1 text-[12.5px] text-white/85 hover:bg-white/10 md:inline-flex"
          >
            <PanelLeft className="h-4 w-4" />
            <span>{sidebarCollapsed ? 'Expand Menu' : 'Compact'}</span>
          </button>
          <StatusPill
            status={dirty ? 'pending' : hasDraftChanges ? 'new' : 'published'}
            label={dirty ? 'Unsaved' : hasDraftChanges ? 'Draft' : 'Published'}
          />
          {(dirty || hasDraftChanges) && (
            <button
              type="button"
              onClick={discardChanges}
              className="hidden cursor-pointer rounded-lg border border-white/25 px-2.5 py-1 text-[11.5px] text-white/90 hover:bg-white/10 sm:inline-block"
            >
              Discard
            </button>
          )}
          <button
            type="button"
            disabled={!dirty || saving}
            onClick={saveDraft}
            className="cursor-pointer rounded-lg border border-white/25 px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-white/10 disabled:opacity-45"
          >
            {saving ? 'Saving…' : 'Save Draft'}
          </button>
          <button
            type="button"
            disabled={publishing}
            onClick={publishLive}
            className="cursor-pointer rounded-lg bg-white px-3 py-1 text-[11.5px] font-semibold text-[#1A1A1A] hover:bg-[#EBEBEB] disabled:opacity-60"
          >
            {publishing ? 'Publishing…' : 'Publish'}
          </button>

          {/* Overflow Reset Menu (...) */}
          <div className="relative">
            <button
              type="button"
              aria-label="Theme reset options"
              onClick={() => setResetMenuOpen((p) => !p)}
              className="cursor-pointer rounded-lg border border-white/20 p-1 text-white/85 hover:bg-white/10"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {resetMenuOpen && (
              <div className="absolute right-0 top-9 z-40 w-56 rounded-xl border border-[#E3E3E3] bg-white p-1.5 text-[12px] text-[#1A1A1A] shadow-xl">
                <button
                  type="button"
                  disabled={!activeTemplate?.id}
                  onClick={() => { setResetMenuOpen(false); setVersionHistoryOpen(true); }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-[#F6F6F7] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <History className="h-3.5 w-3.5 text-[#003049]" />
                  <span>Version History / Rollback</span>
                </button>
                <button
                  type="button"
                  disabled={!dirty && !hasDraftChanges}
                  onClick={() => { setResetMenuOpen(false); discardChanges(); }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-[#F6F6F7] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#616161]" />
                  <span>Restore Last Published</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setResetMenuOpen(false); setResetConfirm('all'); }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[#8E1F2E] hover:bg-[#FEE8EB]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Entire Theme to Default</span>
                </button>
              </div>
            )}
          </div>
        </div>
      }
    >
      {/* Secondary Preview Toolbar with Template Dropdown & Inspect Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCDCDC] bg-white px-3 py-1.5 text-[12px]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLeftOpen((p) => !p)}
            className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium ${leftOpen ? 'border-[#1A1A1A] bg-[#F1F1F1]' : 'border-[#D4D4D4]'}`}
          >
            <PanelLeft className="h-3.5 w-3.5" /> Sections
          </button>
          <button
            type="button"
            title="Toggle click-to-edit inside live preview"
            onClick={() => {
              setInspectMode((v) => !v);
              setTextEditMode(false);
            }}
            className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium ${
              inspectMode && !textEditMode
                ? 'border-[#003049] bg-[#FFFFFF] text-[#003049]'
                : 'border-[#D4D4D4] bg-white text-[#616161]'
            }`}
          >
            <MousePointerClick className="h-3.5 w-3.5" /> Inspect
          </button>
          <button
            type="button"
            title="Click any text (even 2 letters) inside preview to edit directly"
            onClick={() => setTextEditMode((v) => !v)}
            className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium ${
              textEditMode
                ? 'border-[#059669] bg-[#ECFDF5] text-[#059669]'
                : 'border-[#D4D4D4] bg-white text-[#616161]'
            }`}
          >
            <Type className="h-3.5 w-3.5" /> Edit Text
          </button>
        </div>

        {/* Center: Shopify-style Template Switcher Dropdown with Real DB Counts */}
        <ThemeTemplateDropdown
          templates={templatesData}
          activeTemplate={activeTemplate}
          onSelect={handleSelectTemplate}
          onCreate={handleCreateTemplate}
          onDelete={handleDeleteTemplate}
        />

        <div className="flex items-center gap-1.5">
          <div className="flex items-center rounded border border-[#D4D4D4] bg-[#F6F6F7] p-0.5">
            {([
              { id: 'desktop', icon: Monitor, label: 'Desktop 1280px' },
              { id: 'tablet', icon: Tablet, label: 'Tablet 768px' },
              { id: 'mobile', icon: Smartphone, label: 'Mobile 390px' },
            ] as const).map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  type="button"
                  title={v.label}
                  onClick={() => setViewport(v.id)}
                  className={`cursor-pointer rounded p-1.5 ${viewport === v.id ? 'bg-white shadow-sm' : 'text-[#616161]'}`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>
          <select
            value={zoomMode}
            onChange={(e) => setZoomMode(e.target.value as ZoomMode)}
            className="rounded border border-[#D4D4D4] bg-white px-2.5 py-1 text-[12.5px]"
          >
            <option value="fit">Fit</option>
            <option value="0.65">65%</option>
            <option value="0.75">75%</option>
            <option value="0.85">85%</option>
            <option value="1">100%</option>
          </select>
          <button
            type="button"
            onClick={() => setRightOpen((p) => !p)}
            className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium ${rightOpen ? 'border-[#1A1A1A] bg-[#F1F1F1]' : 'border-[#D4D4D4]'}`}
          >
            <PanelRight className="h-3.5 w-3.5" /> Inspector
          </button>
        </div>
      </div>

      {/* Resource Preview & Assignment Strip for Non-Home Templates */}
      {activeTemplate && activeTemplate.resourceType !== 'home' && activeTemplate.resourceType !== 'cart' && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E3E3] bg-[#FAF8F5] px-3 py-1.5 text-[11.5px]">
          <div className="flex items-center gap-2">
            <span className="font-medium text-[#6D7175]">Previewing:</span>
            <select
              value={previewResourceSlug || previewOptions[0]?.slug || ''}
              onChange={(e) => {
                const nextSlug = e.target.value;
                setPreviewResourceSlug(nextSlug);
                setIframeSrc(computePreviewUrl(activeTemplate, nextSlug, templatesData));
              }}
              className="max-w-[260px] rounded border border-[#D4D4D4] bg-white px-2 py-1 text-[11.5px] text-[#202223]"
            >
              {previewOptions.length === 0 ? (
                <option value="">Default view</option>
              ) : (
                previewOptions.map((opt) => (
                  <option key={opt.id} value={opt.slug}>
                    {opt.title}
                  </option>
                ))
              )}
            </select>
          </div>
          {['product', 'collection', 'page', 'article'].includes(activeTemplate.resourceType) && (
            <button
              type="button"
              onClick={() => setAssignModalOpen(true)}
              className="cursor-pointer rounded border border-[#003049]/30 bg-white px-2.5 py-1 font-medium text-[#003049] hover:bg-[#FFFFFF]"
            >
              Assigned to {activeTemplate.assignedCount} items · Manage
            </button>
          )}
        </div>
      )}

      {toast && (
        <div className="flex items-center justify-center gap-3 bg-[#CDFEE1] px-4 py-1.5 text-[12px] font-medium text-[#0C5132]">
          <span>{toast}</span>
          {undoSnapshot && (
            <button
              type="button"
              onClick={handleUndoReset}
              className="cursor-pointer rounded border border-[#0C5132]/30 bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0C5132] hover:bg-[#F1F1F1]"
            >
              Undo
            </button>
          )}
        </div>
      )}

      {/* 3-PANEL EDITOR WORKSPACE (Desktop inline, Tablet/Mobile overlay drawers) */}
      <div className="relative flex h-[calc(100vh-96px)] min-h-[480px] overflow-hidden pb-16 lg:pb-0">
        {/* LEFT PANEL: Sections | Theme Settings */}
        {leftOpen && (
          <>
            <div
              className="fixed inset-0 z-30 bg-black/35 lg:hidden"
              onClick={() => setLeftOpen(false)}
              aria-hidden="true"
            />
            <aside className="fixed inset-x-0 bottom-0 top-auto z-40 flex max-h-[82vh] w-full shrink-0 flex-col rounded-t-2xl border-t border-[#DCDCDC] bg-white shadow-2xl md:inset-y-0 md:left-0 md:right-auto md:max-h-none md:w-[300px] md:rounded-none md:border-r md:border-t-0 lg:static lg:z-auto lg:w-[276px] lg:shadow-none">
              <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-[#D4D4D4] md:hidden" aria-hidden="true" />
              <div className="flex items-center justify-between border-b border-[#EFEFEF] px-4 py-2.5 lg:hidden">
                <span className="text-[13px] font-semibold text-[#1A1A1A]">Sections &amp; Settings</span>
                <button
                  type="button"
                  onClick={() => setLeftOpen(false)}
                  aria-label="Close sections panel"
                  className="cursor-pointer rounded-lg p-1.5 text-[#616161] hover:bg-[#F1F1F1]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            <div className="grid grid-cols-2 border-b border-[#EFEFEF] text-[13px] font-semibold">
              <button
                type="button"
                onClick={() => setLeftTab('sections')}
                className={`cursor-pointer border-b-2 py-2.5 ${leftTab === 'sections' ? 'border-[#1A1A1A] text-[#1A1A1A]' : 'border-transparent text-[#616161]'}`}
              >
                Sections
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('settings')}
                className={`cursor-pointer border-b-2 py-2.5 ${leftTab === 'settings' ? 'border-[#1A1A1A] text-[#1A1A1A]' : 'border-transparent text-[#616161]'}`}
              >
                Theme Settings
              </button>
            </div>

            {leftTab === 'sections' ? (
              <div className="no-scrollbar flex-1 overflow-y-auto">
                <p className="bg-[#FAFAFA] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                  Header
                </p>
                <div className="divide-y divide-[#F1F1F1]">{headerSections.map(renderSectionRow)}</div>

                <div className="flex items-center justify-between bg-[#FAFAFA] px-3 py-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                    {activeTemplate ? activeTemplate.name : 'Homepage'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAddOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-0.5 text-[10.5px] font-medium text-[#003049] hover:underline"
                  >
                    <Plus className="h-3 w-3" /> Add section
                  </button>
                </div>
                <div className="divide-y divide-[#F1F1F1]">{bodySections.map(renderSectionRow)}</div>

                {(activeTemplate?.resourceType === 'product' ||
                  activeTemplate?.resourceType === 'collection') && (
                  <div className="border-t border-[#EFEFEF] bg-[#FAF8F5]/60 px-3 py-2 text-[11px]">
                    <a
                      href={
                        activeTemplate.resourceType === 'product'
                          ? '/admin/products'
                          : '/admin/categories'
                      }
                      className="font-medium text-[#003049] hover:underline"
                    >
                      {activeTemplate.resourceType === 'product'
                        ? 'Edit product data →'
                        : 'Manage collections →'}
                    </a>
                  </div>
                )}

                <p className="bg-[#FAFAFA] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                  Footer
                </p>
                <div className="divide-y divide-[#F1F1F1]">{footerSections.map(renderSectionRow)}</div>
              </div>
            ) : (
              <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto p-3.5 text-[12px]">
                {/* Per-Page SEO Card */}
                <div className="space-y-2.5 rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] p-3">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#003049]">
                    Page SEO — {activeTemplate ? activeTemplate.name : 'Home page'}
                  </p>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-[#303030]">Meta Title</span>
                    <input
                      type="text"
                      value={templateSeo.metaTitle || ''}
                      onChange={(e) => {
                        setTemplateSeo((prev) => ({ ...prev, metaTitle: e.target.value }));
                        setDirty(true);
                      }}
                      placeholder="Calliro by Hanvika — Fine Jewellery"
                      className="w-full rounded-md border border-[#D4D4D4] bg-white px-2.5 py-1.5 text-[12px] text-[#202223] focus:border-[#003049] focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-[#303030]">Meta Description</span>
                    <textarea
                      rows={2}
                      value={templateSeo.metaDescription || ''}
                      onChange={(e) => {
                        setTemplateSeo((prev) => ({ ...prev, metaDescription: e.target.value }));
                        setDirty(true);
                      }}
                      placeholder="Describe this page for search results…"
                      className="w-full resize-none rounded-md border border-[#D4D4D4] bg-white px-2.5 py-1.5 text-[12px] text-[#202223] focus:border-[#003049] focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-[#303030]">OG Image URL</span>
                      <button
                        type="button"
                        onClick={() => setMediaTarget({ kind: 'og' })}
                        className="cursor-pointer text-[10.5px] font-semibold text-[#003049] hover:underline"
                      >
                        Media Library
                      </button>
                    </div>
                    <input
                      type="text"
                      value={templateSeo.ogImage || ''}
                      onChange={(e) => {
                        setTemplateSeo((prev) => ({ ...prev, ogImage: e.target.value }));
                        setDirty(true);
                      }}
                      placeholder="/images/calliro/..."
                      className="w-full rounded-md border border-[#D4D4D4] bg-white px-2.5 py-1.5 text-[12px] text-[#202223] focus:border-[#003049] focus:outline-none"
                    />
                  </label>
                  {templateSeo.ogImage && (
                    <div className="overflow-hidden rounded border border-[#E3E3E3] bg-white">
                      <img
                        src={templateSeo.ogImage}
                        alt="OG preview"
                        className="h-20 w-full object-cover"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">Colors</p>
                  {([
                    { key: 'primaryColor', label: 'Brand Primary' },
                    { key: 'ivoryColor', label: 'Ivory Surface' },
                    { key: 'accentColor', label: 'Champagne Accent' },
                    { key: 'textColor', label: 'Primary Text' },
                    { key: 'mutedTextColor', label: 'Muted Text' },
                    { key: 'hairlineColor', label: 'Border Hairline' },
                  ] as const).map((c) => (
                    <label key={c.key} className="flex items-center justify-between gap-2">
                      <span className="text-[#303030]">{c.label}</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={themeSettings[c.key]}
                          onChange={(e) => updateThemeToken(c.key, e.target.value)}
                          className="h-6 w-6 cursor-pointer rounded border border-[#D4D4D4]"
                        />
                        <span className="tabular-nums text-[10.5px] text-[#616161]">{themeSettings[c.key]}</span>
                      </div>
                    </label>
                  ))}
                </div>

                <div className="space-y-2.5 border-t border-[#EFEFEF] pt-3">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">Typography</p>
                  <label className="block">
                    <span className="mb-1 block text-[#303030]">Display Font</span>
                    <select
                      value={themeSettings.displayFont}
                      onChange={(e) => updateThemeToken('displayFont', e.target.value)}
                      className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5 text-[11.5px]"
                    >
                      {DISPLAY_FONT_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[#303030]">Body Font</span>
                    <select
                      value={themeSettings.bodyFont}
                      onChange={(e) => updateThemeToken('bodyFont', e.target.value)}
                      className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5 text-[11.5px]"
                    >
                      {BODY_FONT_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </select>
                  </label>
                </div>

                <div className="space-y-2.5 border-t border-[#EFEFEF] pt-3">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">Buttons &amp; Layout</p>
                  <label className="block">
                    <span className="mb-1 block text-[#303030]">Button Shape</span>
                    <select
                      value={themeSettings.buttonStyle}
                      onChange={(e) => updateThemeToken('buttonStyle', e.target.value as ThemeSettings['buttonStyle'])}
                      className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5 text-[11.5px]"
                    >
                      <option value="pill">Pill</option>
                      <option value="rounded">Rounded</option>
                      <option value="sharp">Sharp</option>
                    </select>
                  </label>
                  <label className="block">
                    <div className="mb-1 flex justify-between">
                      <span>Container Width</span>
                      <span className="tabular-nums text-[#616161]">{themeSettings.containerMaxWidthPx}px</span>
                    </div>
                    <input
                      type="range"
                      min={1160}
                      max={1440}
                      step={20}
                      value={themeSettings.containerMaxWidthPx}
                      onChange={(e) => updateThemeToken('containerMaxWidthPx', Number(e.target.value))}
                      className="w-full accent-[#1A1A1A]"
                    />
                  </label>
                </div>

                <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                      Text &amp; Micro-Copy ({Object.keys(themeSettings.textOverrides || {}).length})
                    </p>
                    <button
                      type="button"
                      onClick={() => setTextEditMode(true)}
                      className="cursor-pointer text-[10.5px] font-semibold text-[#059669] hover:underline"
                    >
                      Pick in preview
                    </button>
                  </div>
                  <p className="text-[10.5px] text-[#616161]">
                    Click <strong>Edit Text</strong> above (or double-click any word in the preview) to change any label, button, or word across the site.
                  </p>
                  {Object.entries(themeSettings.textOverrides || {}).map(([orig, val]) => (
                    <div key={orig} className="space-y-1 rounded border border-[#E3E3E3] bg-[#FAFAFA] p-2">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[10px] font-medium text-[#616161]" title={orig}>
                          Original: {orig}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = { ...(themeSettings.textOverrides || {}) };
                            delete next[orig];
                            updateThemeToken('textOverrides', next);
                          }}
                          className="cursor-pointer text-[#616161] hover:text-[#C5283D]"
                          title="Reset to original text"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                      <input
                        value={val}
                        onChange={(e) =>
                          updateThemeToken('textOverrides', {
                            ...(themeSettings.textOverrides || {}),
                            [orig]: e.target.value,
                          })
                        }
                        className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1 text-[11px]"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5 border-t border-[#EFEFEF] pt-3">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">Global Custom CSS</p>
                  <textarea
                    rows={4}
                    value={themeSettings.customCss}
                    onChange={(e) => updateThemeToken('customCss', e.target.value)}
                    placeholder="/* Optional storefront CSS */"
                    className="w-full rounded border border-[#D4D4D4] p-2 text-[11px]"
                  />
                </div>

                <div className="border-t border-[#EFEFEF] pt-3">
                  <PolarisButton
                    size="sm"
                    variant="secondary"
                    className="w-full"
                    onClick={() => setResetConfirm('settings')}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset Theme Settings
                  </PolarisButton>
                </div>
              </div>
            )}
          </aside>
          </>
        )}

        {/* CENTER PANEL: Scaled Live Storefront Preview */}
        <div
          ref={canvasRef}
          className="no-scrollbar relative flex min-w-0 flex-1 items-start justify-center overflow-auto bg-[#E5E5E5] p-3"
        >
          <div
            style={{ width: `${targetWidth * scale}px`, height: `${frameHeight * scale}px` }}
            className="relative shrink-0 overflow-hidden rounded-lg border border-[#CCCCCC] bg-white shadow-lg"
          >
            <iframe
              ref={iframeRef}
              name={PREVIEW_IFRAME_NAME}
              title="Calliro Live Storefront Preview"
              src={iframeSrc}
              style={{
                width: `${targetWidth}px`,
                height: `${frameHeight}px`,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
              className="border-0 bg-white"
            />
          </div>
        </div>

        {/* RIGHT PANEL: Content | Style | Advanced */}
        {rightOpen && (
          <>
            <div
              className="fixed inset-0 z-30 bg-black/35 lg:hidden"
              onClick={() => setRightOpen(false)}
              aria-hidden="true"
            />
            <aside className="fixed inset-x-0 bottom-0 top-auto z-40 flex max-h-[85vh] w-full shrink-0 flex-col rounded-t-2xl border-t border-[#DCDCDC] bg-white shadow-2xl md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[344px] md:rounded-none md:border-l md:border-t-0 lg:static lg:z-auto lg:shadow-none">
              <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-[#D4D4D4] md:hidden" aria-hidden="true" />
              <div className="flex items-start justify-between gap-2 border-b border-[#EFEFEF] px-4 py-3">
                <div className="min-w-0">
                  <p className="mb-0.5 truncate text-[10px] font-medium uppercase tracking-[0.06em] text-[#616161]">
                    {activeTemplate ? activeTemplate.name : 'Home page'}
                    {selected ? ` › ${selected.label}` : ''}
                    {selectedBlock ? ` › ${selectedBlock.label}` : ''}
                  </p>
                  <p className="truncate text-[14px] font-semibold text-[#002235]">
                    {selectedBlock ? selectedBlock.label : selected ? selected.label : 'Select a section'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRightOpen(false)}
                  aria-label="Close inspector panel"
                  className="shrink-0 cursor-pointer rounded p-1 text-[#616161] hover:bg-[#F1F1F1] lg:hidden"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            <div className="grid h-10 grid-cols-3 border-b border-[#EFEFEF] text-[13px] font-semibold">
              {(['content', 'style', 'advanced'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setInspectorTab(tab)}
                  className={`cursor-pointer border-b-2 capitalize ${inspectorTab === tab ? 'border-[#003049] text-[#003049]' : 'border-transparent text-[#616161]'}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto p-4 text-[13.5px]">
              {selectedBlock && selected ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[#EFEFEF] pb-2">
                    <span className="font-semibold text-[#003049]">{selectedBlock.label} Block</span>
                    <button
                      type="button"
                      onClick={() => setSelectedBlockId(null)}
                      className="cursor-pointer text-[11px] text-[#003049] hover:underline"
                    >
                      Back to section
                    </button>
                  </div>
                  {Object.entries(selectedBlock.settings || {}).map(([k, v]) => (
                    <label key={k} className="block">
                      <span className="mb-1 block text-[11px] font-medium capitalize text-[#4A4A4A]">
                        {k.replace(/([A-Z])/g, ' $1')}
                      </span>
                      {typeof v === 'boolean' ? (
                        <input
                          type="checkbox"
                          checked={v}
                          onChange={(e) =>
                            updateBlock(selected.id, selectedBlock.id, {
                              settings: { ...selectedBlock.settings, [k]: e.target.checked },
                            })
                          }
                        />
                      ) : typeof v === 'string' && v.length > 60 ? (
                        <textarea
                          rows={3}
                          value={v}
                          onChange={(e) =>
                            updateBlock(selected.id, selectedBlock.id, {
                              settings: { ...selectedBlock.settings, [k]: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] px-2.5 py-1.5 text-[11.5px]"
                        />
                      ) : (
                        <input
                          type={typeof v === 'number' ? 'number' : 'text'}
                          value={String(v ?? '')}
                          onChange={(e) =>
                            updateBlock(selected.id, selectedBlock.id, {
                              settings: {
                                ...selectedBlock.settings,
                                [k]: typeof v === 'number' ? Number(e.target.value) : e.target.value,
                              },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] px-2.5 py-1.5 text-[11.5px]"
                        />
                      )}
                    </label>
                  ))}
                </div>
              ) : inspectorTab === 'content' && selected ? (
                <ThemeSectionContentInspector
                  section={selected}
                  activeSlideIdx={activeSlideIdx}
                  setActiveSlideIdx={setActiveSlideIdx}
                  updateSection={updateSection}
                  updateSlide={updateSlide}
                  addSlide={addSlide}
                  duplicateSlide={duplicateSlide}
                  deleteSlide={deleteSlide}
                  onPickMedia={setMediaTarget}
                />
              ) : null}

              {inspectorTab === 'style' && selected && (
                <div className="space-y-3">
                  <label className="flex items-center justify-between">
                    <span>Background Color</span>
                    <input type="color" value={selected.style?.backgroundColor || '#FFFFFF'} onChange={(e) => updateStyle({ backgroundColor: e.target.value })} className="h-6 w-8 cursor-pointer rounded border border-[#D4D4D4]" />
                  </label>
                  <label className="flex items-center justify-between">
                    <span>Heading Color</span>
                    <input type="color" value={selected.style?.headingColor || '#24211F'} onChange={(e) => updateStyle({ headingColor: e.target.value })} className="h-6 w-8 cursor-pointer rounded border border-[#D4D4D4]" />
                  </label>
                  <label className="block">
                    <div className="mb-1 flex justify-between">
                      <span>Heading Size</span>
                      <span className="tabular-nums text-[#616161]">{selected.style?.headingSizePx ?? 56}px</span>
                    </div>
                    <input type="range" min={24} max={84} value={selected.style?.headingSizePx ?? 56} onChange={(e) => updateStyle({ headingSizePx: Number(e.target.value) })} className="w-full accent-[#1A1A1A]" />
                  </label>
                  <label className="block">
                    <div className="mb-1 flex justify-between">
                      <span>Top Padding</span>
                      <span className="tabular-nums text-[#616161]">{selected.style?.paddingTopPx ?? 64}px</span>
                    </div>
                    <input type="range" min={0} max={160} step={4} value={selected.style?.paddingTopPx ?? 64} onChange={(e) => updateStyle({ paddingTopPx: Number(e.target.value) })} className="w-full accent-[#1A1A1A]" />
                  </label>
                  <label className="block">
                    <div className="mb-1 flex justify-between">
                      <span>Bottom Padding</span>
                      <span className="tabular-nums text-[#616161]">{selected.style?.paddingBottomPx ?? 64}px</span>
                    </div>
                    <input type="range" min={0} max={160} step={4} value={selected.style?.paddingBottomPx ?? 64} onChange={(e) => updateStyle({ paddingBottomPx: Number(e.target.value) })} className="w-full accent-[#1A1A1A]" />
                  </label>
                  {selected.type === 'hero' && activeSlide && (
                    <>
                      <label className="flex items-center justify-between">
                        <span>Overlay Color</span>
                        <input type="color" value={activeSlide.overlayColor || '#181210'} onChange={(e) => updateSlide({ overlayColor: e.target.value })} className="h-6 w-8 cursor-pointer rounded border border-[#D4D4D4]" />
                      </label>
                      <label className="block">
                        <div className="mb-1 flex justify-between">
                          <span>Overlay Opacity</span>
                          <span className="tabular-nums text-[#616161]">{activeSlide.overlayOpacity ?? 55}%</span>
                        </div>
                        <input type="range" min={0} max={85} value={activeSlide.overlayOpacity ?? 55} onChange={(e) => updateSlide({ overlayOpacity: Number(e.target.value) })} className="w-full accent-[#1A1A1A]" />
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Focal Point</span>
                        <select value={activeSlide.focalPoint || 'top'} onChange={(e) => updateSlide({ focalPoint: e.target.value as HeroSlide['focalPoint'] })} className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5">
                          <option value="top">Top</option>
                          <option value="center">Center</option>
                          <option value="bottom">Bottom</option>
                          <option value="left">Left</option>
                          <option value="right">Right</option>
                        </select>
                      </label>
                    </>
                  )}
                  {selected.type === 'collections' && (
                    <div className="space-y-3 border-t border-[#EFEFEF] pt-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#003049]">
                        Spotlight Accordion
                      </p>
                      <label className="block">
                        <span className="mb-1 block">Layout Mode</span>
                        <select
                          value={selected.config?.layoutMode || 'split_accordion'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), layoutMode: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="split_accordion">Split Spotlight Accordion (Default)</option>
                          <option value="carousel">Classic Carousel</option>
                          <option value="grid">Editorial Grid</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Media Column Side</span>
                        <select
                          value={selected.config?.mediaSide || 'right'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), mediaSide: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="right">Media Right (Default)</option>
                          <option value="left">Media Left</option>
                        </select>
                      </label>
                      <label className="block">
                        <div className="mb-1 flex justify-between">
                          <span>Spotlight Inset Horizontal</span>
                          <span className="tabular-nums text-[#616161]">{selected.config?.insetHorizontalPct ?? 19}%</span>
                        </div>
                        <input
                          type="range"
                          min={5}
                          max={32}
                          value={selected.config?.insetHorizontalPct ?? 19}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), insetHorizontalPct: Number(e.target.value) },
                            })
                          }
                          className="w-full accent-[#003049]"
                        />
                      </label>
                      <label className="block">
                        <div className="mb-1 flex justify-between">
                          <span>Spotlight Inset Vertical</span>
                          <span className="tabular-nums text-[#616161]">{selected.config?.insetVerticalPct ?? 19}%</span>
                        </div>
                        <input
                          type="range"
                          min={5}
                          max={32}
                          value={selected.config?.insetVerticalPct ?? 19}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), insetVerticalPct: Number(e.target.value) },
                            })
                          }
                          className="w-full accent-[#003049]"
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>Auto-Rotate Collections</span>
                        <input
                          type="checkbox"
                          checked={selected.config?.autoCycle ?? true}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), autoCycle: e.target.checked },
                            })
                          }
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Rotation Interval</span>
                        <select
                          value={String(selected.config?.autoCycleSeconds ?? 3.5)}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: {
                                ...(selected.config || {}),
                                autoCycleSeconds: Number(e.target.value),
                              },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="3">3 seconds</option>
                          <option value="3.5">3.5 seconds (Default)</option>
                          <option value="4">4 seconds</option>
                          <option value="5">5 seconds</option>
                        </select>
                      </label>
                      <label className="block">
                        <div className="mb-1 flex justify-between">
                          <span>Outer Grayscale</span>
                          <span className="tabular-nums text-[#616161]">{selected.config?.grayscalePct ?? 100}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={selected.config?.grayscalePct ?? 100}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), grayscalePct: Number(e.target.value) },
                            })
                          }
                          className="w-full accent-[#003049]"
                        />
                      </label>
                      <label className="block">
                        <div className="mb-1 flex justify-between">
                          <span>Outer Brightness</span>
                          <span className="tabular-nums text-[#616161]">{selected.config?.brightnessPct ?? 84}%</span>
                        </div>
                        <input
                          type="range"
                          min={50}
                          max={120}
                          value={selected.config?.brightnessPct ?? 84}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), brightnessPct: Number(e.target.value) },
                            })
                          }
                          className="w-full accent-[#003049]"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Focal Point</span>
                        <input
                          type="text"
                          value={selected.config?.focalPoint || '50% 42%'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), focalPoint: e.target.value },
                            })
                          }
                          placeholder="50% 42%"
                          className="w-full rounded border border-[#D4D4D4] px-2.5 py-1.5 text-[12px]"
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>Hairline Frame Border</span>
                        <input
                          type="checkbox"
                          checked={selected.config?.showFrameBorder !== false}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), showFrameBorder: e.target.checked },
                            })
                          }
                        />
                      </label>
                    </div>
                  )}
                  {selected.type === 'featured_products' && (
                    <div className="space-y-3 border-t border-[#EFEFEF] pt-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#003049]">
                        Editorial Collage &amp; Scroller
                      </p>
                      <label className="block">
                        <span className="mb-1 block">Layout Style</span>
                        <select
                          value={selected.config?.layoutStyle || 'editorial_collage'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), layoutStyle: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="editorial_collage">Editorial Collage (Default)</option>
                          <option value="classic_carousel">Classic Product Cards</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Tile Radius (Editorial Collage)</span>
                        <select
                          value={selected.config?.tileRadius || 'sharp'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), tileRadius: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="sharp">Sharp (2px)</option>
                          <option value="soft">Soft (8px)</option>
                        </select>
                      </label>
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>Show Category Tabs</span>
                        <input
                          type="checkbox"
                          checked={selected.config?.showCategoryTabs !== false}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), showCategoryTabs: e.target.checked },
                            })
                          }
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>Enable Staggered Parallax</span>
                        <input
                          type="checkbox"
                          checked={selected.config?.enableParallax !== false}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), enableParallax: e.target.checked },
                            })
                          }
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Side Editorial Image URL</span>
                        <input
                          type="text"
                          value={selected.config?.sideImageUrl || '/images/calliro/cat-engagement-rings.avif'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), sideImageUrl: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] px-2.5 py-1.5 text-[12px]"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Scatter Intensity</span>
                        <select
                          value={selected.config?.scatterIntensity || 'bold'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), scatterIntensity: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="bold">Bold (Default)</option>
                          <option value="subtle">Subtle</option>
                        </select>
                      </label>
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>Show Background Watermark</span>
                        <input
                          type="checkbox"
                          checked={selected.config?.showWatermark !== false}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), showWatermark: e.target.checked },
                            })
                          }
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>Hover Spotlight Effect</span>
                        <input
                          type="checkbox"
                          checked={selected.config?.hoverSpotlight !== false}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), hoverSpotlight: e.target.checked },
                            })
                          }
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Layout Mode</span>
                        <select
                          value={selected.config?.layoutMode || 'sticky_horizontal'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), layoutMode: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="sticky_horizontal">Sticky Horizontal Scroll (Desktop)</option>
                          <option value="carousel">Horizontal Carousel</option>
                          <option value="grid">Standard Grid</option>
                        </select>
                      </label>
                      <label className="block">
                        <div className="mb-1 flex justify-between">
                          <span>Scroll Speed Multiplier</span>
                          <span className="tabular-nums text-[#616161]">{(selected.config?.runwayMultiplier ?? 1).toFixed(1)}×</span>
                        </div>
                        <input
                          type="range"
                          min={0.8}
                          max={1.6}
                          step={0.1}
                          value={selected.config?.runwayMultiplier ?? 1}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), runwayMultiplier: Number(e.target.value) },
                            })
                          }
                          className="w-full accent-[#003049]"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Desktop Card Width</span>
                        <select
                          value={String(selected.config?.cardWidthPx ?? 320)}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), cardWidthPx: Number(e.target.value) },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="280">Compact (280px)</option>
                          <option value="320">Balanced (320px)</option>
                          <option value="360">Editorial Large (360px)</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Card Image Ratio</span>
                        <select
                          value={selected.config?.imageRatio || 'portrait'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), imageRatio: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="portrait">Portrait (4:5)</option>
                          <option value="square">Square (1:1)</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Card Image Fit</span>
                        <select
                          value={selected.config?.imageFit || 'cover'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), imageFit: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="cover">Cover</option>
                          <option value="contain">Contain (Cutout Mode)</option>
                        </select>
                      </label>
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>Show Category Label</span>
                        <input
                          type="checkbox"
                          checked={selected.config?.showCategoryLabel ?? true}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), showCategoryLabel: e.target.checked },
                            })
                          }
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>Show Quick-Add Bag Button</span>
                        <input
                          type="checkbox"
                          checked={selected.config?.showQuickAddBag ?? true}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), showQuickAddBag: e.target.checked },
                            })
                          }
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>Show Progress Hairline</span>
                        <input
                          type="checkbox"
                          checked={selected.config?.showProgressBar !== false}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), showProgressBar: e.target.checked },
                            })
                          }
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>Show Arrow Controls</span>
                        <input
                          type="checkbox"
                          checked={selected.config?.showArrows !== false}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), showArrows: e.target.checked },
                            })
                          }
                        />
                      </label>
                    </div>
                  )}
                  {selected.type === 'curated_looks' && (
                    <div className="space-y-3 border-t border-[#EFEFEF] pt-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#003049]">
                        Lookbook Showcase
                      </p>
                      <label className="flex items-center justify-between">
                        <span>Backdrop Color</span>
                        <input
                          type="color"
                          value={selected.config?.backdropColor || '#3A2922'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), backdropColor: e.target.value },
                            })
                          }
                          className="h-6 w-8 cursor-pointer rounded border border-[#D4D4D4]"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Card Surface Style</span>
                        <select
                          value={selected.config?.cardSurface || 'frosted_ivory'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), cardSurface: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="frosted_ivory">Frosted Ivory</option>
                          <option value="solid_ivory">Solid Ivory</option>
                          <option value="dark_translucent">Dark Translucent</option>
                        </select>
                      </label>
                      <label className="flex items-center justify-between">
                        <span>Connector Line Color</span>
                        <input
                          type="color"
                          value={selected.config?.lineColor || '#E6DDD0'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), lineColor: e.target.value },
                            })
                          }
                          className="h-6 w-8 cursor-pointer rounded border border-[#D4D4D4]"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Reticle Style</span>
                        <select
                          value={selected.config?.reticleStyle || 'square'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), reticleStyle: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="square">Square Hairline (Default)</option>
                          <option value="dot">Minimal Dot</option>
                        </select>
                      </label>
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>Show &ldquo;Shop Entire Look&rdquo;</span>
                        <input
                          type="checkbox"
                          checked={selected.config?.showShopLookCta !== false}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), showShopLookCta: e.target.checked },
                            })
                          }
                        />
                      </label>
                    </div>
                  )}
                  {selected.type === 'diamond_shapes' && (
                    <div className="space-y-3 border-t border-[#EFEFEF] pt-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#003049]">
                        Shape Carousel & Videos
                      </p>
                      <label className="block">
                        <span className="mb-1 block">Layout Mode (10 Shapes)</span>
                        <select
                          value={selected.config?.gridLayout || 'carousel'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), gridLayout: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="carousel">Carousel with Arrows (Default)</option>
                          <option value="grid_5x2">Balanced 5×2 Grid</option>
                          <option value="single_row">Single Row (10 Across)</option>
                        </select>
                      </label>
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>Show Arrows</span>
                        <input
                          type="checkbox"
                          checked={selected.config?.showArrows ?? true}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), showArrows: e.target.checked },
                            })
                          }
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>Show Pagination Dots</span>
                        <input
                          type="checkbox"
                          checked={selected.config?.showDots ?? true}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), showDots: e.target.checked },
                            })
                          }
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between">
                        <span>Loop on Arrows</span>
                        <input
                          type="checkbox"
                          checked={Boolean(selected.config?.loopOnArrows)}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), loopOnArrows: e.target.checked },
                            })
                          }
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 flex items-center justify-between">
                          <span>Visible Shapes Desktop</span>
                          <span className="tabular-nums text-[#003049]">
                            {Math.round(Number(selected.config?.visibleShapesDesktop) || 6)}
                          </span>
                        </span>
                        <select
                          value={String(
                            Math.max(4, Math.min(8, Math.round(Number(selected.config?.visibleShapesDesktop) || 6)))
                          )}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: {
                                ...(selected.config || {}),
                                visibleShapesDesktop: Number(e.target.value),
                              },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="4">4 shapes</option>
                          <option value="5">5 shapes</option>
                          <option value="6">6 shapes (Default)</option>
                          <option value="7">7 shapes</option>
                          <option value="8">8 shapes</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Arrow Step</span>
                        <select
                          value={String(Number(selected.config?.arrowStep) || 2)}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: {
                                ...(selected.config || {}),
                                arrowStep: Number(e.target.value),
                              },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="1">1 shape per click</option>
                          <option value="2">2 shapes per click (Default)</option>
                          <option value="3">3 shapes per click</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Playback Mode</span>
                        <select
                          value={selected.config?.playbackMode || 'visible'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), playbackMode: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="visible">Play When Visible (Default)</option>
                          <option value="hover">Play on Hover</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Blend Mode</span>
                        <select
                          value={selected.config?.blendMode || 'multiply'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), blendMode: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="multiply">Multiply (White BG → Seamless Ivory)</option>
                          <option value="normal">Normal (Exact Match / Transparent WebM)</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Tile Fit</span>
                        <select
                          value={selected.config?.tileFit || 'contain'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), tileFit: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="contain">Contain</option>
                          <option value="cover">Cover</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block">Size Scale (Grid Modes)</span>
                        <select
                          value={selected.config?.sizeScale || 'balanced'}
                          onChange={(e) =>
                            updateSection(selected.id, {
                              config: { ...(selected.config || {}), sizeScale: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[#D4D4D4] bg-white px-2 py-1.5"
                        >
                          <option value="compact">Compact</option>
                          <option value="balanced">Balanced</option>
                          <option value="large">Large</option>
                        </select>
                      </label>
                    </div>
                  )}
                </div>
              )}

              {inspectorTab === 'advanced' && selected && (
                <div className="space-y-3">
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>Visible on Storefront</span>
                    <input type="checkbox" checked={selected.visible} onChange={(e) => updateSection(selected.id, { visible: e.target.checked })} />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>Hide on Desktop</span>
                    <input type="checkbox" checked={Boolean(selected.advanced?.hideOnDesktop)} onChange={(e) => updateAdvanced({ hideOnDesktop: e.target.checked })} />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>Hide on Mobile</span>
                    <input type="checkbox" checked={Boolean(selected.advanced?.hideOnMobile)} onChange={(e) => updateAdvanced({ hideOnMobile: e.target.checked })} />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-medium">Scoped Custom CSS</span>
                    <textarea rows={4} value={selected.advanced?.customCss || ''} onChange={(e) => updateAdvanced({ customCss: e.target.value })} placeholder="/* Section-specific CSS */" className="w-full rounded border border-[#D4D4D4] p-2 text-[11px]" />
                  </label>
                </div>
              )}
            </div>

            {selected && (
              <div className="shrink-0 border-t border-[#DBE2E6] bg-white px-4 py-3">
                <button
                  type="button"
                  onClick={() => setResetConfirm('section')}
                  className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#D4D4D4] bg-white px-3.5 py-2 text-[13px] font-medium text-[#002235] transition-colors hover:border-[#003049] hover:text-[#003049]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset section</span>
                </button>
              </div>
            )}
          </aside>
          </>
        )}
      </div>

      <ThemeSectionLibraryModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onPick={addSectionFromLibrary}
      />

      <ThemeVersionHistoryModal
        open={versionHistoryOpen}
        onClose={() => setVersionHistoryOpen(false)}
        templateId={activeTemplate?.id ?? null}
        templateName={activeTemplate?.name || 'Home page'}
        token={token}
        onRestored={async () => {
          if (activeTemplate) {
            await loadTemplateById(activeTemplate);
            notify('Snapshot restored to Draft. Preview & click Publish when ready.');
          }
        }}
      />

      {activeTemplate &&
        ['product', 'collection', 'page', 'article'].includes(activeTemplate.resourceType) && (
          <ThemeAssignResourcesModal
            open={assignModalOpen}
            onClose={() => setAssignModalOpen(false)}
            templateName={activeTemplate.name}
            resources={(() => {
              const raw =
                templatesData?.resources?.[
                  activeTemplate.resourceType as 'product' | 'collection' | 'page' | 'article'
                ];
              return Array.isArray(raw) ? raw : [];
            })()}
            assignedIds={assignedIds}
            isDefault={activeTemplate.isDefault}
            onSave={handleSaveAssignments}
          />
        )}

      <ConfirmDialog
        open={resetConfirm !== null}
        title={
          resetConfirm === 'all'
            ? 'Reset entire theme to default?'
            : resetConfirm === 'settings'
              ? 'Reset global theme settings?'
              : `Reset "${selected?.label || 'section'}" to default?`
        }
        description={
          resetConfirm === 'all'
            ? 'Restores Announcement Bar, Header, Homepage Sections, Footer, and Global Theme Settings to Calliro’s original defaults. Changes load as a Draft first — your live storefront stays untouched until you click Publish. Products, orders, collections, and media files are never deleted.'
            : resetConfirm === 'settings'
              ? 'Restores original Calliro brand colors, fonts, button shape, layout width, and clears global Custom CSS as a Draft. Your live site and catalog data stay untouched.'
              : 'Restores only this section’s Content, Style, and Advanced settings back to Calliro’s default preset as a Draft (custom sections reset Style & Advanced only). All other sections and catalog data remain untouched.'
        }
        confirmLabel="Reset as Draft"
        onCancel={() => setResetConfirm(null)}
        onConfirm={() => {
          if (resetConfirm) performReset(resetConfirm);
        }}
      />

      <MediaPickerModal
        open={mediaTarget !== null}
        token={token}
        onClose={() => setMediaTarget(null)}
        onSelect={(url) => {
          if (mediaTarget?.kind === 'desktop') updateSlide({ desktopImage: url });
          else if (mediaTarget?.kind === 'mobile') updateSlide({ mobileImage: url });
          else if (mediaTarget?.kind === 'logo' && selected) updateSection(selected.id, { config: { ...(selected.config || {}), logoUrl: url } });
          else if (mediaTarget?.kind === 'auth_modal' && selected) updateSection(selected.id, { config: { ...(selected.config || {}), authModalImage: url } });
          else if (mediaTarget?.kind === 'promo_banner' && selected) updateSection(selected.id, { config: { ...(selected.config || {}), promoBannerImage: url } });
          else if (mediaTarget?.kind === 'og') { setTemplateSeo((prev) => ({ ...prev, ogImage: url })); setDirty(true); }
          else if (mediaTarget?.kind === 'section' && selected) updateSection(selected.id, { mediaUrl: url });
          else if (mediaTarget?.kind === 'card_item' && selected) {
            const currItems = Array.isArray(selected.config?.items) ? [...selected.config.items] : [];
            if (currItems[mediaTarget.itemIndex]) {
              currItems[mediaTarget.itemIndex] = {
                ...currItems[mediaTarget.itemIndex],
                image: url,
              };
              updateSection(selected.id, {
                config: { ...(selected.config || {}), items: currItems },
              });
            }
          }
        }}
      />
    </AdminShell>
  );
}
