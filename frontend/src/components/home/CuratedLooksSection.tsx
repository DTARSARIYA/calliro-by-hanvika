import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from '@/compat/link';
import { ChevronRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { MediaRenderer } from '@/components/ui/MediaRenderer';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import type { ProductListItem } from '@/types';
import type { ThemeSection } from '@/types/theme';

type CardSlot = 'top-left' | 'bottom-left' | 'top-right' | 'bottom-right';

interface HotspotConfig {
  id: string;
  slot: CardSlot;
  index: number;
  label: string;
  /** Exact percentage coordinates anchored to the centered portrait image box */
  x: number;
  y: number;
  reticleSizePx: number;
  slug: string;
  fallbackHref: string;
  fallbackName: string;
  fallbackImage: string;
}

const LOOK_IMAGE = '/images/calliro/curated-look.jpg';

const DEFAULT_LOOK_HOTSPOTS: HotspotConfig[] = [
  {
    id: 'ring',
    slot: 'top-left',
    index: 1,
    label: 'Solitaire Ring',
    x: 71.5,
    y: 49.5,
    reticleSizePx: 36,
    slug: 'aurelia-solitaire-ring-sample',
    fallbackHref: '/jewelry/engagement-rings',
    fallbackName: 'Aurelia Solitaire Ring',
    fallbackImage: '/images/calliro/cat-engagement-rings.avif',
  },
  {
    id: 'bracelet',
    slot: 'bottom-left',
    index: 2,
    label: 'Tennis Bracelet',
    x: 69.5,
    y: 84.0,
    reticleSizePx: 36,
    slug: 'vespera-classic-tennis-bracelet',
    fallbackHref: '/jewelry/bracelets',
    fallbackName: 'Vespera Classic Tennis Bracelet',
    fallbackImage: '/images/calliro/solitaire-cat-bracelets.jpg',
  },
  {
    id: 'earring',
    slot: 'top-right',
    index: 3,
    label: 'Diamond Earrings',
    x: 65.5,
    y: 36.5,
    reticleSizePx: 36,
    slug: 'lumiere-diamond-studs-sample',
    fallbackHref: '/jewelry/earrings',
    fallbackName: 'Lumiere Diamond Studs',
    fallbackImage: '/images/calliro/cat-earrings.avif',
  },
  {
    id: 'pendant',
    slot: 'bottom-right',
    index: 4,
    label: 'Teardrop Pendant',
    x: 50.5,
    y: 67.0,
    reticleSizePx: 38,
    slug: 'sora-teardrop-pendant-sample',
    fallbackHref: '/jewelry/pendants',
    fallbackName: 'Sora Teardrop Pendant',
    fallbackImage: '/images/calliro/cat-pendants.jpg',
  },
];

function cleanTitle(name: string): string {
  return name.replace(/\s*\(Sample\)\s*$/i, '').trim();
}

interface ConnectorLine {
  id: string;
  d: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function CuratedLooksSection({
  themeSection,
}: {
  themeSection?: ThemeSection | null;
}) {
  const cfg = (themeSection?.config || {}) as {
    backdropColor?: string;
    cardSurface?: 'frosted_ivory' | 'solid_ivory' | 'dark_translucent';
    lineColor?: string;
    lineWidth?: number;
    reticleStyle?: 'square' | 'dot';
    showShopLookCta?: boolean;
  };

  const backdropColor = cfg.backdropColor || '#3A2922';
  const cardSurface = cfg.cardSurface || 'frosted_ivory';
  const lineColor = cfg.lineColor || '#E6DDD0';
  const lineWidth = cfg.lineWidth || 1;
  const reticleStyle = cfg.reticleStyle || 'square';
  const showShopLookCta = cfg.showShopLookCta !== false;

  const heading = themeSection?.heading || 'Curated Diamond Looks For You';
  const subtitle = themeSection?.body || 'Explore jewellery pieces that define the look';

  const [liveBySlug, setLiveBySlug] = useState<Map<string, ProductListItem>>(new Map());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [connectors, setConnectors] = useState<ConnectorLine[]>([]);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const reticleRefs = useRef<Map<string, HTMLElement>>(new Map());
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map());
  const mobileCardRefs = useRef<Map<string, HTMLElement>>(new Map());

  useEffect(() => {
    apiFetch<ProductListItem[]>('/products?limit=24')
      .then((res) => {
        const map = new Map<string, ProductListItem>();
        for (const p of res.data || []) map.set(p.slug, p);
        setLiveBySlug(map);
      })
      .catch(() => {});
  }, []);

  const enrichedSpots = useMemo(() => {
    return DEFAULT_LOOK_HOTSPOTS.map((spot) => {
      const live = liveBySlug.get(spot.slug);
      return {
        ...spot,
        displayName: cleanTitle(live?.name || spot.fallbackName),
        displayImage: live?.primaryImage?.url || spot.fallbackImage,
        displayHref: live ? `/products/${live.slug}` : spot.fallbackHref,
        pricePaise:
          live?.displayPricePaise && live.displayPricePaise > 0
            ? live.displayPricePaise
            : null,
      };
    });
  }, [liveBySlug]);

  /**
   * Computes pixel-exact SVG connector paths relative to `canvasRef`
   * connecting each portrait-anchored square reticle edge to its paired floating mini card edge.
   */
  const computeConnectors = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || window.innerWidth < 1024) {
      setConnectors([]);
      return;
    }
    const cRect = canvas.getBoundingClientRect();
    if (cRect.width === 0 || cRect.height === 0) return;

    const nextLines: ConnectorLine[] = [];
    for (const spot of enrichedSpots) {
      const rEl = reticleRefs.current.get(spot.id);
      const cardEl = cardRefs.current.get(spot.id);
      if (!rEl || !cardEl) continue;

      const rRect = rEl.getBoundingClientRect();
      const kRect = cardEl.getBoundingClientRect();
      const isLeft = spot.slot.endsWith('left');

      const x1 = isLeft ? rRect.left - cRect.left : rRect.right - cRect.left;
      const y1 = rRect.top + rRect.height / 2 - cRect.top;

      const x2 = isLeft ? kRect.right - cRect.left : kRect.left - cRect.left;
      const y2 = kRect.top + kRect.height / 2 - cRect.top;

      const elbowX = x2 + (isLeft ? 34 : -34);
      const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${elbowX.toFixed(1)} ${y1.toFixed(1)} L ${elbowX.toFixed(1)} ${y2.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      nextLines.push({ id: spot.id, d, x1, y1, x2, y2 });
    }
    setConnectors(nextLines);
  }, [enrichedSpots]);

  useLayoutEffect(() => {
    computeConnectors();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => computeConnectors());
    ro.observe(canvas);
    window.addEventListener('resize', computeConnectors);
    const settleTimer = window.setTimeout(computeConnectors, 250);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', computeConnectors);
      window.clearTimeout(settleTimer);
    };
  }, [computeConnectors]);

  const cardSurfaceClass =
    cardSurface === 'solid_ivory'
      ? 'bg-[#FAF7F0] text-[#3E2B2A] border-[#E5DDD6]'
      : cardSurface === 'dark_translucent'
        ? 'bg-[#3E2B2A]/80 text-[#FAF7F0] border-white/20 backdrop-blur-md'
        : 'bg-[#FAF7F0]/92 text-[#3E2B2A] border-[#E5DDD6]/80 backdrop-blur-md';

  const priceColorClass =
    cardSurface === 'dark_translucent' ? 'text-white/90' : 'text-[#5A413F]';

  function renderFloatingCard(spot: (typeof enrichedSpots)[number]) {
    const isActive = activeId === spot.id;
    const isDimmed = activeId !== null && !isActive;

    const slotPosClass =
      spot.slot === 'top-left'
        ? 'left-6 top-10 xl:left-10 xl:top-12'
        : spot.slot === 'bottom-left'
          ? 'left-6 bottom-10 xl:left-10 xl:bottom-12'
          : spot.slot === 'top-right'
            ? 'right-6 top-10 xl:right-10 xl:top-12'
            : 'right-6 bottom-10 xl:right-10 xl:bottom-12';

    return (
      <div
        key={spot.id}
        data-block-id={`look-${spot.id}`}
        data-block-label={spot.label}
        ref={(el) => {
          if (el) cardRefs.current.set(spot.id, el);
          else cardRefs.current.delete(spot.id);
        }}
        onMouseEnter={() => setActiveId(spot.id)}
        onMouseLeave={() => setActiveId(null)}
        onFocus={() => setActiveId(spot.id)}
        onBlur={() => setActiveId(null)}
        className={`absolute z-20 hidden w-[196px] overflow-hidden rounded-[6px] border p-2.5 shadow-[0_14px_34px_rgba(0,0,0,0.22)] transition-[transform,opacity,border-color,box-shadow] duration-300 ease-out lg:block xl:w-[214px] ${cardSurfaceClass} ${slotPosClass} ${
          isActive
            ? '-translate-y-1 border-[#FAF7F0] shadow-[0_20px_42px_rgba(0,0,0,0.3)]'
            : isDimmed
              ? 'opacity-70'
              : 'opacity-100'
        }`}
      >
        <Link href={spot.displayHref} className="block focus-visible:outline-none">
          <div className="aspect-square w-full overflow-hidden rounded-[3px] bg-[#FAF7F0]">
            <img
              src={spot.displayImage}
              alt={spot.displayName}
              loading="lazy"
              className="h-full w-full object-cover object-center transition-transform duration-500 ease-out hover:scale-[1.04]"
            />
          </div>
          <div className="pt-2.5">
            <p className="line-clamp-1 font-sans text-[12px] font-medium leading-snug">
              {spot.displayName}
            </p>
            <p className={`tabular-nums mt-0.5 font-sans text-[12.5px] font-semibold ${priceColorClass}`}>
              {spot.pricePaise ? formatInrFromPaise(spot.pricePaise) : 'Explore →'}
            </p>
          </div>
        </Link>
      </div>
    );
  }

  return (
    <section
      data-section-id={themeSection?.id || 'sec-looks'}
      data-section-type="curated_looks"
      data-section-label="Curated Diamond Looks"
      className="overflow-x-clip bg-white py-14 sm:py-18 lg:py-22"
    >
      <Container className="max-w-[1360px]">
        {/* Section Header */}
        <ScrollReveal variant="fade-up" className="mb-8 text-center sm:mb-10">
          <h2 className="font-display text-[30px] font-normal leading-tight tracking-[-0.01em] text-[#3E2B2A] sm:text-[38px] lg:text-[42px]">
            {heading}
          </h2>
          <p className="mt-2 font-sans text-xs text-[#75605D] sm:text-sm">{subtitle}</p>
        </ScrollReveal>

        {/* DESKTOP WIDE LOOKBOOK CANVAS */}
        <div
          ref={canvasRef}
          style={{ backgroundColor: backdropColor }}
          className="relative mx-auto overflow-hidden rounded-[6px] lg:aspect-[16/8.2] lg:min-h-[540px] lg:max-h-[660px]"
        >
          {/* Centered Portrait Box (reticles are strictly anchored inside this box) */}
          <div className="relative mx-auto aspect-[3/4] w-full max-w-[460px] lg:aspect-auto lg:h-full lg:w-[44%] lg:max-w-[520px]">
            <MediaRenderer
              src={LOOK_IMAGE}
              alt="Calliro model wearing matching diamond ring, earrings, pendant, and bracelet"
              className="h-full w-full object-cover object-top"
            />

            {/* Subtle Left/Right Edge Feathering into Backdrop (Desktop) */}
            <div
              aria-hidden="true"
              style={{
                background: `linear-gradient(to right, ${backdropColor} 0%, transparent 18%, transparent 82%, ${backdropColor} 100%)`,
              }}
              className="pointer-events-none absolute inset-0 hidden lg:block"
            />

            {/* Square Focus Reticles (Desktop) / Numbered Pins (Mobile) */}
            {enrichedSpots.map((spot) => {
              const isActive = activeId === spot.id;
              return (
                <button
                  key={spot.id}
                  type="button"
                  ref={(el) => {
                    if (el) reticleRefs.current.set(spot.id, el);
                    else reticleRefs.current.delete(spot.id);
                  }}
                  onMouseEnter={() => setActiveId(spot.id)}
                  onMouseLeave={() => setActiveId(null)}
                  onFocus={() => setActiveId(spot.id)}
                  onBlur={() => setActiveId(null)}
                  onClick={() => {
                    setActiveId(spot.id);
                    const mCard = mobileCardRefs.current.get(spot.id);
                    if (mCard && window.innerWidth < 1024) {
                      mCard.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                    }
                  }}
                  aria-label={`Highlight ${spot.displayName}`}
                  style={{
                    left: `${spot.x}%`,
                    top: `${spot.y}%`,
                    width: reticleStyle === 'square' ? `${spot.reticleSizePx}px` : '22px',
                    height: reticleStyle === 'square' ? `${spot.reticleSizePx}px` : '22px',
                  }}
                  className={`absolute z-10 flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    reticleStyle === 'square'
                      ? `rounded-[2px] border shadow-[0_0_0_1px_rgba(0,0,0,0.28)] ${
                          isActive
                            ? 'scale-110 border-white bg-white/15'
                            : 'border-[#FAF7F0]/85 bg-transparent hover:border-white'
                        }`
                      : `rounded-full border-2 border-white shadow-md ${
                          isActive ? 'scale-115 bg-[#5A413F]' : 'bg-white/90'
                        }`
                  }`}
                >
                  {/* Numbered badge on mobile/tablet only for clean tap mapping */}
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#3E2B2A]/85 font-sans text-[10px] font-semibold text-white lg:hidden">
                    {spot.index}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Dynamic Hairline SVG Connectors Overlay (Desktop) */}
          {connectors.length > 0 && (
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 hidden h-full w-full lg:block"
            >
              {connectors.map((line) => {
                const isActive = activeId === line.id;
                const isDimmed = activeId !== null && !isActive;
                return (
                  <g key={line.id}>
                    <path
                      d={line.d}
                      fill="none"
                      stroke={lineColor}
                      strokeWidth={isActive ? lineWidth + 0.75 : lineWidth}
                      strokeOpacity={isActive ? 1 : isDimmed ? 0.25 : 0.65}
                      className="transition-[stroke-opacity,stroke-width] duration-300"
                    />
                    <circle
                      cx={line.x1}
                      cy={line.y1}
                      r={isActive ? 3 : 2}
                      fill={lineColor}
                      fillOpacity={isActive ? 1 : isDimmed ? 0.25 : 0.85}
                    />
                  </g>
                );
              })}
            </svg>
          )}

          {/* 4 Symmetrical Floating Mini Product Cards (Desktop) */}
          {enrichedSpots.map(renderFloatingCard)}
        </div>

        {/* MOBILE & TABLET: Swipeable Product Strip Below Portrait */}
        <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 lg:hidden">
          {enrichedSpots.map((spot) => {
            const isActive = activeId === spot.id;
            return (
              <div
                key={spot.id}
                ref={(el) => {
                  if (el) mobileCardRefs.current.set(spot.id, el);
                  else mobileCardRefs.current.delete(spot.id);
                }}
                onClick={() => setActiveId(spot.id)}
                className={`flex w-[54vw] max-w-[210px] shrink-0 snap-start flex-col overflow-hidden rounded-[6px] border bg-[#FAF7F0] p-2.5 transition-colors ${
                  isActive ? 'border-[#5A413F]' : 'border-[#E5DDD6]'
                }`}
              >
                <Link href={spot.displayHref} className="block focus-visible:outline-none">
                  <div className="relative aspect-square w-full overflow-hidden rounded-[3px] bg-[#FAF7F0]">
                    <img
                      src={spot.displayImage}
                      alt={spot.displayName}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#3E2B2A]/85 font-sans text-[10px] font-semibold text-white">
                      {spot.index}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-1 font-sans text-[12px] font-medium text-[#3E2B2A]">
                    {spot.displayName}
                  </p>
                  <p className="tabular-nums mt-0.5 font-sans text-[12px] font-semibold text-[#5A413F]">
                    {spot.pricePaise ? formatInrFromPaise(spot.pricePaise) : 'Explore →'}
                  </p>
                </Link>
              </div>
            );
          })}
        </div>

        {/* Subtle Shop Entire Look Footer Link */}
        {showShopLookCta && (
          <div className="mt-6 text-center">
            <Link
              href="/jewelry"
              className="inline-flex items-center gap-1 border-b border-[#5A413F]/60 pb-0.5 font-sans text-xs font-medium uppercase tracking-[0.12em] text-[#5A413F] transition-colors hover:border-[#3E2B2A] hover:text-[#3E2B2A]"
            >
              Shop Entire Look <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </Container>
    </section>
  );
}
