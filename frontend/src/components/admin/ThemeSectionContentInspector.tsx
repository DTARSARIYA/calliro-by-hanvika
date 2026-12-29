import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Image as ImageIcon,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { PolarisButton } from '@/components/admin/AdminPrimitives';
import { QUICK_LINKS, type HeroSlide, type ThemeSection } from '@/types/theme';

const DEFAULT_PROMISES = [
  { id: 'p-1', icon: 'Gem', title: 'Lab-Grown Diamond Jewellery', subtitle: 'Ethically grown fine diamonds' },
  { id: 'p-2', icon: 'ShieldCheck', title: 'Verified Certificates Only', subtitle: 'IGI / SGL backed records' },
  { id: 'p-3', icon: 'IndianRupee', title: 'Clear INR Price Breakup', subtitle: 'Transparent metal & diamond value' },
  { id: 'p-4', icon: 'Calendar', title: 'Private Video Appointments', subtitle: 'One-on-one specialist styling' },
];

const DEFAULT_SHAPES = [
  { id: 'emerald', name: 'Emerald', href: '/jewelry?shape=Emerald', visible: true, videoScale: 1 },
  { id: 'oval', name: 'Oval', href: '/jewelry?shape=Oval', visible: true, videoScale: 1 },
  { id: 'cushion', name: 'Cushion', href: '/jewelry?shape=Cushion', visible: true, videoScale: 1.06 },
  { id: 'round', name: 'Round', href: '/jewelry?shape=Round', visible: true, videoScale: 1.06 },
  { id: 'princess', name: 'Princess', href: '/jewelry?shape=Princess', visible: true, videoScale: 1.14 },
  { id: 'pear', name: 'Pear', href: '/jewelry?shape=Pear', visible: true, videoScale: 1 },
  { id: 'marquise', name: 'Marquise', href: '/jewelry?shape=Marquise', visible: true, videoScale: 1 },
  { id: 'heart', name: 'Heart', href: '/jewelry?shape=Heart', visible: true, videoScale: 1.04 },
  { id: 'asscher', name: 'Asscher', href: '/jewelry?shape=Asscher', visible: true, videoScale: 1.08 },
  { id: 'radiant', name: 'Radiant', href: '/jewelry?shape=Radiant', visible: true, videoScale: 1 },
];

const ICON_OPTIONS = [
  'Gem',
  'ShieldCheck',
  'IndianRupee',
  'Calendar',
  'Truck',
  'Lock',
  'Sparkles',
];

export function ThemeSectionContentInspector({
  section,
  activeSlideIdx,
  setActiveSlideIdx,
  updateSection,
  updateSlide,
  addSlide,
  duplicateSlide,
  deleteSlide,
  onPickMedia,
}: {
  section: ThemeSection;
  activeSlideIdx: number;
  setActiveSlideIdx: (idx: number) => void;
  updateSection: (id: string, patch: Partial<ThemeSection>) => void;
  updateSlide: (patch: Partial<HeroSlide>) => void;
  addSlide: () => void;
  duplicateSlide: (idx: number) => void;
  deleteSlide: (idx: number) => void;
  onPickMedia: (
    target:
      | { kind: 'desktop' | 'mobile' | 'section' | 'logo' }
      | { kind: 'card_item'; itemIndex: number }
  ) => void;
}) {
  const cfg = section.config || {};
  const setCfg = (patch: Record<string, any>) =>
    updateSection(section.id, { config: { ...cfg, ...patch } });

  const inputCls = 'w-full rounded border border-[#D4D4D4] bg-white px-2.5 py-1.5 text-[12px] focus:border-[#1A1A1A] focus:outline-none';
  const labelCls = 'mb-1 block font-medium text-[#303030]';

  switch (section.type) {
    /* 1. ANNOUNCEMENT BAR */
    case 'announcement_bar': {
      const items: Array<{ text: string; href?: string }> = Array.isArray(cfg.messages)
        ? cfg.messages
        : (section.announcements || []).map((t) => ({ text: t, href: '' }));
      const saveItems = (next: Array<{ text: string; href?: string }>) =>
        updateSection(section.id, {
          announcements: next.map((m) => m.text),
          config: { ...cfg, messages: next },
        });
      return (
        <div className="space-y-3">
          <label className="flex cursor-pointer items-center justify-between">
            <span className="font-medium">Show Announcement Bar</span>
            <input type="checkbox" checked={section.visible} onChange={(e) => updateSection(section.id, { visible: e.target.checked })} />
          </label>
          <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Messages ({items.length})</span>
              <PolarisButton size="sm" variant="secondary" onClick={() => saveItems([...items, { text: 'New announcement', href: '/jewelry' }])}>
                <Plus className="h-3 w-3" /> Add
              </PolarisButton>
            </div>
            {items.map((m, i) => (
              <div key={i} className="space-y-1.5 rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] p-2">
                <input
                  value={m.text}
                  onChange={(e) => saveItems(items.map((it, idx) => (idx === i ? { ...it, text: e.target.value } : it)))}
                  placeholder="Announcement text"
                  className={inputCls}
                />
                <div className="flex items-center gap-1">
                  <input
                    value={m.href || ''}
                    onChange={(e) => saveItems(items.map((it, idx) => (idx === i ? { ...it, href: e.target.value } : it)))}
                    placeholder="Optional link (e.g. /jewelry)"
                    className={`${inputCls} flex-1`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (i === 0) return;
                      const copy = [...items];
                      [copy[i - 1], copy[i]] = [copy[i], copy[i - 1]];
                      saveItems(copy);
                    }}
                    className="cursor-pointer rounded p-1 text-[#616161] hover:bg-[#E3E3E3]"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (i === items.length - 1) return;
                      const copy = [...items];
                      [copy[i + 1], copy[i]] = [copy[i], copy[i + 1]];
                      saveItems(copy);
                    }}
                    className="cursor-pointer rounded p-1 text-[#616161] hover:bg-[#E3E3E3]"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => saveItems(items.filter((_, idx) => idx !== i))}
                    className="cursor-pointer rounded p-1 text-[#616161] hover:text-[#C5283D]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
            <label className="flex cursor-pointer items-center justify-between">
              <span>Autoplay / Rotate</span>
              <input type="checkbox" checked={cfg.autoplay ?? true} onChange={(e) => setCfg({ autoplay: e.target.checked })} />
            </label>
            <label className="flex items-center justify-between">
              <span>Rotation Speed (sec)</span>
              <input
                type="number"
                min={2}
                max={15}
                value={cfg.speedSeconds ?? 4}
                onChange={(e) => setCfg({ speedSeconds: Number(e.target.value) || 4 })}
                className="tabular-nums w-16 rounded border border-[#D4D4D4] px-2 py-1 text-right"
              />
            </label>
          </div>
        </div>
      );
    }

    /* 2. HEADER */
    case 'header':
      return (
        <div className="space-y-3">
          <div>
            <span className={labelCls}>Logo Image (Optional)</span>
            <div className="overflow-hidden rounded-lg border border-[#E3E3E3] bg-[#F7F5F2]">
              {cfg.logoUrl ? (
                <img src={cfg.logoUrl} alt="Header Logo" className="h-16 w-full object-contain p-2" />
              ) : (
                <div className="flex h-14 items-center justify-center text-[11px] text-[#616161]">
                  Using Calliro by Hanvika wordmark
                </div>
              )}
              <div className="flex gap-1 border-t border-[#E3E3E3] bg-white p-1">
                <PolarisButton size="sm" variant="secondary" className="flex-1" onClick={() => onPickMedia({ kind: 'logo' })}>
                  {cfg.logoUrl ? 'Replace' : 'Upload / Pick'}
                </PolarisButton>
                {cfg.logoUrl && (
                  <button type="button" onClick={() => setCfg({ logoUrl: '' })} className="cursor-pointer rounded border border-[#E3E3E3] p-1 hover:text-[#C5283D]">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
          <label className="block">
            <div className="mb-1 flex justify-between">
              <span className="font-medium">Logo Width</span>
              <span className="tabular-nums text-[#616161]">{cfg.logoWidthPx ?? 160}px</span>
            </div>
            <input type="range" min={100} max={260} value={cfg.logoWidthPx ?? 160} onChange={(e) => setCfg({ logoWidthPx: Number(e.target.value) })} className="w-full accent-[#1A1A1A]" />
          </label>
          <label className="flex cursor-pointer items-center justify-between">
            <span>Sticky Header</span>
            <input type="checkbox" checked={cfg.sticky ?? true} onChange={(e) => setCfg({ sticky: e.target.checked })} />
          </label>
          <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Search Bar</span>
              <input type="checkbox" checked={cfg.showSearch ?? true} onChange={(e) => setCfg({ showSearch: e.target.checked })} />
            </label>
            <input
              value={cfg.searchPlaceholder ?? 'Search solitaire rings, earrings…'}
              onChange={(e) => setCfg({ searchPlaceholder: e.target.value })}
              placeholder="Search placeholder"
              className={inputCls}
            />
          </div>
          <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Right CTA Button</span>
              <input type="checkbox" checked={cfg.showCta ?? true} onChange={(e) => setCfg({ showCta: e.target.checked })} />
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <input value={cfg.ctaLabel ?? 'Book a Visit'} onChange={(e) => setCfg({ ctaLabel: e.target.value })} className={inputCls} />
              <select value={cfg.ctaHref ?? '/appointments'} onChange={(e) => setCfg({ ctaHref: e.target.value })} className={inputCls}>
                {QUICK_LINKS.map((l) => <option key={l.href} value={l.href}>{l.label}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1.5 border-t border-[#EFEFEF] pt-3">
            <p className="font-semibold">Utility Icons</p>
            <label className="flex cursor-pointer items-center justify-between"><span>Wishlist Icon</span><input type="checkbox" checked={cfg.showWishlist ?? true} onChange={(e) => setCfg({ showWishlist: e.target.checked })} /></label>
            <label className="flex cursor-pointer items-center justify-between"><span>Account Icon</span><input type="checkbox" checked={cfg.showAccount ?? true} onChange={(e) => setCfg({ showAccount: e.target.checked })} /></label>
            <label className="flex cursor-pointer items-center justify-between"><span>Cart / Bag Icon</span><input type="checkbox" checked={cfg.showCart ?? true} onChange={(e) => setCfg({ showCart: e.target.checked })} /></label>
          </div>
          <Link to="/admin/navigation" className="block pt-1">
            <PolarisButton size="sm" variant="secondary" className="w-full">
              Edit Navigation Menu →
            </PolarisButton>
          </Link>
        </div>
      );

    /* 3. HERO SLIDESHOW */
    case 'hero': {
      const slides = section.slides || [];
      const activeSlide = slides[activeSlideIdx] || slides[0];
      return (
        <div className="space-y-3">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-semibold">Slides ({slides.length})</span>
              <button type="button" onClick={addSlide} className="inline-flex cursor-pointer items-center gap-0.5 rounded border border-[#D4D4D4] px-1.5 py-0.5 text-[10.5px] hover:bg-[#F6F6F7]">
                <Plus className="h-3 w-3" /> Add Slide
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {slides.map((sl, i) => (
                <button key={sl.id} type="button" onClick={() => setActiveSlideIdx(i)} className={`cursor-pointer rounded border px-2 py-0.5 text-[11px] font-medium ${i === activeSlideIdx ? 'border-[#1A1A1A] bg-[#1A1A1A] text-white' : 'border-[#D4D4D4]'}`}>
                  Slide {i + 1}
                </button>
              ))}
            </div>
            <div className="mt-1.5 flex gap-3 text-[11px]">
              <button type="button" onClick={() => duplicateSlide(activeSlideIdx)} className="inline-flex cursor-pointer items-center gap-1 text-[#616161] hover:text-[#1A1A1A]">
                <Copy className="h-3 w-3" /> Duplicate
              </button>
              {slides.length > 1 && (
                <button type="button" onClick={() => deleteSlide(activeSlideIdx)} className="inline-flex cursor-pointer items-center gap-1 text-[#616161] hover:text-[#C5283D]">
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              )}
            </div>
          </div>

          {activeSlide && (
            <div className="space-y-2.5 border-t border-[#EFEFEF] pt-3">
              {(['desktop', 'mobile'] as const).map((kind) => {
                const imgVal = kind === 'desktop' ? activeSlide.desktopImage : activeSlide.mobileImage;
                return (
                  <div key={kind}>
                    <span className={labelCls}>{kind === 'desktop' ? 'Desktop Image' : 'Mobile Image'}</span>
                    <div className="overflow-hidden rounded-lg border border-[#E3E3E3] bg-[#F7F5F2]">
                      {imgVal ? (
                        <img src={imgVal} alt="" className="h-20 w-full object-cover" />
                      ) : (
                        <div className="flex h-14 items-center justify-center text-[#8A8A8A]"><ImageIcon className="h-5 w-5" /></div>
                      )}
                      <div className="flex gap-1 border-t border-[#E3E3E3] bg-white p-1">
                        <PolarisButton size="sm" variant="secondary" className="flex-1" onClick={() => onPickMedia({ kind })}>
                          {imgVal ? 'Replace' : 'Upload / Pick'}
                        </PolarisButton>
                        {imgVal && (
                          <button type="button" onClick={() => updateSlide(kind === 'desktop' ? { desktopImage: '' } : { mobileImage: '' })} className="cursor-pointer rounded border border-[#E3E3E3] p-1 hover:text-[#C5283D]">
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <label className="block"><span className={labelCls}>Eyebrow</span><input value={activeSlide.eyebrow} onChange={(e) => updateSlide({ eyebrow: e.target.value })} className={inputCls} /></label>
              <label className="block"><span className={labelCls}>Heading</span><input value={activeSlide.heading} onChange={(e) => updateSlide({ heading: e.target.value })} className={inputCls} /></label>
              <label className="block"><span className={labelCls}>Body Copy</span><textarea rows={2} value={activeSlide.body} onChange={(e) => updateSlide({ body: e.target.value })} className={inputCls} /></label>
              <div className="grid grid-cols-2 gap-1.5">
                <input value={activeSlide.ctaLabel} onChange={(e) => updateSlide({ ctaLabel: e.target.value })} placeholder="Primary CTA" className={inputCls} />
                <select value={activeSlide.ctaHref} onChange={(e) => updateSlide({ ctaHref: e.target.value })} className={inputCls}>{QUICK_LINKS.map((l) => <option key={l.href} value={l.href}>{l.label}</option>)}</select>
                <input value={activeSlide.secondaryLabel || ''} onChange={(e) => updateSlide({ secondaryLabel: e.target.value })} placeholder="Secondary CTA" className={inputCls} />
                <select value={activeSlide.secondaryHref || '/appointments'} onChange={(e) => updateSlide({ secondaryHref: e.target.value })} className={inputCls}>{QUICK_LINKS.map((l) => <option key={l.href} value={l.href}>{l.label}</option>)}</select>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <select value={activeSlide.textAlign || 'left'} onChange={(e) => updateSlide({ textAlign: e.target.value as HeroSlide['textAlign'] })} className={inputCls}>
                  <option value="left">Align Left</option>
                  <option value="center">Align Center</option>
                  <option value="right">Align Right</option>
                </select>
                <select value={activeSlide.textColor || 'light'} onChange={(e) => updateSlide({ textColor: e.target.value as HeroSlide['textColor'] })} className={inputCls}>
                  <option value="light">Light Text</option>
                  <option value="dark">Dark Text</option>
                </select>
              </div>
            </div>
          )}

          <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
            <p className="font-semibold">Slideshow Controls</p>
            <label className="flex cursor-pointer items-center justify-between"><span>Autoplay</span><input type="checkbox" checked={section.autoplay ?? true} onChange={(e) => updateSection(section.id, { autoplay: e.target.checked })} /></label>
            <label className="flex items-center justify-between"><span>Interval (sec)</span><input type="number" min={2} max={15} value={section.intervalSeconds ?? 6} onChange={(e) => updateSection(section.id, { intervalSeconds: Number(e.target.value) || 6 })} className="tabular-nums w-16 rounded border border-[#D4D4D4] px-2 py-1 text-right" /></label>
            <label className="flex cursor-pointer items-center justify-between"><span>Show Arrows</span><input type="checkbox" checked={cfg.showArrows ?? true} onChange={(e) => setCfg({ showArrows: e.target.checked })} /></label>
            <label className="flex cursor-pointer items-center justify-between"><span>Show Pagination Dots</span><input type="checkbox" checked={cfg.showDots ?? true} onChange={(e) => setCfg({ showDots: e.target.checked })} /></label>
          </div>
        </div>
      );
    }

    /* 4. CATEGORY SHOWCASE */
    case 'categories':
      return (
        <div className="space-y-3">
          <label className="block"><span className={labelCls}>Eyebrow</span><input value={section.eyebrow || ''} onChange={(e) => updateSection(section.id, { eyebrow: e.target.value })} placeholder="Shop by Category" className={inputCls} /></label>
          <label className="block"><span className={labelCls}>Heading</span><input value={section.heading || ''} onChange={(e) => updateSection(section.id, { heading: e.target.value })} className={inputCls} /></label>
          <label className="block"><span className={labelCls}>Subtitle</span><textarea rows={2} value={section.body || ''} onChange={(e) => updateSection(section.id, { body: e.target.value })} className={inputCls} /></label>
          <div className="grid grid-cols-2 gap-2 border-t border-[#EFEFEF] pt-3">
            <label className="block"><span className={labelCls}>Desktop Cols</span><select value={cfg.desktopCols ?? 4} onChange={(e) => setCfg({ desktopCols: Number(e.target.value) })} className={inputCls}>{[3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} columns</option>)}</select></label>
            <label className="block"><span className={labelCls}>Card Ratio</span><select value={cfg.cardRatio ?? '4:5'} onChange={(e) => setCfg({ cardRatio: e.target.value })} className={inputCls}><option value="1:1">1:1 Square</option><option value="4:5">4:5 Portrait</option><option value="3:4">3:4 Tall</option></select></label>
          </div>
          <label className="flex cursor-pointer items-center justify-between"><span>Show Product Count</span><input type="checkbox" checked={cfg.showCount ?? false} onChange={(e) => setCfg({ showCount: e.target.checked })} /></label>
          <div className="grid grid-cols-2 gap-1.5">
            <input value={section.ctaLabel || 'View All'} onChange={(e) => updateSection(section.id, { ctaLabel: e.target.value })} placeholder="View All Label" className={inputCls} />
            <select value={section.ctaHref || '/jewelry'} onChange={(e) => updateSection(section.id, { ctaHref: e.target.value })} className={inputCls}>{QUICK_LINKS.map((l) => <option key={l.href} value={l.href}>{l.label}</option>)}</select>
          </div>
          <Link to="/admin/categories" className="block">
            <PolarisButton size="sm" variant="secondary" className="w-full">Manage Categories &amp; Photos →</PolarisButton>
          </Link>
        </div>
      );

    /* 5. SIGNATURE COLLECTIONS */
    case 'collections':
      return (
        <div className="space-y-3">
          <label className="block"><span className={labelCls}>Eyebrow</span><input value={section.eyebrow || ''} onChange={(e) => updateSection(section.id, { eyebrow: e.target.value })} className={inputCls} /></label>
          <label className="block"><span className={labelCls}>Heading</span><input value={section.heading || ''} onChange={(e) => updateSection(section.id, { heading: e.target.value })} className={inputCls} /></label>
          <label className="block"><span className={labelCls}>Subtitle</span><textarea rows={2} value={section.body || ''} onChange={(e) => updateSection(section.id, { body: e.target.value })} className={inputCls} /></label>
          <label className="block"><span className={labelCls}>Layout Style</span><select value={cfg.layout ?? 'coverflow'} onChange={(e) => setCfg({ layout: e.target.value })} className={inputCls}><option value="coverflow">3D Coverflow</option><option value="carousel">Carousel</option><option value="grid">Grid</option></select></label>
          <label className="block"><span className={labelCls}>Card Button Label</span><input value={section.ctaLabel || 'Shop Now'} onChange={(e) => updateSection(section.id, { ctaLabel: e.target.value })} className={inputCls} /></label>
          <label className="flex cursor-pointer items-center justify-between"><span>Autoplay Rotation</span><input type="checkbox" checked={cfg.autoplay ?? true} onChange={(e) => setCfg({ autoplay: e.target.checked })} /></label>
        </div>
      );

    /* 6. DIAMOND SHAPES & CUTS */
    case 'diamond_shapes': {
      const shapes: Array<{ id: string; name: string; href: string; visible: boolean; videoScale?: number }> = Array.isArray(cfg.shapes) ? cfg.shapes : DEFAULT_SHAPES;
      return (
        <div className="space-y-3">
          <label className="block"><span className={labelCls}>Heading</span><input value={section.heading || ''} onChange={(e) => updateSection(section.id, { heading: e.target.value })} className={inputCls} /></label>
          <label className="block"><span className={labelCls}>Subtitle</span><input value={section.body || ''} onChange={(e) => updateSection(section.id, { body: e.target.value })} className={inputCls} /></label>
          <label className="flex cursor-pointer items-center justify-between"><span>Show Shape Labels</span><input type="checkbox" checked={cfg.showLabels ?? true} onChange={(e) => setCfg({ showLabels: e.target.checked })} /></label>
          <div className="space-y-1.5 border-t border-[#EFEFEF] pt-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Shapes &amp; Scale ({shapes.length})</span>
              <PolarisButton size="sm" variant="secondary" onClick={() => setCfg({ shapes: [...shapes, { id: `sh-${Date.now()}`, name: 'Radiant', href: '/jewelry?shape=Radiant', visible: true, videoScale: 1 }] })}>
                <Plus className="h-3 w-3" /> Add
              </PolarisButton>
            </div>
            {shapes.map((sh, i) => (
              <div key={sh.id} className="space-y-1 rounded border border-[#E3E3E3] bg-[#FAFAFA] px-2 py-1.5">
                <div className="flex items-center gap-1.5">
                  <input type="checkbox" checked={sh.visible} onChange={(e) => setCfg({ shapes: shapes.map((x, idx) => (idx === i ? { ...x, visible: e.target.checked } : x)) })} />
                  <input value={sh.name} onChange={(e) => setCfg({ shapes: shapes.map((x, idx) => (idx === i ? { ...x, name: e.target.value } : x)) })} className="min-w-0 flex-1 bg-transparent text-[11.5px] focus:outline-none" />
                  <span className="tabular-nums text-[10.5px] text-[#003049]">{(Number(sh.videoScale) || 1).toFixed(2)}×</span>
                  <button type="button" onClick={() => setCfg({ shapes: shapes.filter((_, idx) => idx !== i) })} className="cursor-pointer text-[#616161] hover:text-[#C5283D]"><Trash2 className="h-3 w-3" /></button>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.35}
                  step={0.02}
                  value={Number(sh.videoScale) || 1}
                  onChange={(e) => setCfg({ shapes: shapes.map((x, idx) => (idx === i ? { ...x, videoScale: Number(e.target.value) } : x)) })}
                  className="h-1.5 w-full accent-[#003049]"
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    /* 7. CURATED DIAMOND LOOKS */
    case 'curated_looks':
      return (
        <div className="space-y-3">
          <label className="block"><span className={labelCls}>Eyebrow</span><input value={section.eyebrow || ''} onChange={(e) => updateSection(section.id, { eyebrow: e.target.value })} placeholder="Shop the Look" className={inputCls} /></label>
          <label className="block"><span className={labelCls}>Heading</span><input value={section.heading || ''} onChange={(e) => updateSection(section.id, { heading: e.target.value })} className={inputCls} /></label>
          <label className="block"><span className={labelCls}>Subtitle</span><textarea rows={2} value={section.body || ''} onChange={(e) => updateSection(section.id, { body: e.target.value })} className={inputCls} /></label>
          <label className="block"><span className={labelCls}>Model Image Side</span><select value={cfg.imageSide ?? 'right'} onChange={(e) => setCfg({ imageSide: e.target.value })} className={inputCls}><option value="right">Model Right (Editorial Default)</option><option value="left">Model Left</option></select></label>
          <Link to="/admin/looks" className="block">
            <PolarisButton size="sm" variant="primary" className="w-full">
              Edit Hotspot Pins →
            </PolarisButton>
          </Link>
        </div>
      );

    /* 8. FEATURED PRODUCTS */
    case 'featured_products':
      return (
        <div className="space-y-3">
          <label className="block"><span className={labelCls}>Eyebrow</span><input value={section.eyebrow || ''} onChange={(e) => updateSection(section.id, { eyebrow: e.target.value })} className={inputCls} /></label>
          <label className="block"><span className={labelCls}>Heading</span><input value={section.heading || ''} onChange={(e) => updateSection(section.id, { heading: e.target.value })} className={inputCls} /></label>
          <label className="block"><span className={labelCls}>Subtitle</span><input value={section.body || ''} onChange={(e) => updateSection(section.id, { body: e.target.value })} className={inputCls} /></label>
          <label className="block">
            <span className={labelCls}>Product Source</span>
            <select value={cfg.source ?? 'latest'} onChange={(e) => setCfg({ source: e.target.value })} className={inputCls}>
              <option value="latest">Latest Active Products</option>
              <option value="category">By Category</option>
              <option value="collection">By Collection</option>
              <option value="manual">Manual Selection</option>
            </select>
          </label>
          <label className="block">
            <div className="mb-1 flex justify-between"><span className="font-medium">Max Products</span><span className="tabular-nums text-[#616161]">{cfg.maxItems ?? 8}</span></div>
            <input type="range" min={4} max={12} value={cfg.maxItems ?? 8} onChange={(e) => setCfg({ maxItems: Number(e.target.value) })} className="w-full accent-[#1A1A1A]" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <select value={cfg.desktopCols ?? 4} onChange={(e) => setCfg({ desktopCols: Number(e.target.value) })} className={inputCls}><option value={3}>3 Columns</option><option value={4}>4 Columns</option></select>
            <select value={cfg.layout ?? 'grid'} onChange={(e) => setCfg({ layout: e.target.value })} className={inputCls}><option value="grid">Grid</option><option value="carousel">Carousel</option></select>
          </div>
          <div className="space-y-1.5 border-t border-[#EFEFEF] pt-3">
            <p className="font-semibold">Product Card Toggles</p>
            <label className="flex cursor-pointer items-center justify-between"><span>Wishlist Heart</span><input type="checkbox" checked={cfg.showWishlist ?? true} onChange={(e) => setCfg({ showWishlist: e.target.checked })} /></label>
            <label className="flex cursor-pointer items-center justify-between"><span>Metal Swatches</span><input type="checkbox" checked={cfg.showSwatches ?? true} onChange={(e) => setCfg({ showSwatches: e.target.checked })} /></label>
            <label className="flex cursor-pointer items-center justify-between"><span>Badge</span><input type="checkbox" checked={cfg.showBadge ?? true} onChange={(e) => setCfg({ showBadge: e.target.checked })} /></label>
            <label className="flex cursor-pointer items-center justify-between"><span>Quick Add</span><input type="checkbox" checked={cfg.showQuickAdd ?? true} onChange={(e) => setCfg({ showQuickAdd: e.target.checked })} /></label>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <input value={section.ctaLabel || 'View All'} onChange={(e) => updateSection(section.id, { ctaLabel: e.target.value })} className={inputCls} />
            <select value={section.ctaHref || '/jewelry'} onChange={(e) => updateSection(section.id, { ctaHref: e.target.value })} className={inputCls}>{QUICK_LINKS.map((l) => <option key={l.href} value={l.href}>{l.label}</option>)}</select>
          </div>
        </div>
      );

    /* 9. TRUST PROMISES STRIP */
    case 'brand_promises': {
      const promises: Array<{ id: string; icon: string; title: string; subtitle?: string }> =
        Array.isArray(cfg.items) ? cfg.items : DEFAULT_PROMISES;
      return (
        <div className="space-y-3">
          <label className="block"><span className={labelCls}>Heading</span><input value={section.heading || ''} onChange={(e) => updateSection(section.id, { heading: e.target.value })} className={inputCls} /></label>
          <label className="block"><span className={labelCls}>Layout</span><select value={cfg.layout ?? 'row'} onChange={(e) => setCfg({ layout: e.target.value })} className={inputCls}><option value="row">4-Column Row</option><option value="compact">2×2 Compact Grid</option></select></label>
          <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Promises ({promises.length})</span>
              <PolarisButton size="sm" variant="secondary" onClick={() => setCfg({ items: [...promises, { id: `p-${Date.now()}`, icon: 'Sparkles', title: 'New Promise', subtitle: '' }] })}>
                <Plus className="h-3 w-3" /> Add
              </PolarisButton>
            </div>
            {promises.map((p, i) => (
              <div key={p.id} className="space-y-1.5 rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] p-2">
                <div className="flex gap-1.5">
                  <select value={p.icon} onChange={(e) => setCfg({ items: promises.map((x, idx) => (idx === i ? { ...x, icon: e.target.value } : x)) })} className="rounded border border-[#D4D4D4] bg-white px-1.5 py-1 text-[11px]">
                    {ICON_OPTIONS.map((ic) => <option key={ic} value={ic}>{ic}</option>)}
                  </select>
                  <button type="button" onClick={() => setCfg({ items: promises.filter((_, idx) => idx !== i) })} className="ml-auto cursor-pointer p-1 text-[#616161] hover:text-[#C5283D]"><Trash2 className="h-3 w-3" /></button>
                </div>
                <input value={p.title} onChange={(e) => setCfg({ items: promises.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x)) })} placeholder="Promise title" className={inputCls} />
                <input value={p.subtitle || ''} onChange={(e) => setCfg({ items: promises.map((x, idx) => (idx === i ? { ...x, subtitle: e.target.value } : x)) })} placeholder="Short subtitle" className={inputCls} />
              </div>
            ))}
          </div>
        </div>
      );
    }

    /* 10. FOOTER */
    case 'footer':
      return (
        <div className="space-y-3">
          <div>
            <span className={labelCls}>Footer Logo (Optional)</span>
            <div className="overflow-hidden rounded-lg border border-[#E3E3E3] bg-[#F7F5F2]">
              {cfg.logoUrl ? (
                <img src={cfg.logoUrl} alt="Footer Logo" className="h-14 w-full object-contain p-2" />
              ) : (
                <div className="flex h-12 items-center justify-center text-[11px] text-[#616161]">Using Calliro by Hanvika wordmark</div>
              )}
              <div className="flex gap-1 border-t border-[#E3E3E3] bg-white p-1">
                <PolarisButton size="sm" variant="secondary" className="flex-1" onClick={() => onPickMedia({ kind: 'logo' })}>
                  {cfg.logoUrl ? 'Replace' : 'Upload / Pick'}
                </PolarisButton>
              </div>
            </div>
          </div>
          <label className="block">
            <span className={labelCls}>Brand Tagline / Bio</span>
            <textarea rows={2} value={section.body || ''} onChange={(e) => updateSection(section.id, { body: e.target.value })} className={inputCls} />
          </label>
          <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
            <p className="font-semibold">Contact Details</p>
            <input value={cfg.email || ''} onChange={(e) => setCfg({ email: e.target.value })} placeholder="Support email" className={inputCls} />
            <input value={cfg.phone || ''} onChange={(e) => setCfg({ phone: e.target.value })} placeholder="Phone / WhatsApp" className={inputCls} />
            <input value={cfg.address || ''} onChange={(e) => setCfg({ address: e.target.value })} placeholder="Showroom address / hours" className={inputCls} />
          </div>
          <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
            <label className="flex cursor-pointer items-center justify-between"><span className="font-semibold">Newsletter Block</span><input type="checkbox" checked={cfg.showNewsletter ?? true} onChange={(e) => setCfg({ showNewsletter: e.target.checked })} /></label>
            <input value={cfg.newsletterHeading || 'Join the Calliro Circle'} onChange={(e) => setCfg({ newsletterHeading: e.target.value })} placeholder="Newsletter heading" className={inputCls} />
            <input value={cfg.newsletterPlaceholder || 'Enter your email'} onChange={(e) => setCfg({ newsletterPlaceholder: e.target.value })} placeholder="Input placeholder" className={inputCls} />
            <input value={cfg.newsletterButton || 'Subscribe'} onChange={(e) => setCfg({ newsletterButton: e.target.value })} placeholder="Button label" className={inputCls} />
          </div>
          <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
            <p className="font-semibold">Social Links</p>
            <input value={cfg.instagram || ''} onChange={(e) => setCfg({ instagram: e.target.value })} placeholder="Instagram URL" className={inputCls} />
            <input value={cfg.facebook || ''} onChange={(e) => setCfg({ facebook: e.target.value })} placeholder="Facebook URL" className={inputCls} />
            <input value={cfg.youtube || ''} onChange={(e) => setCfg({ youtube: e.target.value })} placeholder="YouTube URL" className={inputCls} />
            <input value={cfg.whatsapp || ''} onChange={(e) => setCfg({ whatsapp: e.target.value })} placeholder="WhatsApp URL" className={inputCls} />
          </div>
          <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
            <label className="block"><span className={labelCls}>Copyright Text</span><input value={cfg.copyright || '© 2026 Calliro by Hanvika. All rights reserved.'} onChange={(e) => setCfg({ copyright: e.target.value })} className={inputCls} /></label>
            <label className="flex cursor-pointer items-center justify-between"><span>Show Trust / Payment Pills</span><input type="checkbox" checked={cfg.showTrustPills ?? true} onChange={(e) => setCfg({ showTrustPills: e.target.checked })} /></label>
          </div>
          <Link to="/admin/navigation" className="block">
            <PolarisButton size="sm" variant="secondary" className="w-full">Edit Footer Link Columns →</PolarisButton>
          </Link>
        </div>
      );

<<<<<<< HEAD
    /* 10B. PRODUCT GRID & FILTERS */
    case 'product_grid':
      return (
        <div className="space-y-3">
          <div className="rounded-lg border border-[#E3E3E3] bg-[#F7F9FB] p-2.5">
            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#003049]">
              Filter Bar Layout
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'horizontal', label: 'Horizontal' },
                  { id: 'vertical', label: 'Vertical Sidebar' },
                ] as const
              ).map((opt) => {
                const active = (cfg.filterLayout || 'horizontal') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCfg({ filterLayout: opt.id })}
                    className={`cursor-pointer rounded-md border px-2 py-2 text-[11.5px] font-semibold transition-colors ${
                      active
                        ? 'border-[#003049] bg-[#003049] text-white'
                        : 'border-[#D4D4D4] bg-white text-[#202223] hover:border-[#003049]'
                    }`}
                  >
                    {opt.label}
                  </button>
=======
    /* 11. MAIN COLLECTION PAGE (Banner + Horizontal Filter Bar + Grid) */
    case 'product_grid': {
      const COLLECTION_FILTER_IDS = [
        { id: 'materialType', label: 'Material Type' },
        { id: 'shopFor', label: 'Shop For' },
        { id: 'price', label: 'Price' },
        { id: 'productCategory', label: 'Product Category' },
        { id: 'subCategory', label: 'Sub-Category' },
        { id: 'weight', label: 'Weight' },
        { id: 'caratRange', label: 'Carat Range' },
        { id: 'diamondShapes', label: 'Diamond Shapes' },
        { id: 'gemstoneShapes', label: 'Gemstone Shapes' },
        { id: 'metalPurity', label: 'Metal Purity' },
        { id: 'designType', label: 'Design Type' },
        { id: 'finishing', label: 'Finishing' },
      ];
      const hiddenFilters: string[] = Array.isArray(cfg.hiddenFilterIds) ? cfg.hiddenFilterIds : [];
      const toggleFilterVis = (id: string) => {
        const next = hiddenFilters.includes(id)
          ? hiddenFilters.filter((x) => x !== id)
          : [...hiddenFilters, id];
        setCfg({ hiddenFilterIds: next });
      };
      const bannerSrc = cfg.bannerImageUrl || section.mediaUrl || '';

      return (
        <div className="space-y-4">
          <div className="rounded-md border border-[#E3E3E3] bg-[#FAF8F5] px-2.5 py-2 text-[11px] text-[#003049]">
            Controls presentation only. Real products, prices, and inventory stay in the Catalog DB.
          </div>

          {/* Banner Settings */}
          <div className="space-y-2.5 border-t border-[#EFEFEF] pt-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">Collection Banner</p>
            <label className="flex cursor-pointer items-center justify-between">
              <span className="font-medium">Show Collection Banner</span>
              <input
                type="checkbox"
                checked={cfg.showBanner !== false}
                onChange={(e) => setCfg({ showBanner: e.target.checked })}
              />
            </label>
            <div>
              <span className={labelCls}>Banner Image</span>
              <div className="overflow-hidden rounded-lg border border-[#E3E3E3] bg-[#F7F5F2]">
                {bannerSrc ? (
                  <img src={bannerSrc} alt="" className="h-24 w-full object-cover" />
                ) : (
                  <div className="flex h-14 items-center justify-center text-[#8A8A8A]">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                )}
                <div className="flex gap-1 border-t border-[#E3E3E3] bg-white p-1">
                  <PolarisButton size="sm" variant="secondary" className="flex-1" onClick={() => onPickMedia({ kind: 'section' })}>
                    {bannerSrc ? 'Replace Image' : 'Pick from Media'}
                  </PolarisButton>
                  {bannerSrc && (
                    <PolarisButton
                      size="sm"
                      variant="secondary"
                      onClick={() => updateSection(section.id, { mediaUrl: '', config: { ...cfg, bannerImageUrl: '' } })}
                    >
                      Clear
                    </PolarisButton>
                  )}
                </div>
              </div>
            </div>
            <label className="block">
              <span className={labelCls}>Banner Height ({cfg.bannerHeightPx ?? 210}px)</span>
              <input
                type="range"
                min={140}
                max={420}
                step={10}
                value={cfg.bannerHeightPx ?? 210}
                onChange={(e) => setCfg({ bannerHeightPx: Number(e.target.value) })}
                className="w-full accent-[#003049]"
              />
            </label>
            <label className="block">
              <span className={labelCls}>Overlay Opacity ({cfg.bannerOverlayOpacity ?? 0}%)</span>
              <input
                type="range"
                min={0}
                max={80}
                step={5}
                value={cfg.bannerOverlayOpacity ?? 0}
                onChange={(e) => setCfg({ bannerOverlayOpacity: Number(e.target.value) })}
                className="w-full accent-[#003049]"
              />
            </label>
            <label className="block">
              <span className={labelCls}>Heading Override (optional)</span>
              <input
                value={cfg.bannerHeadingOverride || ''}
                onChange={(e) => setCfg({ bannerHeadingOverride: e.target.value })}
                placeholder="Leave blank to use collection name"
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className={labelCls}>Subtitle / Description</span>
              <textarea
                rows={2}
                value={cfg.bannerSubtitle || ''}
                onChange={(e) => setCfg({ bannerSubtitle: e.target.value })}
                placeholder="Optional short collection intro..."
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className={labelCls}>Banner Text Alignment</span>
              <select
                value={cfg.bannerTextAlign || 'left'}
                onChange={(e) => setCfg({ bannerTextAlign: e.target.value })}
                className={inputCls}
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
              </select>
            </label>
          </div>

          {/* Grid & Toolbar Controls */}
          <div className="space-y-2.5 border-t border-[#EFEFEF] pt-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">Grid &amp; Filter Bar</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className={labelCls}>Desktop Cols</span>
                <select
                  value={cfg.desktopCols ?? 4}
                  onChange={(e) => setCfg({ desktopCols: Number(e.target.value) })}
                  className={inputCls}
                >
                  <option value={3}>3 Columns</option>
                  <option value={4}>4 Columns</option>
                </select>
              </label>
              <label className="block">
                <span className={labelCls}>Mobile Cols</span>
                <select
                  value={cfg.mobileCols ?? 2}
                  onChange={(e) => setCfg({ mobileCols: Number(e.target.value) })}
                  className={inputCls}
                >
                  <option value={1}>1 Column</option>
                  <option value={2}>2 Columns</option>
                </select>
              </label>
            </div>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Product Count</span>
              <input type="checkbox" checked={cfg.showCount !== false} onChange={(e) => setCfg({ showCount: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Sort Dropdown</span>
              <input type="checkbox" checked={cfg.showSort !== false} onChange={(e) => setCfg({ showSort: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Filter Bar</span>
              <input type="checkbox" checked={cfg.showFilters !== false} onChange={(e) => setCfg({ showFilters: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Active Filter Chips</span>
              <input type="checkbox" checked={cfg.showChips !== false} onChange={(e) => setCfg({ showChips: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Bottom SEO Directory</span>
              <input type="checkbox" checked={cfg.showSeoDirectory !== false} onChange={(e) => setCfg({ showSeoDirectory: e.target.checked })} />
            </label>
          </div>

          {/* Individual Filter Visibility */}
          <div className="space-y-1.5 border-t border-[#EFEFEF] pt-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">Visible Filter Groups</p>
            <div className="grid grid-cols-1 gap-1.5">
              {COLLECTION_FILTER_IDS.map((fg) => {
                const visible = !hiddenFilters.includes(fg.id);
                return (
                  <label key={fg.id} className="flex cursor-pointer items-center justify-between text-[12px]">
                    <span className={visible ? 'text-[#303030]' : 'text-[#8A8A8A] line-through'}>{fg.label}</span>
                    <input type="checkbox" checked={visible} onChange={() => toggleFilterVis(fg.id)} />
                  </label>
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
                );
              })}
            </div>
          </div>

<<<<<<< HEAD
          <label className="block">
            <span className={labelCls}>Desktop Product Columns</span>
            <select
              value={cfg.gridColumns ?? 4}
              onChange={(e) => setCfg({ gridColumns: Number(e.target.value) })}
              className={inputCls}
            >
              <option value={2}>2 Columns</option>
              <option value={3}>3 Columns</option>
              <option value={4}>4 Columns</option>
            </select>
          </label>

          <div className="space-y-1.5 border-t border-[#EFEFEF] pt-3">
            <p className="font-semibold">Visibility Toggles</p>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Filter Bar</span>
              <input type="checkbox" checked={cfg.showFilters ?? true} onChange={(e) => setCfg({ showFilters: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Sort Dropdown</span>
              <input type="checkbox" checked={cfg.showSort ?? true} onChange={(e) => setCfg({ showSort: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Item Count</span>
              <input type="checkbox" checked={cfg.showItemCount ?? true} onChange={(e) => setCfg({ showItemCount: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show In-Between Promo Banner</span>
              <input type="checkbox" checked={cfg.showPromoBanner ?? true} onChange={(e) => setCfg({ showPromoBanner: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Bottom Links Directory</span>
              <input type="checkbox" checked={cfg.showSeoDirectory ?? true} onChange={(e) => setCfg({ showSeoDirectory: e.target.checked })} />
            </label>
          </div>

          <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
            <p className="font-semibold">Labels &amp; Micro-Copy</p>
            <label className="block"><span className={labelCls}>Section Heading</span><input value={section.heading || ''} onChange={(e) => updateSection(section.id, { heading: e.target.value })} placeholder="Optional heading above grid" className={inputCls} /></label>
            <label className="block"><span className={labelCls}>Filter Label</span><input value={cfg.filterLabel ?? 'Filters:'} onChange={(e) => setCfg({ filterLabel: e.target.value })} className={inputCls} /></label>
            <label className="block"><span className={labelCls}>Clear All Label</span><input value={cfg.clearAllLabel ?? 'CLEAR ALL'} onChange={(e) => setCfg({ clearAllLabel: e.target.value })} className={inputCls} /></label>
            <label className="block"><span className={labelCls}>Sort Label</span><input value={cfg.sortLabel ?? 'Sort by:'} onChange={(e) => setCfg({ sortLabel: e.target.value })} className={inputCls} /></label>
            <label className="block"><span className={labelCls}>Empty State Title</span><input value={cfg.emptyHeading ?? 'No pieces match those filters'} onChange={(e) => setCfg({ emptyHeading: e.target.value })} className={inputCls} /></label>
            <label className="block"><span className={labelCls}>Empty State Button</span><input value={cfg.emptyButtonLabel ?? 'Clear All Filters'} onChange={(e) => setCfg({ emptyButtonLabel: e.target.value })} className={inputCls} /></label>
          </div>

          <div className="border-t border-[#EFEFEF] pt-3">
            <span className={labelCls}>In-Between Promo Banner Image</span>
            <div className="overflow-hidden rounded-lg border border-[#E3E3E3] bg-[#F7F5F2]">
              {section.mediaUrl ? (
                <img src={section.mediaUrl} alt="" className="h-20 w-full object-cover" />
              ) : (
                <div className="flex h-14 items-center justify-center text-[#8A8A8A]"><ImageIcon className="h-5 w-5" /></div>
              )}
              <div className="flex gap-1 border-t border-[#E3E3E3] bg-white p-1">
                <PolarisButton size="sm" variant="secondary" className="flex-1" onClick={() => onPickMedia({ kind: 'section' })}>
                  {section.mediaUrl ? 'Replace' : 'Upload / Pick'}
                </PolarisButton>
                {section.mediaUrl && (
                  <button type="button" onClick={() => updateSection(section.id, { mediaUrl: '' })} className="cursor-pointer rounded border border-[#E3E3E3] p-1 hover:text-[#C5283D]">
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      );

    /* 10C. MARQUEE TICKER STRIP */
    case 'marquee': {
      const items: string[] = Array.isArray(cfg.items)
        ? cfg.items
        : [
            'Lab-Grown Diamond Jewellery',
            'Clear INR Pricing',
            'Video Appointments',
            'Verified Certificates Only',
          ];
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-semibold">Ticker Messages ({items.length})</span>
            <PolarisButton
              size="sm"
              variant="secondary"
              onClick={() => setCfg({ items: [...items, 'New Announcement'] })}
            >
              <Plus className="h-3 w-3" /> Add
            </PolarisButton>
          </div>
          {items.map((txt, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <input
                value={txt}
                onChange={(e) =>
                  setCfg({ items: items.map((x, idx) => (idx === i ? e.target.value : x)) })
                }
                className={`${inputCls} flex-1`}
              />
              <button
                type="button"
                onClick={() => setCfg({ items: items.filter((_, idx) => idx !== i) })}
                className="cursor-pointer rounded p-1 text-[#616161] hover:text-[#C5283D]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      );
    }

    /* 10D. DIAMOND JEWELLERY BY OCCASION */
    case 'occasions': {
      const items: Array<{ id: string; name: string; note: string; href: string; image: string }> =
        Array.isArray(cfg.items)
          ? cfg.items
          : [
              { id: 'occ-1', name: 'Engagement', note: 'Solitaires & promise rings', href: '/search?q=Bridal', image: '/images/calliro/occ-engagement.jpg' },
              { id: 'occ-2', name: 'Wedding', note: 'Heritage & bridal creations', href: '/search?q=Bridal', image: '/images/calliro/occ-wedding.jpg' },
              { id: 'occ-3', name: 'Anniversary', note: 'Timeless milestone gifts', href: '/search?q=Gifting', image: '/images/calliro/occ-anniversary.jpg' },
              { id: 'occ-4', name: 'Everyday', note: 'Refined daily diamond wear', href: '/search?q=Everyday+Luxury', image: '/images/calliro/occ-everyday.jpg' },
            ];
      return (
        <div className="space-y-3">
          <label className="block">
            <span className={labelCls}>Section Heading</span>
            <input
              value={section.heading || ''}
              onChange={(e) => updateSection(section.id, { heading: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="block">
            <span className={labelCls}>Desktop Columns</span>
            <select
              value={cfg.columns ?? 4}
              onChange={(e) => setCfg({ columns: Number(e.target.value) })}
              className={inputCls}
            >
              <option value={2}>2 Columns</option>
              <option value={3}>3 Columns</option>
              <option value={4}>4 Columns</option>
            </select>
          </label>
          <div className="space-y-2.5 border-t border-[#EFEFEF] pt-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Occasion Cards ({items.length})</span>
              <PolarisButton
                size="sm"
                variant="secondary"
                onClick={() =>
                  setCfg({
                    items: [
                      ...items,
                      {
                        id: `occ-${Date.now()}`,
                        name: 'New Occasion',
                        note: 'Short subtitle',
                        href: '/jewelry',
                        image: '/images/calliro/occ-everyday.jpg',
                      },
                    ],
                  })
                }
              >
                <Plus className="h-3 w-3" /> Add
              </PolarisButton>
            </div>
            {items.map((item, i) => (
              <div key={item.id} className="space-y-2 rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#003049]">
                    Card {i + 1}: {item.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCfg({ items: items.filter((_, idx) => idx !== i) })}
                    className="cursor-pointer rounded p-1 text-[#616161] hover:text-[#C5283D]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                <div className="overflow-hidden rounded border border-[#E3E3E3] bg-white">
                  {item.image ? (
                    <img src={item.image} alt={item.name} className="h-24 w-full object-cover" />
                  ) : (
                    <div className="flex h-16 items-center justify-center text-[#8A8A8A]">
                      <ImageIcon className="h-5 w-5" />
                    </div>
                  )}
                  <div className="flex gap-1 border-t border-[#E3E3E3] bg-white p-1">
                    <PolarisButton
                      size="sm"
                      variant="secondary"
                      className="flex-1"
                      onClick={() => onPickMedia({ kind: 'card_item', itemIndex: i })}
                    >
                      {item.image ? 'Replace Image' : 'Upload / Pick'}
                    </PolarisButton>
                    {item.image && (
                      <button
                        type="button"
                        onClick={() =>
                          setCfg({
                            items: items.map((x, idx) => (idx === i ? { ...x, image: '' } : x)),
                          })
                        }
                        className="cursor-pointer rounded border border-[#E3E3E3] p-1 hover:text-[#C5283D]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
                <input
                  value={item.name}
                  onChange={(e) =>
                    setCfg({
                      items: items.map((x, idx) => (idx === i ? { ...x, name: e.target.value } : x)),
                    })
                  }
                  placeholder="Title (e.g. Everyday)"
                  className={inputCls}
                />
                <input
                  value={item.note}
                  onChange={(e) =>
                    setCfg({
                      items: items.map((x, idx) => (idx === i ? { ...x, note: e.target.value } : x)),
                    })
                  }
                  placeholder="Subtitle"
                  className={inputCls}
                />
                <input
                  value={item.href}
                  onChange={(e) =>
                    setCfg({
                      items: items.map((x, idx) => (idx === i ? { ...x, href: e.target.value } : x)),
                    })
                  }
                  placeholder="Link URL (e.g. /search?q=Everyday+Luxury)"
                  className={inputCls}
                />
              </div>
            ))}
=======
          {/* Empty State */}
          <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">Empty State</p>
            <label className="block">
              <span className={labelCls}>Empty Heading</span>
              <input
                value={cfg.emptyHeading || ''}
                onChange={(e) => setCfg({ emptyHeading: e.target.value })}
                placeholder="No pieces match those filters"
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className={labelCls}>Empty CTA Label</span>
              <input
                value={cfg.emptyCtaLabel || ''}
                onChange={(e) => setCfg({ emptyCtaLabel: e.target.value })}
                placeholder="Clear All Filters"
                className={inputCls}
              />
            </label>
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
          </div>
        </div>
      );
    }

<<<<<<< HEAD
    /* 10E. PERSONALISED SERVICES */
    case 'services': {
      const items: Array<{ id: string; title: string; desc: string; cta: string; href: string; image: string }> =
        Array.isArray(cfg.items)
          ? cfg.items
          : [
              { id: 'srv-1', title: 'Virtual Consultation', desc: 'Connect with a Calliro specialist via video call before selecting your piece.', cta: 'Schedule a call', href: '/appointments', image: '/images/calliro/exp-video.jpg' },
              { id: 'srv-2', title: 'Custom Ring Studio', desc: 'Choose your setting, metal purity, diamond shape, carat, and engraving.', cta: 'Start designing', href: '/custom-ring-builder', image: '/images/calliro/occ-engagement.jpg' },
              { id: 'srv-3', title: 'Style Guide Quiz', desc: 'Match your occasion and preference against live Calliro catalogue records.', cta: 'Take the quiz', href: '/style-quiz', image: '/images/calliro/sig-mangalsutras.jpg' },
            ];
      return (
        <div className="space-y-3">
          <label className="block">
            <span className={labelCls}>Section Heading</span>
            <input
              value={section.heading || ''}
              onChange={(e) => updateSection(section.id, { heading: e.target.value })}
              className={inputCls}
            />
          </label>
          <div className="space-y-2.5 border-t border-[#EFEFEF] pt-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Service Cards ({items.length})</span>
              <PolarisButton
                size="sm"
                variant="secondary"
                onClick={() =>
                  setCfg({
                    items: [
                      ...items,
                      {
                        id: `srv-${Date.now()}`,
                        title: 'New Service',
                        desc: 'Short description.',
                        cta: 'Learn more',
                        href: '/appointments',
                        image: '/images/calliro/exp-video.jpg',
                      },
                    ],
                  })
                }
              >
                <Plus className="h-3 w-3" /> Add
              </PolarisButton>
            </div>
            {items.map((item, i) => (
              <div key={item.id} className="space-y-2 rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#003049]">
                    Card {i + 1}: {item.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCfg({ items: items.filter((_, idx) => idx !== i) })}
                    className="cursor-pointer rounded p-1 text-[#616161] hover:text-[#C5283D]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                <div className="overflow-hidden rounded border border-[#E3E3E3] bg-white">
                  {item.image ? (
                    <img src={item.image} alt={item.title} className="h-20 w-full object-cover" />
                  ) : (
                    <div className="flex h-14 items-center justify-center text-[#8A8A8A]">
                      <ImageIcon className="h-5 w-5" />
                    </div>
                  )}
                  <div className="flex gap-1 border-t border-[#E3E3E3] bg-white p-1">
                    <PolarisButton
                      size="sm"
                      variant="secondary"
                      className="flex-1"
                      onClick={() => onPickMedia({ kind: 'card_item', itemIndex: i })}
                    >
                      {item.image ? 'Replace Image' : 'Upload / Pick'}
                    </PolarisButton>
                  </div>
                </div>
                <input
                  value={item.title}
                  onChange={(e) =>
                    setCfg({
                      items: items.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x)),
                    })
                  }
                  placeholder="Title"
                  className={inputCls}
                />
                <textarea
                  rows={2}
                  value={item.desc}
                  onChange={(e) =>
                    setCfg({
                      items: items.map((x, idx) => (idx === i ? { ...x, desc: e.target.value } : x)),
                    })
                  }
                  placeholder="Description"
                  className={inputCls}
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    value={item.cta}
                    onChange={(e) =>
                      setCfg({
                        items: items.map((x, idx) => (idx === i ? { ...x, cta: e.target.value } : x)),
                      })
                    }
                    placeholder="Link Text"
                    className={inputCls}
                  />
                  <input
                    value={item.href}
                    onChange={(e) =>
                      setCfg({
                        items: items.map((x, idx) => (idx === i ? { ...x, href: e.target.value } : x)),
                      })
                    }
                    placeholder="Link URL"
                    className={inputCls}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    /* 10F. NEWSLETTER SIGNUP */
    case 'newsletter':
      return (
        <div className="space-y-3">
          <label className="block">
            <span className={labelCls}>Heading</span>
            <input
              value={section.heading || ''}
              onChange={(e) => updateSection(section.id, { heading: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="block">
            <span className={labelCls}>Description</span>
            <textarea
              rows={2}
              value={section.body || ''}
              onChange={(e) => updateSection(section.id, { body: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="block">
            <span className={labelCls}>Email Input Placeholder</span>
            <input
              value={cfg.placeholder ?? 'Enter your email address'}
              onChange={(e) => setCfg({ placeholder: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="block">
            <span className={labelCls}>Button Label</span>
            <input
              value={section.ctaLabel || 'Subscribe'}
              onChange={(e) => updateSection(section.id, { ctaLabel: e.target.value })}
              className={inputCls}
            />
          </label>
        </div>
      );

    /* 10G. FAQ ACCORDION */
    case 'faq_accordion': {
      const items: Array<{ q: string; a: string }> = Array.isArray(cfg.items)
        ? cfg.items
        : [
            { q: 'How is jewellery priced at Calliro by Hanvika?', a: 'Every eligible product displays a transparent INR (₹) breakup covering metal value, diamond value, making charges, and applicable GST.' },
            { q: 'When are IGI, SGL, and BIS hallmark badges shown?', a: 'Certification and hallmark badges are displayed strictly on pieces linked to verified laboratory or hallmark records in our database.' },
            { q: 'Can I request a custom engagement ring?', a: 'Yes. Use our Custom Ring Builder to choose setting style, metal purity, diamond shape, carat weight, and ring size.' },
            { q: 'What are the return, exchange, and buyback terms?', a: 'Exact return windows, lifetime exchange formulas, and buyback percentages are published inside our Policies section.' },
          ];
      return (
        <div className="space-y-3">
          <label className="block">
            <span className={labelCls}>Section Heading</span>
            <input
              value={section.heading || ''}
              onChange={(e) => updateSection(section.id, { heading: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="block">
            <span className={labelCls}>Subtitle</span>
            <textarea
              rows={2}
              value={section.body || ''}
              onChange={(e) => updateSection(section.id, { body: e.target.value })}
              className={inputCls}
            />
          </label>
          <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Questions ({items.length})</span>
              <PolarisButton
                size="sm"
                variant="secondary"
                onClick={() =>
                  setCfg({ items: [...items, { q: 'New question?', a: 'Answer here.' }] })
                }
              >
                <Plus className="h-3 w-3" /> Add
              </PolarisButton>
            </div>
            {items.map((item, i) => (
              <div key={i} className="space-y-1.5 rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] p-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-semibold text-[#003049]">FAQ {i + 1}</span>
                  <button
                    type="button"
                    onClick={() => setCfg({ items: items.filter((_, idx) => idx !== i) })}
                    className="cursor-pointer rounded p-1 text-[#616161] hover:text-[#C5283D]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                <input
                  value={item.q}
                  onChange={(e) =>
                    setCfg({
                      items: items.map((x, idx) => (idx === i ? { ...x, q: e.target.value } : x)),
                    })
                  }
                  placeholder="Question"
                  className={inputCls}
                />
                <textarea
                  rows={2}
                  value={item.a}
                  onChange={(e) =>
                    setCfg({
                      items: items.map((x, idx) => (idx === i ? { ...x, a: e.target.value } : x)),
                    })
                  }
                  placeholder="Answer"
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    /* 11. EDITORIAL / SPOTLIGHT / NEWSLETTER / STYLE GUIDE */
=======
    /* 12. PRODUCT DETAIL PAGE (Main Product Info) */
    case 'product_information':
      return (
        <div className="space-y-4">
          <div className="rounded-md border border-[#E3E3E3] bg-[#FAF8F5] px-2.5 py-2 text-[11px] text-[#003049]">
            Controls PDP layout &amp; labels only. Actual price, SKU, inventory, variants &amp; photos stay in Products Admin.
          </div>

          <Link to="/admin/products" className="block">
            <PolarisButton size="sm" variant="secondary" className="w-full">Edit Product Data →</PolarisButton>
          </Link>

          {/* Gallery Settings */}
          <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">Product Gallery</p>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Thumbnails</span>
              <input type="checkbox" checked={cfg.showThumbnails !== false} onChange={(e) => setCfg({ showThumbnails: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Image Zoom</span>
              <input type="checkbox" checked={cfg.showZoom !== false} onChange={(e) => setCfg({ showZoom: e.target.checked })} />
            </label>
          </div>

          {/* Buy Box & Labels */}
          <div className="space-y-2.5 border-t border-[#EFEFEF] pt-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">Product Info &amp; CTAs</p>
            <label className="block">
              <span className={labelCls}>Add to Bag Button Label</span>
              <input
                value={cfg.addToBagLabel || ''}
                onChange={(e) => setCfg({ addToBagLabel: e.target.value })}
                placeholder="Add to Bag"
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className={labelCls}>Buy Now Button Label</span>
              <input
                value={cfg.buyNowLabel || ''}
                onChange={(e) => setCfg({ buyNowLabel: e.target.value })}
                placeholder="Buy Now"
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className={labelCls}>Tax Note Under Price</span>
              <input
                value={cfg.taxNote || ''}
                onChange={(e) => setCfg({ taxNote: e.target.value })}
                placeholder="Inclusive of all taxes"
                className={inputCls}
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Buy Now Button</span>
              <input type="checkbox" checked={cfg.showBuyNow !== false} onChange={(e) => setCfg({ showBuyNow: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Wishlist Button</span>
              <input type="checkbox" checked={cfg.showWishlist !== false} onChange={(e) => setCfg({ showWishlist: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Pincode Checker</span>
              <input type="checkbox" checked={cfg.showPincode !== false} onChange={(e) => setCfg({ showPincode: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span>Show Trust Badges</span>
              <input type="checkbox" checked={cfg.showTrustBadges !== false} onChange={(e) => setCfg({ showTrustBadges: e.target.checked })} />
            </label>
          </div>
        </div>
      );

    /* 13. EDITORIAL / SPOTLIGHT / NEWSLETTER / STYLE GUIDE */
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
    default:
      return (
        <div className="space-y-3">
          <div>
            <span className={labelCls}>Section Image</span>
            <div className="overflow-hidden rounded-lg border border-[#E3E3E3] bg-[#F7F5F2]">
              {section.mediaUrl ? (
                <img src={section.mediaUrl} alt="" className="h-24 w-full object-cover" />
              ) : (
                <div className="flex h-16 items-center justify-center text-[#8A8A8A]"><ImageIcon className="h-5 w-5" /></div>
              )}
              <div className="flex gap-1 border-t border-[#E3E3E3] bg-white p-1">
                <PolarisButton size="sm" variant="secondary" className="flex-1" onClick={() => onPickMedia({ kind: 'section' })}>
                  {section.mediaUrl ? 'Replace' : 'Upload / Pick'}
                </PolarisButton>
              </div>
            </div>
          </div>
          <label className="block"><span className={labelCls}>Eyebrow</span><input value={section.eyebrow || ''} onChange={(e) => updateSection(section.id, { eyebrow: e.target.value })} className={inputCls} /></label>
          <label className="block"><span className={labelCls}>Heading</span><input value={section.heading || ''} onChange={(e) => updateSection(section.id, { heading: e.target.value })} className={inputCls} /></label>
          <label className="block"><span className={labelCls}>Body Copy</span><textarea rows={3} value={section.body || ''} onChange={(e) => updateSection(section.id, { body: e.target.value })} className={inputCls} /></label>
          <div className="grid grid-cols-2 gap-1.5">
            <input value={section.ctaLabel || ''} onChange={(e) => updateSection(section.id, { ctaLabel: e.target.value })} placeholder="Button Label" className={inputCls} />
            <select value={section.ctaHref || '/jewelry'} onChange={(e) => updateSection(section.id, { ctaHref: e.target.value })} className={inputCls}>{QUICK_LINKS.map((l) => <option key={l.href} value={l.href}>{l.label}</option>)}</select>
          </div>
        </div>
      );
  }
}
