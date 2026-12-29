import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Link from '@/compat/link';
import { Check, ChevronRight, Loader2, ShoppingBag } from 'lucide-react';
import { MediaRenderer } from '@/components/ui/MediaRenderer';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { useCart } from '@/context/CartContext';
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
    reticleSizePx: 34,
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
    x: 70.0,
    y: 83.8,
    reticleSizePx: 34,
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
    y: 36.8,
    reticleSizePx: 34,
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
    x: 50.8,
    y: 66.8,
    reticleSizePx: 36,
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

  const backdropColor = cfg.backdropColor || '#36231C';
  const cardSurface = cfg.cardSurface || 'solid_ivory';
  const lineColor = cfg.lineColor || 'rgba(255, 255, 255, 0.42)';
  const lineWidth = cfg.lineWidth || 1;
  const reticleStyle = cfg.reticleStyle || 'square';
  const showShopLookCta = cfg.showShopLookCta !== false;

  const heading = themeSection?.heading || 'Curated Diamond Looks For You';
  const subtitle = themeSection?.body || 'Explore jewellery pieces that define the look';

  const navigate = useNavigate();
  const { addItem, addMultipleToCart, showCartToast } = useCart();

  const [liveBySlug, setLiveBySlug] = useState<Map<string, ProductListItem>>(new Map());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [shopLookBusy, setShopLookBusy] = useState(false);
  const [shopLookState, setShopLookState] = useState<'idle' | 'added' | 'error'>('idle');
  const [shopLookMessage, setShopLookMessage] = useState<string | null>(null);
  const [connectors, setConnectors] = useState<ConnectorLine[]>([]);

  const shopLookLabel = themeSection?.ctaLabel || 'Shop Entire Look';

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
        liveProduct: live || null,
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

  async function handleQuickAdd(
    e: MouseEvent<HTMLButtonElement>,
    spot: (typeof enrichedSpots)[number]
  ) {
    e.preventDefault();
    e.stopPropagation();
    const live = spot.liveProduct;
    const variantId = live?.defaultVariant?.id;
    if (!live || !variantId || addingId === spot.id) {
      navigate(spot.displayHref);
      return;
    }
    setAddingId(spot.id);
    try {
      await addItem(live.id, variantId, 1);
      setAddedId(spot.id);
      window.setTimeout(() => {
        setAddedId((curr) => (curr === spot.id ? null : curr));
      }, 1200);
    } catch {
      navigate(spot.displayHref);
    } finally {
      setAddingId((curr) => (curr === spot.id ? null : curr));
    }
  }

  async function handleShopEntireLook() {
    if (shopLookBusy) return;
    // In Theme Customizer preview mode, let Inspect select the section instead of mutating live cart
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('preview') === 'draft'
    ) {
      return;
    }

    setShopLookBusy(true);
    setShopLookMessage(null);

    const totalPieces = enrichedSpots.length;
    const availableItems: Array<{ productId: number; variantId: number; quantity: number }> = [];
    const skippedNames: string[] = [];

    try {
      for (const s of enrichedSpots) {
        let live: (ProductListItem & { variants?: Array<{ id: number; stockQty?: number | null; isDefault?: boolean; isActive?: boolean }> }) | null =
          s.liveProduct;

        // Fallback: fetch full product details by slug if not yet loaded in liveBySlug
        if (!live || (!live.defaultVariant?.id && !(live as { variants?: unknown[] }).variants?.length)) {
          try {
            const detail = await apiFetch<
              ProductListItem & {
                variants?: Array<{ id: number; stockQty?: number | null; isDefault?: boolean; isActive?: boolean }>;
              }
            >(`/products/${encodeURIComponent(s.slug)}`);
            live = detail.data || null;
          } catch (err) {
            console.warn('[ShopEntireLook] Failed to fetch product:', s.slug, err);
            skippedNames.push(s.displayName);
            continue;
          }
        }

        if (!live) {
          console.warn('[ShopEntireLook] Missing product data:', s.slug);
          skippedNames.push(s.displayName);
          continue;
        }

        // Explicitly inactive / non-active products are unavailable
        if (live.status && live.status !== 'active') {
          console.warn('[ShopEntireLook] Product not active:', s.slug, { status: live.status });
          skippedNames.push(s.displayName);
          continue;
        }

        // Resolve default variant (matching single-card Quick-Add)
        const fallbackVariant =
          live.variants?.find((v) => v.isDefault && v.isActive !== false) ||
          live.variants?.find((v) => v.isActive !== false) ||
          null;
        const variantId = live.defaultVariant?.id ?? fallbackVariant?.id ?? null;

        if (!variantId) {
          console.warn('[ShopEntireLook] Missing default variant ID:', s.slug, live);
          skippedNames.push(s.displayName);
          continue;
        }

        // Only treat explicitly tracked zero stock (without readyToShip) as out of stock
        const rawStock = live.defaultVariant?.stockQty ?? fallbackVariant?.stockQty ?? null;
        const explicitlyOutOfStock =
          typeof rawStock === 'number' && rawStock <= 0 && !live.isReadyToShip;

        if (explicitlyOutOfStock) {
          console.warn('[ShopEntireLook] Out of stock:', s.slug, { rawStock, isReadyToShip: live.isReadyToShip });
          skippedNames.push(s.displayName);
          continue;
        }

        availableItems.push({ productId: live.id, variantId, quantity: 1 });
      }

      if (availableItems.length === 0) {
        setShopLookState('error');
        setShopLookMessage(
          skippedNames.length > 0
            ? `Could not add: ${skippedNames.join(', ')}. Please try again.`
            : 'Pieces from this look are currently unavailable.'
        );
        window.setTimeout(() => {
          setShopLookState('idle');
          setShopLookMessage(null);
        }, 4000);
        return;
      }

      const { addedCount, failedCount } = await addMultipleToCart(availableItems);
      const unavailableCount = totalPieces - availableItems.length + failedCount;

      if (addedCount === 0) {
        setShopLookState('error');
        setShopLookMessage('Unable to add pieces right now. Please try again.');
        window.setTimeout(() => {
          setShopLookState('idle');
          setShopLookMessage(null);
        }, 4000);
        return;
      }

      const message =
        unavailableCount > 0
          ? `${addedCount} of ${totalPieces} pieces added — ${unavailableCount} currently unavailable`
          : `${addedCount} pieces from this look added to your bag`;

      setShopLookState('added');
      setShopLookMessage(message);
      showCartToast(message);

      // Navigate immediately to the original browsing page (client-side router preserves cart & toast)
      const targetUrl = themeSection?.ctaHref || '/jewelry';
      navigate(targetUrl);
    } finally {
      setShopLookBusy(false);
    }
  }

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
      ? 'bg-[#FFFFFF] text-[#002235] border-[#DBE2E6]'
      : cardSurface === 'dark_translucent'
        ? 'bg-[#002235]/80 text-[#FFFFFF] border-white/20 backdrop-blur-md'
        : 'bg-[#FFFFFF]/92 text-[#002235] border-[#DBE2E6]/80 backdrop-blur-md';

  const priceColorClass =
    cardSurface === 'dark_translucent' ? 'text-white/90' : 'text-[#003049]';

  function renderFloatingCard(spot: (typeof enrichedSpots)[number]) {
    const isActive = activeId === spot.id;
    const isDimmed = activeId !== null && !isActive;
    const isAdding = addingId === spot.id;
    const isAdded = addedId === spot.id;
    const isCutout = spot.slug === 'vespera-classic-tennis-bracelet';

    const slotLayout: Record<CardSlot, { posStyle: React.CSSProperties; widthCls: string; floatCls: string; duration: string; delay: string }> = {
      'top-left': {
        posStyle: { top: '5%', left: '2.5%' },
        widthCls: 'w-[208px] xl:w-[216px]',
        floatCls: 'calliro-card-float-a',
        duration: '6.2s',
        delay: '0s',
      },
      'bottom-left': {
        posStyle: { top: '53%', left: '9%' },
        widthCls: 'w-[220px] xl:w-[232px]',
        floatCls: 'calliro-card-float-b',
        duration: '7.0s',
        delay: '-1.8s',
      },
      'top-right': {
        posStyle: { top: '15%', right: '7.5%' },
        widthCls: 'w-[198px] xl:w-[206px]',
        floatCls: 'calliro-card-float-b',
        duration: '5.8s',
        delay: '-0.9s',
      },
      'bottom-right': {
        posStyle: { top: '58%', right: '2%' },
        widthCls: 'w-[214px] xl:w-[224px]',
        floatCls: 'calliro-card-float-a',
        duration: '7.4s',
        delay: '-2.6s',
      },
    };
    const sl = slotLayout[spot.slot];

    return (
      <article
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
        style={{
          ...sl.posStyle,
          opacity: isDimmed ? 0.35 : 1,
          filter: isDimmed ? 'blur(2.5px) saturate(0.7)' : 'none',
          transform: isActive
            ? 'translateY(-4px) scale(1.035)'
            : isDimmed
              ? 'scale(0.985)'
              : 'translateY(0) scale(1)',
          transition:
            'opacity 320ms cubic-bezier(0.22, 1, 0.36, 1), filter 320ms cubic-bezier(0.22, 1, 0.36, 1), transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`absolute hidden lg:block ${sl.widthCls} ${isActive ? 'z-30' : 'z-20'}`}
      >
        <Link
          href={spot.displayHref}
          style={{
            animationDuration: sl.duration,
            animationDelay: sl.delay,
            animationPlayState: isActive ? 'paused' : 'running',
            boxShadow: isActive
              ? '0 22px 48px rgba(0, 0, 0, 0.38)'
              : '0 12px 32px rgba(0, 0, 0, 0.22)',
          }}
          className={`block overflow-hidden rounded-[16px] border p-2.5 lg:p-3 transition-[border-color,box-shadow] duration-300 focus-visible:outline-none ${sl.floatCls} ${
            cardSurface === 'dark_translucent'
              ? 'border-white/20 bg-[#002235]/85 text-white backdrop-blur-md'
              : 'border-white/25 bg-[#FFFFFF] text-[#000000]'
          } ${isActive ? 'border-white' : ''}`}
        >
          <div className="aspect-[5/4] w-full overflow-hidden rounded-[12px] bg-[var(--color-surface-soft)]">
            <img
              src={spot.displayImage}
              alt={spot.displayName}
              loading="lazy"
              className={`h-full w-full transition-transform duration-500 ease-out hover:scale-[1.04] ${
                isCutout
                  ? 'object-contain object-center p-3 mix-blend-multiply'
                  : 'object-cover object-center'
              }`}
            />
          </div>
          <div className="flex flex-col gap-1 px-1 pb-0.5 pt-3">
            <p className="line-clamp-2 font-sans text-[13px] font-semibold leading-snug lg:text-[13.5px]">
              {spot.displayName}
            </p>
            <div className="flex items-center justify-between gap-2 pt-1">
              <span
                className={`tabular-nums font-sans text-[13.5px] font-bold leading-none lg:text-[14px] ${
                  cardSurface === 'dark_translucent' ? 'text-white/95' : 'text-[#000000]'
                }`}
              >
                {spot.pricePaise ? formatInrFromPaise(spot.pricePaise) : 'Explore'}
              </span>
              <button
                type="button"
                onClick={(e) => handleQuickAdd(e, spot)}
                disabled={isAdding}
                aria-label={`Add ${spot.displayName} to bag`}
                className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border transition-colors duration-200 ${
                  isAdded
                    ? 'border-[#003049] bg-[#FFFFFF] text-[#003049]'
                    : 'border-[#003049] bg-[#003049] text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#003049]'
                }`}
              >
                {isAdding ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin stroke-[2]" />
                ) : isAdded ? (
                  <Check className="h-3.5 w-3.5 stroke-[2.2]" />
                ) : (
                  <ShoppingBag className="h-3.5 w-3.5 stroke-[1.75]" />
                )}
              </button>
            </div>
          </div>
        </Link>
      </article>
    );
  }

  return (
    <section
      data-section-id={themeSection?.id || 'sec-looks'}
      data-section-type="curated_looks"
      data-section-label="Curated Diamond Looks"
      style={{
        background: `linear-gradient(180deg, #433027 0%, ${backdropColor} 48%, #2E1D15 100%)`,
      }}
      className="relative w-full overflow-x-clip pt-14 pb-12 text-white lg:pt-18 lg:pb-16"
    >
      {/* Ambient radial studio glow behind portrait for zero hard seams even on 1920px+ monitors */}
      <div
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 52% 68% at 50% 52%, rgba(71, 53, 43, 0.72) 0%, rgba(54, 35, 28, 0.35) 50%, transparent 100%)',
        }}
        className="pointer-events-none absolute inset-0"
      />

      {/* Section Header integrated cleanly at top of full-bleed band */}
      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 xl:px-16">
        <ScrollReveal variant="fade-up" className="mb-8 text-center lg:mb-10">
          <h2 className="font-display text-[30px] font-normal leading-tight tracking-[-0.01em] text-white sm:text-[38px] lg:text-[42px]">
            {heading}
          </h2>
          <p className="mt-2 font-sans text-xs text-white/75 sm:text-sm">{subtitle}</p>
        </ScrollReveal>
      </div>

      {/* DESKTOP FULL-BLEED INNER STAGE (1440px max-width, zero side gutters!) */}
      <div
        ref={canvasRef}
        className="relative mx-auto flex max-w-[1440px] items-center justify-center px-5 sm:px-8 lg:h-[600px] xl:h-[640px] lg:px-12 xl:px-16"
      >
        {/* Centered Portrait Box LOCKED to native 3:4 aspect ratio (zero bottom crop, zero reticle drift!) */}
        <div
          style={{
            WebkitMaskImage:
              'linear-gradient(to right, transparent 0%, black 16%, black 84%, transparent 100%)',
            maskImage:
              'linear-gradient(to right, transparent 0%, black 16%, black 84%, transparent 100%)',
          }}
          className="relative mx-auto aspect-[3/4] w-full max-w-[460px] overflow-hidden rounded-[12px] lg:h-full lg:w-auto lg:max-w-none lg:rounded-none"
        >
          <MediaRenderer
            src={LOOK_IMAGE}
            alt="Calliro model wearing matching diamond ring, earrings, pendant, and bracelet"
            className="h-full w-full object-cover object-center"
          />

          {/* Clean Circular Dot Markers (Mobile <768px) / Square Focus Reticles (Desktop >=768px) */}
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
                      mCard.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
                    }
                  }}
                  aria-label={`Highlight ${spot.displayName}`}
                  aria-pressed={isActive}
                  style={{
                    left: `${spot.x}%`,
                    top: `${spot.y}%`,
                    width: reticleStyle === 'square' ? `${spot.reticleSizePx}px` : '24px',
                    height: reticleStyle === 'square' ? `${spot.reticleSizePx}px` : '24px',
                    opacity: activeId !== null && !isActive ? 0.14 : 1,
                    transition:
                      'opacity 320ms cubic-bezier(0.22, 1, 0.36, 1), transform 320ms cubic-bezier(0.22, 1, 0.36, 1), border-color 320ms ease, box-shadow 320ms ease',
                  }}
                  className={`absolute z-10 flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    reticleStyle === 'square'
                      ? `md:rounded-[4px] md:border ${
                          isActive
                            ? 'md:scale-110 md:border-white md:bg-white/15 md:shadow-[0_0_0_3px_rgba(255,255,255,0.22)]'
                            : 'md:border-white/55 md:bg-transparent md:hover:border-white'
                        }`
                      : `rounded-full md:border-2 md:border-white md:shadow-md ${
                          isActive ? 'md:scale-115 md:bg-[#003049]' : 'md:bg-white/90'
                        }`
                  }`}
                >
                  {/* Mobile (<768px): clean subtle circular dot marker (NO numbers, NO bulky square box) */}
                  <span className="relative flex h-6 w-6 items-center justify-center md:hidden">
                    {!isActive && (
                      <span
                        aria-hidden="true"
                        className="calliro-hotspot-ring absolute h-4 w-4 rounded-full bg-white/60"
                      />
                    )}
                    <span
                      className={`relative rounded-full bg-white shadow-sm transition-all duration-200 ${
                        isActive
                          ? 'h-3 w-3 ring-[2.5px] ring-[#003049]'
                          : 'h-2.5 w-2.5 ring-[1.5px] ring-[#003049]/85'
                      }`}
                    />
                  </span>
                  {/* Tablet (768px–1023px): subtle numbered badge matching desktop connector mapping */}
                  <span className="hidden h-5 w-5 items-center justify-center rounded-full bg-[#002235]/85 font-sans text-[10px] font-semibold text-white md:flex lg:hidden">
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
                      stroke={isActive ? 'rgba(255, 255, 255, 0.95)' : lineColor}
                      strokeWidth={isActive ? 1.5 : lineWidth}
                      strokeOpacity={isActive ? 1 : isDimmed ? 0.14 : 0.42}
                      className="transition-[stroke-opacity,stroke-width,stroke] duration-300"
                    />
                    <circle
                      cx={line.x1}
                      cy={line.y1}
                      r={isActive ? 3 : 2}
                      fill={isActive ? '#FFFFFF' : lineColor}
                      fillOpacity={isActive ? 1 : isDimmed ? 0.14 : 0.72}
                    />
                  </g>
                );
              })}
            </svg>
          )}

          {/* 4 Symmetrical Floating Mini Product Cards (Desktop) */}
          {enrichedSpots.map(renderFloatingCard)}
        </div>

        {/* MOBILE (<768px): Clean 2-Column Soft-Rounded Grid (ZERO number badges, zero clipping) */}
        {/* TABLET (768px–1023px): Balanced horizontal strip */}
        <div className="grid grid-cols-2 gap-3 pt-3 pb-1 md:flex md:gap-3 md:overflow-x-auto md:snap-x md:snap-mandatory md:pb-2 md:no-scrollbar lg:hidden">
          {enrichedSpots.map((spot) => {
            const isActive = activeId === spot.id;
            const isAdding = addingId === spot.id;
            const isAdded = addedId === spot.id;
            return (
              <article
                key={spot.id}
                data-block-id={`look-mobile-${spot.id}`}
                data-block-label={spot.label}
                ref={(el) => {
                  if (el) mobileCardRefs.current.set(spot.id, el);
                  else mobileCardRefs.current.delete(spot.id);
                }}
                onClick={() => setActiveId(spot.id)}
                style={{
                  boxShadow: isActive
                    ? '0 8px 20px rgba(0, 48, 73, 0.12)'
                    : '0 4px 14px rgba(0, 48, 73, 0.05)',
                }}
                className={`flex h-full flex-col rounded-[16px] border p-2 transition-[border-color,background-color,box-shadow] duration-200 md:w-[210px] md:shrink-0 md:snap-start ${
                  isActive
                    ? 'border-[#003049] bg-[var(--color-surface-soft)]'
                    : 'border-[var(--color-hairline)] bg-[#FFFFFF]'
                }`}
              >
                <Link href={spot.displayHref} className="flex h-full flex-col focus-visible:outline-none">
                  <div className="relative aspect-square w-full overflow-hidden rounded-[12px] bg-[var(--color-surface-soft)]">
                    <img
                      src={spot.displayImage}
                      alt={spot.displayName}
                      loading="lazy"
                      className="h-full w-full object-cover object-center"
                    />
                    {/* Index badge hidden on mobile (<768px), visible on tablet only */}
                    <span className="absolute left-1.5 top-1.5 hidden h-5 w-5 items-center justify-center rounded-full bg-[#002235]/85 font-sans text-[10px] font-semibold text-white md:flex">
                      {spot.index}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col px-1 pt-2.5">
                    <p className="line-clamp-2 font-sans text-[12.5px] font-semibold leading-snug text-[#000000]">
                      {spot.displayName}
                    </p>
                    <div className="mt-auto flex items-center justify-between gap-1.5 pt-2">
                      <span className="tabular-nums font-sans text-[13px] font-bold leading-none text-[#000000]">
                        {spot.pricePaise ? formatInrFromPaise(spot.pricePaise) : 'Explore'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleQuickAdd(e, spot)}
                        disabled={isAdding}
                        aria-label={`Add ${spot.displayName} to bag`}
                        className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[9px] border transition-colors duration-200 ${
                          isAdded
                            ? 'border-[#003049] bg-[#FFFFFF] text-[#003049]'
                            : 'border-[#003049] bg-[#003049] text-[#FFFFFF] active:bg-[#FFFFFF] active:text-[#003049]'
                        }`}
                      >
                        {isAdding ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin stroke-[2]" />
                        ) : isAdded ? (
                          <Check className="h-3.5 w-3.5 stroke-[2.2]" />
                        ) : (
                          <ShoppingBag className="h-3.5 w-3.5 stroke-[1.75]" />
                        )}
                      </button>
                    </div>
                  </div>
                </Link>
              </article>
            );
          })}
        </div>

        {/* One-Click "Shop Entire Look" Batch Add CTA (centered inside bottom of full-bleed band) */}
        {showShopLookCta && (
          <div className="relative z-20 mt-8 flex flex-col items-center gap-2 text-center lg:mt-10">
            <button
              type="button"
              disabled={shopLookBusy}
              onClick={handleShopEntireLook}
              data-block-id="look-cta-shop-entire"
              data-block-label="Shop Entire Look CTA"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/50 bg-white/10 px-6 py-2.5 font-sans text-xs font-medium uppercase tracking-[0.14em] text-white backdrop-blur-sm transition-colors duration-300 hover:border-white hover:bg-white hover:text-[#003049] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {shopLookBusy ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin stroke-[2]" />
                  Adding Look…
                </>
              ) : shopLookState === 'added' ? (
                <>
                  Added to Bag <Check className="h-3.5 w-3.5 stroke-[2.2]" />
                </>
              ) : (
                <>
                  {shopLookLabel} <ChevronRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>

            {shopLookMessage && (
              <p
                role="status"
                aria-live="polite"
                className={`font-sans text-xs ${
                  shopLookState === 'error' ? 'text-[#FFD6DA]' : 'text-white/90'
                }`}
              >
                {shopLookMessage}
              </p>
            )}
          </div>
        )}
    </section>
  );
}
