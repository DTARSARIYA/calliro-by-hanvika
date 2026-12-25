import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Monitor,
  MoreHorizontal,
  PanelLeft,
  PanelRight,
  Plus,
  RotateCcw,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  ConfirmDialog,
  MediaPickerModal,
  PolarisButton,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { ThemeSectionContentInspector } from '@/components/admin/ThemeSectionContentInspector';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { apiFetch } from '@/lib/api';
import {
  BODY_FONT_OPTIONS,
  cloneDefaultSectionByIdOrType,
  cloneDefaultTheme,
  cloneDefaultThemeSettings,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_THEME_SETTINGS,
  DISPLAY_FONT_OPTIONS,
  type HeroSlide,
  type SectionAdvancedSettings,
  type SectionStyleSettings,
  type ThemeSection,
  type ThemeSettings,
} from '@/types/theme';

const VIEWPORT_WIDTHS = {
  desktop: 1440,
  tablet: 768,
  mobile: 390,
};

type ZoomMode = 'fit' | '0.5' | '0.75' | '1';

const ADDABLE_TYPES: Array<{ type: ThemeSection['type']; label: string }> = [
  { type: 'editorial_banner', label: 'Editorial Image + Text' },
  { type: 'spotlight_banner', label: 'Bridal / Spotlight Banner' },
  { type: 'featured_products', label: 'Featured Product Carousel' },
  { type: 'newsletter', label: 'Newsletter Signup' },
  { type: 'style_guide', label: 'Style Guide Highlights' },
];

export default function ThemeCustomizerPage() {
  const { token } = useAdminAuth();
  const [sections, setSections] = useState<ThemeSection[]>(DEFAULT_HOMEPAGE_SECTIONS);
  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(DEFAULT_THEME_SETTINGS);
  const [selectedId, setSelectedId] = useState<string>('sec-hero');
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  // Panel & viewport controls
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [leftTab, setLeftTab] = useState<'sections' | 'settings'>('sections');
  const [inspectorTab, setInspectorTab] = useState<'content' | 'style' | 'advanced'>('content');
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [zoomMode, setZoomMode] = useState<ZoomMode>('fit');

  const [dirty, setDirty] = useState(false);
  const [hasDraftChanges, setHasDraftChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<{ sections: ThemeSection[]; settings: ThemeSettings } | null>(null);
  const [resetMenuOpen, setResetMenuOpen] = useState(false);
  const [resetConfirm, setResetConfirm] = useState<null | 'section' | 'settings' | 'all'>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<null | { kind: 'desktop' | 'mobile' | 'section' | 'logo' }>(null);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 720, height: 640 });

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

  const loadTheme = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch<{
        draft: ThemeSection[];
        settings?: ThemeSettings | null;
        hasDraftChanges: boolean;
      }>('/admin/cms/theme/home', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.settings) {
        setThemeSettings({ ...DEFAULT_THEME_SETTINGS, ...res.data.settings });
      }
      if (res.data.draft && res.data.draft.length > 0) {
        setSections(res.data.draft);
        const hero = res.data.draft.find((s) => s.type === 'hero');
        if (hero) setSelectedId(hero.id);
        setHasDraftChanges(res.data.hasDraftChanges);
        return;
      }
      // Hydrate Hero slides from live cms_sections if no draft yet
      const cmsRes = await apiFetch<
        Array<{ id: number; sectionType: string; title: string | null; subtitle: string | null; mediaUrl: string | null; ctaLabel: string | null; ctaHref: string | null }>
      >('/cms/home');
      const liveHeroes = cmsRes.data.filter((h) => h.sectionType === 'hero' && h.title);
      if (liveHeroes.length > 0) {
        const mappedSlides: HeroSlide[] = liveHeroes.map((h, i) => ({
          id: `slide-${h.id}`,
          eyebrow: i === 0 ? 'Featured Collection' : 'Bridal Heritage',
          heading: h.title || '',
          body: h.subtitle || '',
          ctaLabel: h.ctaLabel || 'Explore Jewellery',
          ctaHref: h.ctaHref || '/jewelry',
          secondaryLabel: 'Book a Visit',
          secondaryHref: '/appointments',
          desktopImage: h.mediaUrl || '',
          mobileImage: h.mediaUrl || '',
          textAlign: 'left',
          overlayOpacity: 55,
          overlayColor: '#181210',
          textColor: 'light',
          focalPoint: 'top',
        }));
        setSections(
          DEFAULT_HOMEPAGE_SECTIONS.map((s) =>
            s.type === 'hero' ? { ...s, slides: mappedSlides } : s
          )
        );
      }
    } catch {
      // Keep defaults
    }
  }, [token]);

  useEffect(() => {
    loadTheme();
  }, [loadTheme]);

  // Real-time push to preview iframe
  const pushPreview = useCallback(
    (nextSections: ThemeSection[], nextSettings: ThemeSettings, slideIdx: number) => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      win.postMessage(
        {
          type: 'CALLIRO_THEME_PREVIEW',
          sections: nextSections,
          settings: nextSettings,
          activeHeroSlideIndex: slideIdx,
        },
        window.location.origin
      );
    },
    []
  );

  useEffect(() => {
    pushPreview(sections, themeSettings, activeSlideIdx);
  }, [sections, themeSettings, activeSlideIdx, pushPreview]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === 'CALLIRO_PREVIEW_READY') {
        pushPreview(sections, themeSettings, activeSlideIdx);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [sections, themeSettings, activeSlideIdx, pushPreview]);

  const selected = sections.find((s) => s.id === selectedId) || sections[0] || null;
  const activeSlides = selected?.type === 'hero' ? selected.slides || [] : [];
  const activeSlide = activeSlides[activeSlideIdx] || activeSlides[0] || null;

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }

  function updateSection(id: string, patch: Partial<ThemeSection>) {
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
      await apiFetch('/admin/cms/theme/home', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ sections, settings: themeSettings }),
      });
      setDirty(false);
      setHasDraftChanges(true);
      notify('Draft saved. Live storefront is unchanged until published.');
    } finally {
      setSaving(false);
    }
  }

  async function publishLive() {
    if (!token) return;
    setPublishing(true);
    try {
      await apiFetch('/admin/cms/theme/home', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ sections, settings: themeSettings }),
      });
      await apiFetch('/admin/cms/theme/home/publish', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      setDirty(false);
      setHasDraftChanges(false);
      notify('Published live to storefront.');
    } finally {
      setPublishing(false);
    }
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

  const renderSectionRow = (sec: ThemeSection) => {
    const isSel = sec.id === selected?.id;
    return (
      <div
        key={sec.id}
        onClick={() => setSelectedId(sec.id)}
        className={`flex cursor-pointer items-center justify-between gap-1 px-3 py-2 transition-colors ${
          isSel ? 'bg-[#F1F1F1]' : 'hover:bg-[#FAFAFA]'
        }`}
      >
        <div className="min-w-0">
          <p className={`truncate text-[12px] font-medium ${sec.visible ? 'text-[#1A1A1A]' : 'text-[#8A8A8A] line-through'}`}>
            {sec.label}
          </p>
        </div>
        <div className="flex shrink-0 items-center" onClick={(e) => e.stopPropagation()}>
          {(!sec.group || sec.group === 'body') && (
            <>
              <button type="button" onClick={() => moveSection(sec.id, -1)} className="cursor-pointer rounded p-0.5 text-[#616161] hover:bg-[#E3E3E3]">
                <ArrowUp className="h-3 w-3" />
              </button>
              <button type="button" onClick={() => moveSection(sec.id, 1)} className="cursor-pointer rounded p-0.5 text-[#616161] hover:bg-[#E3E3E3]">
                <ArrowDown className="h-3 w-3" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => updateSection(sec.id, { visible: !sec.visible })}
            className="cursor-pointer rounded p-0.5 text-[#616161] hover:bg-[#E3E3E3]"
          >
            {sec.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
          </button>
        </div>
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
            title={sidebarCollapsed ? 'Show Admin Sidebar' : 'Hide Admin Sidebar'}
            onClick={() => setSidebarCollapsed((p) => !p)}
            className="hidden cursor-pointer items-center gap-1 rounded-lg border border-white/20 px-2 py-1 text-[11px] text-white/85 hover:bg-white/10 md:inline-flex"
          >
            <PanelLeft className="h-3.5 w-3.5" />
            <span>{sidebarCollapsed ? 'Sidebar' : 'Focus'}</span>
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
      {/* Secondary Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCDCDC] bg-white px-3 py-1.5 text-[12px]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLeftOpen((p) => !p)}
            className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium ${leftOpen ? 'border-[#1A1A1A] bg-[#F1F1F1]' : 'border-[#D4D4D4]'}`}
          >
            <PanelLeft className="h-3.5 w-3.5" /> Sections
          </button>
          <div className="flex items-center rounded border border-[#D4D4D4] bg-[#F6F6F7] p-0.5">
            {([
              { id: 'desktop', icon: Monitor },
              { id: 'tablet', icon: Tablet },
              { id: 'mobile', icon: Smartphone },
            ] as const).map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setViewport(v.id)}
                  className={`cursor-pointer rounded p-1 ${viewport === v.id ? 'bg-white shadow-sm' : 'text-[#616161]'}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}
          </div>
          <select
            value={zoomMode}
            onChange={(e) => setZoomMode(e.target.value as ZoomMode)}
            className="rounded border border-[#D4D4D4] bg-white px-2 py-1 text-[11px]"
          >
            <option value="fit">Fit</option>
            <option value="0.5">50%</option>
            <option value="0.75">75%</option>
            <option value="1">100%</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => setRightOpen((p) => !p)}
          className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium ${rightOpen ? 'border-[#1A1A1A] bg-[#F1F1F1]' : 'border-[#D4D4D4]'}`}
        >
          <PanelRight className="h-3.5 w-3.5" /> Inspector
        </button>
      </div>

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

      {/* 3-PANEL EDITOR WORKSPACE */}
      <div className="flex h-[calc(100vh-96px)] min-h-0 overflow-hidden">
        {/* LEFT PANEL: Sections | Theme Settings */}
        {leftOpen && (
          <aside className="flex w-[240px] shrink-0 flex-col border-r border-[#DCDCDC] bg-white">
            <div className="grid grid-cols-2 border-b border-[#EFEFEF] text-[12px] font-medium">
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
                    Homepage
                  </span>
                  <button
                    type="button"
                    onClick={() => setAddOpen((p) => !p)}
                    className="inline-flex cursor-pointer items-center gap-0.5 text-[10.5px] font-medium text-[#1A1A1A] hover:underline"
                  >
                    <Plus className="h-3 w-3" /> Add
                  </button>
                </div>
                {addOpen && (
                  <div className="border-b border-[#EFEFEF] bg-[#F6F6F7] p-2">
                    {ADDABLE_TYPES.map((t) => (
                      <button
                        key={t.type}
                        type="button"
                        onClick={() => {
                          const id = `sec-${Date.now()}`;
                          setSections((prev) => [...prev, { id, type: t.type, label: t.label, group: 'body', visible: true, heading: t.label, background: 'white' }]);
                          setSelectedId(id);
                          setAddOpen(false);
                          setDirty(true);
                        }}
                        className="block w-full cursor-pointer rounded px-2 py-1 text-left text-[11.5px] hover:bg-white"
                      >
                        + {t.label}
                      </button>
                    ))}
                  </div>
                )}
                <div className="divide-y divide-[#F1F1F1]">{bodySections.map(renderSectionRow)}</div>

                <p className="bg-[#FAFAFA] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                  Footer
                </p>
                <div className="divide-y divide-[#F1F1F1]">{footerSections.map(renderSectionRow)}</div>
              </div>
            ) : (
              <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto p-3.5 text-[12px]">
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
              title="Calliro Live Storefront Preview"
              src="/?preview=draft"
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
          <aside className="flex w-[300px] shrink-0 flex-col border-l border-[#DCDCDC] bg-white">
            <div className="border-b border-[#EFEFEF] px-3.5 py-2.5">
              <p className="truncate text-[12.5px] font-semibold text-[#1A1A1A]">
                {selected ? selected.label : 'Select a section'}
              </p>
            </div>
            <div className="grid grid-cols-3 border-b border-[#EFEFEF] text-[11.5px] font-medium">
              {(['content', 'style', 'advanced'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setInspectorTab(tab)}
                  className={`cursor-pointer border-b-2 py-2 capitalize ${inspectorTab === tab ? 'border-[#1A1A1A] text-[#1A1A1A]' : 'border-transparent text-[#616161]'}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="no-scrollbar flex-1 space-y-3.5 overflow-y-auto p-3.5 text-[12px]">
              {inspectorTab === 'content' && selected && (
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
              )}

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
              <div className="border-t border-[#EFEFEF] bg-[#FAFAFA] px-3.5 py-2.5">
                <button
                  type="button"
                  onClick={() => setResetConfirm('section')}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#D4D4D4] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#4A4A4A] transition-colors hover:border-[#1A1A1A] hover:text-[#1A1A1A]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset section</span>
                </button>
              </div>
            )}
          </aside>
        )}
      </div>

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
          else if (mediaTarget?.kind === 'section' && selected) updateSection(selected.id, { mediaUrl: url });
        }}
      />
    </AdminShell>
  );
}
