import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import Link from '@/compat/link';
import { Minus, Plus } from 'lucide-react';
import { CollectionsCoverflow } from '@/components/home/CollectionsCoverflow';
import { MediaRenderer } from '@/components/ui/MediaRenderer';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { getCategoryImage } from '@/lib/assets';
import { formatInrFromPaise } from '@/lib/format';
import type { Category, ProductListItem } from '@/types';
import type { ThemeSection } from '@/types/theme';

/**
 * Default Spotlight Accordion settings — easy to tweak here or via /admin/theme.
 */
export const DEFAULT_SPOTLIGHT_SETTINGS = {
  insetHorizontalPct: 19,
  insetVerticalPct: 19,
  mobileInsetHorizontalPct: 14,
  mobileInsetVerticalPct: 15,
  grayscalePct: 100,
  brightnessPct: 84,
  focalPoint: '50% 42%',
  showFrameBorder: true,
  frameBorderColor: 'rgba(255, 255, 255, 0.25)',
  leftBgColor: '#FFFFFF',
  headingColor: '#002235',
  activeTextColor: '#002235',
  mutedTextColor: '#527283',
  layoutMode: 'split_accordion' as 'split_accordion' | 'carousel' | 'grid',
  mediaSide: 'right' as 'right' | 'left',
  headingCase: 'uppercase' as 'uppercase' | 'title',
  triggerMode: 'click' as 'click' | 'hover_click',
  autoCycle: false,
  autoCycleSeconds: 6,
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
  const insetH = typeof cfg.insetHorizontalPct === 'number' ? cfg.insetHorizontalPct : DEFAULT_SPOTLIGHT_SETTINGS.insetHorizontalPct;
  const insetV = typeof cfg.insetVerticalPct === 'number' ? cfg.insetVerticalPct : DEFAULT_SPOTLIGHT_SETTINGS.insetVerticalPct;
  const grayscalePct = typeof cfg.grayscalePct === 'number' ? cfg.grayscalePct : DEFAULT_SPOTLIGHT_SETTINGS.grayscalePct;
  const brightnessPct = typeof cfg.brightnessPct === 'number' ? cfg.brightnessPct : DEFAULT_SPOTLIGHT_SETTINGS.brightnessPct;
  const focalPoint = cfg.focalPoint || DEFAULT_SPOTLIGHT_SETTINGS.focalPoint;
  const showFrameBorder = cfg.showFrameBorder !== false;
  const leftBgColor = themeSection?.style?.backgroundColor || cfg.leftBgColor || DEFAULT_SPOTLIGHT_SETTINGS.leftBgColor;
  const headingColor = themeSection?.style?.headingColor || cfg.headingColor || DEFAULT_SPOTLIGHT_SETTINGS.headingColor;
  const activeTextColor = cfg.activeTextColor || DEFAULT_SPOTLIGHT_SETTINGS.activeTextColor;
  const mutedTextColor = cfg.mutedTextColor || DEFAULT_SPOTLIGHT_SETTINGS.mutedTextColor;
  const autoCycle = Boolean(cfg.autoCycle);
  const autoCycleMs = Math.max(3000, (cfg.autoCycleSeconds || DEFAULT_SPOTLIGHT_SETTINGS.autoCycleSeconds) * 1000);

  const heading = themeSection?.heading || 'Signature Collections';
  const eyebrow = themeSection?.eyebrow || '';

  // Merge live DB piece counts + featured product links per collection slug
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
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const update = () => setIsMobile(window.innerWidth < 1024);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    if (!autoCycle || enriched.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % enriched.length);
    }, autoCycleMs);
    return () => window.clearInterval(timer);
  }, [autoCycle, autoCycleMs, enriched.length]);

  if (enriched.length === 0) return null;

  // Alternate layouts selectable in Theme Customizer
  if (layoutMode === 'carousel') {
    return (
      <CollectionsCoverflow
        categories={collections}
        title={heading}
        subtitle={themeSection?.body || 'Discover signature silhouettes crafted for everyday wear and lasting milestones.'}
      />
    );
  }

  if (layoutMode === 'grid') {
    return (
      <section className="bg-[#FFFFFF] py-16">
        <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
          <h2 className="mb-10 text-center font-display text-3xl font-normal text-[#002235] sm:text-4xl">
            {heading}
          </h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-6">
            {enriched.map((item) => (
              <Link
                key={item.id}
                href={`/jewelry/${item.slug}`}
                className="group relative aspect-[4/5] overflow-hidden rounded-[6px] bg-[#1E1C1B]"
              >
                {item.mediaUrl && (
                  <MediaRenderer
                    src={item.mediaUrl}
                    alt={item.name}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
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

  const active = enriched[activeIdx % enriched.length];
  const effInsetH = isMobile ? DEFAULT_SPOTLIGHT_SETTINGS.mobileInsetHorizontalPct : insetH;
  const effInsetV = isMobile ? DEFAULT_SPOTLIGHT_SETTINGS.mobileInsetVerticalPct : insetV;
  const clipValue = `inset(${effInsetV}% ${effInsetH}% ${effInsetV}% ${effInsetH}%)`;

  function handleKeyNav(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((idx + 1) % enriched.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((idx - 1 + enriched.length) % enriched.length);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setActiveIdx(idx);
    }
  }

  return (
    <section
      className="w-full overflow-x-clip bg-[#FFFFFF]"
      data-section-id={themeSection?.id || 'sec-collections'}
      data-section-type="collections"
      data-section-label="Signature Collections"
    >
      <div className="mx-auto grid w-full max-w-[1600px] grid-cols-1 lg:min-h-[660px] lg:grid-cols-2">
        {/* LEFT COLUMN (Mobile: below image; Desktop: left or right per config) */}
        <div
          style={{ backgroundColor: leftBgColor }}
          className={`order-2 flex flex-col justify-center px-7 py-14 sm:px-12 md:px-14 lg:px-20 lg:py-20 ${
            mediaSide === 'left' ? 'lg:order-2' : 'lg:order-1'
          }`}
        >
          <ScrollReveal variant="fade-up" className="w-full max-w-md">
            {eyebrow && (
              <p className="mb-2 font-sans text-[11px] font-medium uppercase tracking-[0.16em] text-[#527283]">
                {eyebrow}
              </p>
            )}
            <h2
              style={{ color: headingColor }}
              className={`font-display text-[30px] font-normal leading-[1.08] sm:text-[38px] lg:text-[42px] ${
                headingCase === 'uppercase'
                  ? 'uppercase tracking-[0.06em]'
                  : 'tracking-[-0.01em]'
              }`}
            >
              {heading}
            </h2>

            {/* Interactive Minimal Accordion */}
            <div className="mt-9 divide-y divide-[#DBE2E6]/80 border-t border-[#DBE2E6]/80">
              {enriched.map((item, idx) => {
                const isOpen = idx === activeIdx;
                return (
                  <div
                    key={item.id}
                    data-block-id={`col-${item.slug}`}
                    data-block-label={item.name}
                    className="py-4"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setActiveIdx(idx)}
                      onMouseEnter={() => {
                        if (triggerMode === 'hover_click' && !isMobile) {
                          setActiveIdx(idx);
                        }
                      }}
                      onKeyDown={(e) => handleKeyNav(e, idx)}
                      style={{ color: isOpen ? activeTextColor : mutedTextColor }}
                      className="group flex w-full cursor-pointer items-center gap-4 text-left transition-colors duration-300 hover:text-[#002235] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003049]"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                        {isOpen ? (
                          <Minus className="h-4 w-4 stroke-[1.4]" />
                        ) : (
                          <Plus className="h-4 w-4 stroke-[1.4] transition-transform duration-300 group-hover:rotate-90" />
                        )}
                      </span>
                      <span
                        className={`font-sans text-[19px] leading-snug sm:text-[21px] ${
                          isOpen ? 'font-normal' : 'font-light'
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
                          'grid-template-rows 400ms cubic-bezier(0.22, 1, 0.36, 1), opacity 350ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                      className="grid"
                    >
                      <div className="overflow-hidden">
                        <div className="pl-9 pt-3">
                          <p className="max-w-sm font-sans text-[13.5px] leading-relaxed text-[#527283]">
                            {item.description}
                          </p>
                          <Link
                            href={`/jewelry/${item.slug}`}
                            className="mt-4 inline-block border-b border-[#002235] pb-0.5 font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-[#002235] transition-colors hover:border-[#003049] hover:text-[#003049]"
                          >
                            {item.liveCount > 0
                              ? `${item.liveCount} ${item.liveCount === 1 ? 'Piece' : 'Pieces'}`
                              : 'Explore Collection'}
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollReveal>
        </div>

        {/* RIGHT COLUMN: Sub-Pixel Aligned Monochrome-to-Color Spotlight */}
        <div
          className={`order-1 relative aspect-[4/5] w-full overflow-hidden bg-[#1E1C1B] lg:aspect-auto lg:h-full lg:min-h-[660px] ${
            mediaSide === 'left' ? 'lg:order-1' : 'lg:order-2'
          }`}
        >
          <Link
            href={
              active.featuredProduct
                ? `/products/${active.featuredProduct.slug}`
                : `/jewelry/${active.slug}`
            }
            aria-label={active.featuredProduct ? cleanProductTitle(active.featuredProduct.name) : active.name}
            className="group relative block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80"
          >
            {active.mediaUrl && (
              <div
                key={`${active.id}-${active.mediaUrl}`}
                className="relative h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                {/* Layer 1: Full-Bleed Monochrome Background */}
                <MediaRenderer
                  src={active.mediaUrl}
                  alt={active.name}
                  autoPlay={false}
                  loop
                  muted
                  controls={false}
                  isDecorative
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  style={{
                    objectPosition: focalPoint,
                    filter: `grayscale(${grayscalePct}%) contrast(0.95) brightness(${brightnessPct}%)`,
                  }}
                />

                {/* Layer 2: Exact Sub-Pixel Aligned Full-Color Spotlight Window */}
                <MediaRenderer
                  src={active.mediaUrl}
                  alt=""
                  autoPlay
                  loop
                  muted
                  controls={false}
                  isDecorative
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-[clip-path,transform] duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  style={{
                    objectPosition: focalPoint,
                    clipPath: clipValue,
                  }}
                />

                {/* Razor-Sharp Hairline Spotlight Frame */}
                {showFrameBorder && (
                  <div
                    aria-hidden="true"
                    style={{
                      top: `${effInsetV}%`,
                      right: `${effInsetH}%`,
                      bottom: `${effInsetV}%`,
                      left: `${effInsetH}%`,
                      borderColor: cfg.frameBorderColor || DEFAULT_SPOTLIGHT_SETTINGS.frameBorderColor,
                    }}
                    className="pointer-events-none absolute border"
                  />
                )}
              </div>
            )}

            {/* Subtle Lower-Edge Gradient Only for Caption Contrast */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />

            {/* Bottom-Left Editorial Caption Overlay */}
            <div className="absolute bottom-6 left-6 right-6 z-10 text-white sm:bottom-8 sm:left-8">
              <p className="font-sans text-[10px] font-medium uppercase tracking-[0.18em] text-white/80">
                Calliro by Hanvika
              </p>
              {active.featuredProduct ? (
                <>
                  <p className="mt-1 truncate font-sans text-[14px] font-normal text-white sm:text-[15px]">
                    {cleanProductTitle(active.featuredProduct.name)}
                  </p>
                  {active.featuredProduct.displayPricePaise && active.featuredProduct.displayPricePaise > 0 && (
                    <p className="mt-0.5 tabular-nums font-sans text-[15px] font-light tracking-[0.02em] text-white/95 sm:text-[17px]">
                      {formatInrFromPaise(active.featuredProduct.displayPricePaise)}
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-1 font-sans text-[13.5px] font-normal text-white/95">
                  Explore {active.name} →
                </p>
              )}
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
