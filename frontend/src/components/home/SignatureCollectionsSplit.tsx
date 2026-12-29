import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import Link from '@/compat/link';
import { ArrowRight, Minus, Plus } from 'lucide-react';
import { CollectionsCoverflow } from '@/components/home/CollectionsCoverflow';
import { MediaRenderer } from '@/components/ui/MediaRenderer';
import { getCategoryImage } from '@/lib/assets';
import { formatInrFromPaise } from '@/lib/format';
import type { Category, ProductListItem } from '@/types';
import type { ThemeSection } from '@/types/theme';

/**
 * Default Signature Collections Split settings — editable via /admin/theme.
 */
export const DEFAULT_SPOTLIGHT_SETTINGS = {
  insetTopPct: 11,
  insetRightPct: 8,
  insetBottomPct: 17,
  insetLeftPct: 8,
  insetHorizontalPct: 8,
  insetVerticalPct: 11,
  mobileInsetHorizontalPct: 7,
  mobileInsetVerticalPct: 11,
  grayscalePct: 100,
  brightnessPct: 66,
  focalPoint: '50% 45%',
  showFrameBorder: true,
  frameBorderColor: 'rgba(255, 255, 255, 0.25)',
  leftBgColor: 'var(--section-bg, #FFFFFF)',
  headingColor: 'var(--section-fg, #003049)',
  activeTextColor: 'var(--section-fg, #003049)',
  mutedTextColor: 'var(--section-muted, rgba(0, 48, 73, 0.62))',
  layoutMode: 'split_accordion' as 'split_accordion' | 'carousel' | 'grid',
  mediaSide: 'right' as 'right' | 'left',
  headingCase: 'uppercase' as 'uppercase' | 'title',
  triggerMode: 'click' as 'click' | 'hover_click',
  autoCycle: true,
  autoCycleSeconds: 5,
};

const COLLECTION_SPOTLIGHT_OVERRIDES: Record<
  string,
  { top: number; right: number; bottom: number; left: number; focalPoint?: string }
> = {
  solitaires: { top: 11, right: 8, bottom: 17, left: 8, focalPoint: '50% 48%' },
  'engagement-rings': { top: 11, right: 8, bottom: 17, left: 8, focalPoint: '50% 48%' },
  mangalsutras: { top: 11, right: 7, bottom: 18, left: 7, focalPoint: '50% 45%' },
  earrings: { top: 11, right: 6, bottom: 18, left: 6, focalPoint: '50% 48%' },
  bracelets: { top: 11, right: 7, bottom: 18, left: 7, focalPoint: '50% 50%' },
  necklaces: { top: 11, right: 8, bottom: 18, left: 8, focalPoint: '50% 42%' },
};

function cleanProductTitle(name: string): string {
  return name.replace(/\s*\(Sample\)\s*$/i, '').trim();
}

export interface SignatureCollectionsSplitProps {
  collections: Category[];
  liveCategories?: Category[];
  liveProducts?: ProductListItem[];
  themeSection?: ThemeSection | null;
}

export function SignatureCollectionsSplit({
  collections,
  liveCategories = [],
  liveProducts = [],
  themeSection,
}: SignatureCollectionsSplitProps) {
  const cfg = (themeSection?.config || {}) as Partial<typeof DEFAULT_SPOTLIGHT_SETTINGS>;
  const layoutMode = cfg.layoutMode || DEFAULT_SPOTLIGHT_SETTINGS.layoutMode;
  const mediaSide = cfg.mediaSide || DEFAULT_SPOTLIGHT_SETTINGS.mediaSide;
  const headingCase = cfg.headingCase || DEFAULT_SPOTLIGHT_SETTINGS.headingCase;
  const triggerMode = cfg.triggerMode || DEFAULT_SPOTLIGHT_SETTINGS.triggerMode;
  const grayscalePct =
    typeof cfg.grayscalePct === 'number'
      ? cfg.grayscalePct
      : DEFAULT_SPOTLIGHT_SETTINGS.grayscalePct;
  const brightnessPct =
    typeof cfg.brightnessPct === 'number'
      ? cfg.brightnessPct
      : DEFAULT_SPOTLIGHT_SETTINGS.brightnessPct;
  const focalPoint = cfg.focalPoint || DEFAULT_SPOTLIGHT_SETTINGS.focalPoint;
  const showFrameBorder = cfg.showFrameBorder !== false;
  const frameBorderColor =
    cfg.frameBorderColor || DEFAULT_SPOTLIGHT_SETTINGS.frameBorderColor;
  const leftBgColor =
    themeSection?.style?.backgroundColor ||
    cfg.leftBgColor ||
    DEFAULT_SPOTLIGHT_SETTINGS.leftBgColor;
  const headingColor =
    themeSection?.style?.headingColor ||
    cfg.headingColor ||
    DEFAULT_SPOTLIGHT_SETTINGS.headingColor;
  const activeTextColor = cfg.activeTextColor || DEFAULT_SPOTLIGHT_SETTINGS.activeTextColor;
  const mutedTextColor = cfg.mutedTextColor || DEFAULT_SPOTLIGHT_SETTINGS.mutedTextColor;
  const autoCycle = cfg.autoCycle ?? DEFAULT_SPOTLIGHT_SETTINGS.autoCycle;
  const autoCycleMs = Math.max(
    2500,
    Math.round((Number(cfg.autoCycleSeconds) || DEFAULT_SPOTLIGHT_SETTINGS.autoCycleSeconds) * 1000)
  );

  const heading = themeSection?.heading || 'Signature Collections';
  const subtitle =
    themeSection?.body ||
    'Six curated silhouettes crafted for daily brilliance and heirloom moments.';

  const enriched = useMemo(() => {
    const catBySlug = new Map(liveCategories.map((c) => [c.slug, c]));
    return collections.map((col) => {
      const dbCat = catBySlug.get(col.slug);
      const count = dbCat
        ? dbCat.productCount + (dbCat.demoProductCount || 0)
        : col.productCount;
      const featured =
        liveProducts.find((p) => p.category?.slug === col.slug) || null;
      const mediaUrl = col.imageUrl || dbCat?.imageUrl || getCategoryImage(col.slug) || '';
      return {
        ...col,
        liveCount: count,
        description:
          col.description ||
          dbCat?.description ||
          'Refined lab-grown diamond silhouettes designed for everyday elegance and milestone moments.',
        mediaUrl,
        featuredProduct: featured,
      };
    });
  }, [collections, liveCategories, liveProducts]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [cycleKey, setCycleKey] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const isPreviewDraft =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === 'draft';

  useEffect(() => {
    const update = () => setIsMobile(window.innerWidth < 1024);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    const onVis = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () =>
      setReducedMotion(
        mq.matches || document.documentElement.dataset.animations === 'off'
      );
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const canAutoRotate =
    autoCycle && enriched.length > 1 && !reducedMotion && !isPreviewDraft;
  const isPaused = isTabHidden;

  useEffect(() => {
    if (!canAutoRotate || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % enriched.length);
      setCycleKey((k) => k + 1);
    }, autoCycleMs);
    return () => window.clearInterval(timer);
  }, [canAutoRotate, isPaused, autoCycleMs, enriched.length, cycleKey]);

  const selectCollection = (idx: number) => {
    setActiveIdx(idx);
    setCycleKey((k) => k + 1);
  };

  if (enriched.length === 0) return null;

  if (layoutMode === 'carousel') {
    return (
      <CollectionsCoverflow
        categories={collections}
        title={heading}
        subtitle={subtitle}
      />
    );
  }

  if (layoutMode === 'grid') {
    return (
      <section className="relative isolate overflow-hidden bg-[#FFFFFF] py-16">
        <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
          <h2 className="mb-10 text-center font-display text-3xl font-normal text-[#003049] sm:text-4xl">
            {heading}
          </h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-6">
            {enriched.map((item) => (
              <Link
                key={item.id}
                href={`/jewelry/${item.slug}`}
                className="group relative aspect-[4/5] overflow-hidden rounded-[12px] bg-[var(--color-surface-soft)]"
              >
                {item.mediaUrl && (
                  <MediaRenderer
                    src={item.mediaUrl}
                    alt={item.name}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[rgba(0,20,32,0.72)] via-[rgba(0,20,32,0.2)] to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
                  <p className="font-display text-2xl">{item.name}</p>
                  <span className="mt-1 inline-block border-b border-white/60 pb-0.5 text-[11px] uppercase tracking-[0.12em]">
                    {item.liveCount > 0 ? `${item.liveCount} Pieces` : 'Explore'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const safeIdx = activeIdx % enriched.length;
  const active = enriched[safeIdx];
  const getSlideSpotlight = (slug: string) => {
    const override = COLLECTION_SPOTLIGHT_OVERRIDES[slug];
    if (override) {
      return {
        top: override.top,
        right: override.right,
        bottom: override.bottom,
        left: override.left,
        focalPoint: override.focalPoint || focalPoint,
      };
    }
    const baseH = isMobile
      ? typeof cfg.mobileInsetHorizontalPct === 'number'
        ? cfg.mobileInsetHorizontalPct
        : DEFAULT_SPOTLIGHT_SETTINGS.mobileInsetHorizontalPct
      : typeof cfg.insetHorizontalPct === 'number'
      ? cfg.insetHorizontalPct
      : DEFAULT_SPOTLIGHT_SETTINGS.insetRightPct;
    const baseV = isMobile
      ? typeof cfg.mobileInsetVerticalPct === 'number'
        ? cfg.mobileInsetVerticalPct
        : DEFAULT_SPOTLIGHT_SETTINGS.mobileInsetVerticalPct
      : typeof cfg.insetVerticalPct === 'number'
      ? cfg.insetVerticalPct
      : DEFAULT_SPOTLIGHT_SETTINGS.insetTopPct;
    return {
      top: baseV,
      right: baseH,
      bottom: isMobile ? Math.max(baseV, 18) : DEFAULT_SPOTLIGHT_SETTINGS.insetBottomPct,
      left: baseH,
      focalPoint,
    };
  };
  const activeSpot = getSlideSpotlight(active.slug);

  function handleKeyNav(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectCollection((idx + 1) % enriched.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectCollection((idx - 1 + enriched.length) % enriched.length);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      selectCollection(idx);
    }
  }

  return (
    <section
      style={{ backgroundColor: 'var(--section-bg, #FFFFFF)', color: 'var(--section-fg, #003049)' }}
      className="relative isolate w-full overflow-x-clip"
      data-section-id={themeSection?.id || 'sec-collections'}
      data-section-type="collections"
      data-section-label="Signature Collections"
    >
      <div className="grid min-h-[560px] w-full grid-cols-1 items-stretch lg:min-h-[clamp(620px,calc(100vh-80px),780px)] lg:grid-cols-2">
        {/* LEFT COLUMN: Editorial Accordion List */}
        <div
          style={{ backgroundColor: leftBgColor }}
          className={`order-2 flex flex-col justify-center px-6 py-12 lg:pl-14 lg:pr-12 xl:pl-20 xl:pr-16 ${
            mediaSide === 'left' ? 'lg:order-2' : 'lg:order-1'
          }`}
        >
          <div className="w-full max-w-md">
            <h2
              style={{ color: headingColor }}
              className={`font-display text-[32px] font-normal leading-[1.06] sm:text-[40px] lg:text-[44px] ${
                headingCase === 'uppercase'
                  ? 'uppercase tracking-[0.04em]'
                  : 'tracking-[-0.01em]'
              }`}
            >
              {heading}
            </h2>
            {subtitle && (
              <p
                style={{ color: 'var(--section-muted, rgba(0, 48, 73, 0.72))' }}
                className="mt-3 font-sans text-[13.5px] leading-relaxed"
              >
                {subtitle}
              </p>
            )}

            {/* Minimal Accordion with stable min-height & synced 1.5px progress hairline */}
            <div className="mt-8 min-h-[400px] divide-y divide-[color:var(--section-border,var(--color-hairline))] border-t border-[color:var(--section-border,var(--color-hairline))]">
              {enriched.map((item, idx) => {
                const isOpen = idx === safeIdx;
                return (
                  <div
                    key={item.id}
                    data-block-id={`col-${item.slug}`}
                    data-block-label={item.name}
                    className="relative py-4 md:py-[18px]"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => selectCollection(idx)}
                      onMouseEnter={() => {
                        if (triggerMode === 'hover_click' && !isMobile) {
                          selectCollection(idx);
                        }
                      }}
                      onKeyDown={(e) => handleKeyNav(e, idx)}
                      style={{ color: isOpen ? activeTextColor : mutedTextColor }}
                      className="group flex w-full cursor-pointer items-center gap-3.5 text-left transition-colors duration-300 hover:text-[#003049] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003049]"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                        {isOpen ? (
                          <Minus className="h-4 w-4 stroke-[1.6]" />
                        ) : (
                          <Plus className="h-4 w-4 stroke-[1.5] transition-transform duration-300 group-hover:rotate-90" />
                        )}
                      </span>
                      <span
                        className={`font-sans text-[18px] leading-snug sm:text-[20px] ${
                          isOpen ? 'font-medium' : 'font-normal'
                        }`}
                      >
                        {item.name}
                      </span>
                    </button>

                    {/* Smooth Expandable Panel */}
                    <div
                      style={{
                        gridTemplateRows: isOpen ? '1fr' : '0fr',
                        opacity: isOpen ? 1 : 0,
                        transition:
                          'grid-template-rows 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 350ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                      className="grid"
                    >
                      <div className="overflow-hidden">
                        <div className="pl-8.5 pt-2.5">
                          <p
                            style={{ color: 'var(--section-muted, rgba(0, 48, 73, 0.72))' }}
                            className="max-w-sm font-sans text-[13.5px] leading-relaxed"
                          >
                            {item.description}
                          </p>
                          <div className="mt-3.5 flex flex-wrap items-center gap-3">
                            <span
                              style={{
                                borderColor: 'var(--section-border, var(--color-hairline))',
                                color: 'var(--section-fg, #003049)',
                              }}
                              className="rounded-full border px-2.5 py-1 font-sans text-[10.5px] font-semibold uppercase tracking-[0.1em]"
                            >
                              {item.liveCount > 0
                                ? `${item.liveCount} ${item.liveCount === 1 ? 'Piece' : 'Pieces'}`
                                : 'Curated'}
                            </span>
                            <Link
                              href={`/jewelry/${item.slug}`}
                              style={{
                                color: 'var(--section-fg, #003049)',
                                borderColor: 'var(--section-fg, #003049)',
                              }}
                              className="inline-flex items-center gap-1 border-b pb-0.5 font-sans text-[11px] font-semibold uppercase tracking-[0.12em] transition-opacity hover:opacity-75"
                            >
                              Explore Collection <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Full-Height, Right-Flush Sharp-Cornered Monochrome-to-Color Spotlight */}
        <div
          className={`order-1 relative h-[420px] w-full overflow-hidden rounded-none bg-[#181818] sm:h-[500px] lg:h-full ${
            mediaSide === 'left' ? 'lg:order-1' : 'lg:order-2'
          }`}
        >
          <div className="relative h-full w-full overflow-hidden rounded-none bg-[#181818]">
            <Link
              href={
                active.featuredProduct
                  ? `/products/${active.featuredProduct.slug}`
                  : `/jewelry/${active.slug}`
              }
              aria-label={
                active.featuredProduct
                  ? cleanProductTitle(active.featuredProduct.name)
                  : active.name
              }
              className="group relative block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80"
            >
              {/* Stacked slides with synced cross-fade + subtle Ken Burns inside non-scaling spotlight window */}
              {enriched.map((item, idx) => {
                const isCurrent = idx === safeIdx;
                if (!item.mediaUrl) return null;
                const spot = getSlideSpotlight(item.slug);
                const slideClip = `inset(${spot.top}% ${spot.right}% ${spot.bottom}% ${spot.left}%)`;
                const kbStyle =
                  isCurrent && !reducedMotion
                    ? {
                        animationDuration: `${autoCycleMs}ms`,
                        animationPlayState: isPaused ? 'paused' : 'running',
                      }
                    : undefined;
                const kbClass = `h-full w-full ${
                  isCurrent && !reducedMotion ? 'calliro-spotlight-ken-burns' : ''
                }`;
                return (
                  <div
                    key={`${item.id}-${item.mediaUrl}`}
                    aria-hidden={!isCurrent}
                    style={{
                      opacity: isCurrent ? 1 : 0,
                      transition: 'opacity 600ms ease-out',
                      zIndex: isCurrent ? 2 : 1,
                    }}
                    className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden"
                  >
                    {/* Layer 1: Full-Bleed Monochrome Base */}
                    <div className="absolute inset-0 h-full w-full overflow-hidden">
                      <div
                        key={isCurrent ? `kb-bg-${item.id}-${cycleKey}` : `idle-bg-${item.id}`}
                        style={kbStyle}
                        className={kbClass}
                      >
                        <MediaRenderer
                          src={item.mediaUrl}
                          alt={isCurrent ? item.name : ''}
                          autoPlay={false}
                          loop
                          muted
                          controls={false}
                          isDecorative
                          className="h-full w-full object-cover object-center transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                          style={{
                            objectPosition: spot.focalPoint,
                            filter: `grayscale(${grayscalePct}%) brightness(${brightnessPct}%) contrast(0.96)`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Layer 2: Pixel-Locked Full-Color Spotlight Window */}
                    <div
                      style={{ clipPath: slideClip }}
                      className="absolute inset-0 h-full w-full overflow-hidden"
                    >
                      <div
                        key={isCurrent ? `kb-fg-${item.id}-${cycleKey}` : `idle-fg-${item.id}`}
                        style={kbStyle}
                        className={kbClass}
                      >
                        <MediaRenderer
                          src={item.mediaUrl}
                          alt=""
                          autoPlay={isCurrent}
                          loop
                          muted
                          controls={false}
                          isDecorative
                          className="h-full w-full object-cover object-center transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                          style={{ objectPosition: spot.focalPoint }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Razor-Sharp Hairline Spotlight Frame (synced to active slide's clip-path edges) */}
              {showFrameBorder && (
                <div
                  aria-hidden="true"
                  style={{
                    top: `${activeSpot.top}%`,
                    right: `${activeSpot.right}%`,
                    bottom: `${activeSpot.bottom}%`,
                    left: `${activeSpot.left}%`,
                    borderColor: frameBorderColor,
                  }}
                  className="pointer-events-none absolute z-10 border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
              )}

              {/* Smooth Bottom Vignette Gradient for crisp white caption contrast */}
              <div
                aria-hidden="true"
                style={{
                  background:
                    'linear-gradient(to top, rgba(0, 18, 28, 0.80) 0%, rgba(0, 18, 28, 0.28) 38%, transparent 70%)',
                }}
                className="pointer-events-none absolute inset-0 z-10"
              />

              {/* Bottom-Left Editorial Caption Overlay (cleanly beneath spotlight window) */}
              <div
                key={`cap-${active.id}`}
                className="calliro-caption-lift absolute inset-x-0 bottom-0 z-20 p-7 text-white lg:p-10"
              >
                <p className="font-sans text-[10px] font-medium uppercase tracking-[0.18em] text-white/80">
                  Calliro by Hanvika
                </p>
                {active.featuredProduct ? (
                  <>
                    <p className="mt-1 truncate font-sans text-[15px] font-medium text-white sm:text-[17px]">
                      {cleanProductTitle(active.featuredProduct.name)}
                    </p>
                    <div className="mt-0.5 flex items-center gap-3">
                      {active.featuredProduct.displayPricePaise &&
                        active.featuredProduct.displayPricePaise > 0 && (
                          <p className="tabular-nums font-sans text-[15px] font-normal text-white/95 sm:text-[16px]">
                            {formatInrFromPaise(active.featuredProduct.displayPricePaise)}
                          </p>
                        )}
                      <span className="inline-flex items-center gap-1 font-sans text-[11.5px] font-medium text-white/90 transition-transform group-hover:translate-x-0.5">
                        Explore <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="mt-1 inline-flex items-center gap-1 font-sans text-[14px] font-medium text-white/95">
                    Explore {active.name} <ArrowRight className="h-3.5 w-3.5" />
                  </p>
                )}
              </div>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
