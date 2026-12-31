import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Link from '@/compat/link';
import { Check, ChevronRight, Loader2, ShoppingBag } from 'lucide-react';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { useCart } from '@/context/CartContext';
import { apiFetch, resolveMediaUrl } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import type { ProductListItem } from '@/types';
import type { ThemeSection } from '@/types/theme';

type CardSide = 'left' | 'right';

interface HotspotConfig {
  id: string;
  side: CardSide;
  order: number;
  index: number;
  label: string;
  /** Exact percentage coordinates anchored to the tightly shrink-wrapped portrait image box */
  x: number;
  y: number;
  slug: string;
  fallbackHref: string;
  fallbackName: string;
  fallbackImage: string;
}

interface CmsHotspotApi {
  id: number;
  productId?: number | null;
  productName?: string | null;
  productSlug?: string | null;
  fallbackHref?: string | null;
  label: string;
  xPercent: number;
  yPercent: number;
  displayOrder?: number;
}

interface CmsLookApi {
  id: number;
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  hotspots?: CmsHotspotApi[];
}

const DEFAULT_LOOK_IMAGE = '/images/calliro/curated-look.jpg?v=white';

const DEFAULT_LOOK_HOTSPOTS: HotspotConfig[] = [
  {
    id: 'ring',
    side: 'left',
    order: 0,
    index: 1,
    label: 'Solitaire Ring',
    x: 71.5,
    y: 49.5,
    slug: 'aurelia-solitaire-ring-sample',
    fallbackHref: '/jewelry/engagement-rings',
    fallbackName: 'Aurelia Solitaire Ring',
    fallbackImage: '/images/calliro/cat-engagement-rings.avif',
  },
  {
    id: 'bracelet',
    side: 'left',
    order: 1,
    index: 2,
    label: 'Tennis Bracelet',
    x: 70.0,
    y: 83.8,
    slug: 'vespera-classic-tennis-bracelet',
    fallbackHref: '/jewelry/bracelets',
    fallbackName: 'Vespera Classic Tennis Bracelet',
    fallbackImage: '/images/calliro/solitaire-cat-bracelets.jpg',
  },
  {
    id: 'earring',
    side: 'right',
    order: 0,
    index: 3,
    label: 'Diamond Earrings',
    x: 65.5,
    y: 36.8,
    slug: 'lumiere-diamond-studs-sample',
    fallbackHref: '/jewelry/earrings',
    fallbackName: 'Lumiere Diamond Studs',
    fallbackImage: '/images/calliro/cat-earrings.avif',
  },
  {
    id: 'pendant',
    side: 'right',
    order: 1,
    index: 4,
    label: 'Teardrop Pendant',
    x: 50.8,
    y: 66.8,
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
    lineColor?: string;
    lineWidth?: number;
    reticleStyle?: 'square' | 'dot';
    showShopLookCta?: boolean;
  };

  const lineColor = cfg.lineColor || '#d8dee6';
  const lineWidth = cfg.lineWidth || 1;
  const reticleStyle = cfg.reticleStyle || 'square';
  const showShopLookCta = cfg.showShopLookCta !== false;

  const heading = themeSection?.heading || 'Curated Diamond Looks For You';
  const subtitle = themeSection?.body || 'Explore jewellery pieces that define the look';
  const shopLookLabel = themeSection?.ctaLabel || 'Shop Entire Look';

  const navigate = useNavigate();
  const { cart, addItem, addMultipleToCart, openCartDrawer, showCartToast } = useCart();

  const [liveBySlug, setLiveBySlug] = useState<Map<string, ProductListItem>>(new Map());
  const [cmsLook, setCmsLook] = useState<CmsLookApi | null>(null);
  const [imgAspectRatio, setImgAspectRatio] = useState<number | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [shopLookBusy, setShopLookBusy] = useState(false);
  const [shopLookState, setShopLookState] = useState<'idle' | 'added' | 'error'>('idle');
  const [shopLookMessage, setShopLookMessage] = useState<string | null>(null);
  const [connectors, setConnectors] = useState<ConnectorLine[]>([]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const imageBoxRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const reticleRefs = useRef<Map<string, HTMLElement>>(new Map());
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map());

  // Fetch live products & CMS look in parallel (both gracefully optional with fallbacks)
  useEffect(() => {
    Promise.allSettled([
      apiFetch<ProductListItem[]>('/products?limit=24'),
      apiFetch<CmsLookApi[]>('/cms/looks'),
    ]).then(([prodRes, lookRes]) => {
      if (prodRes.status === 'fulfilled' && Array.isArray(prodRes.value.data)) {
        const map = new Map<string, ProductListItem>();
        for (const p of prodRes.value.data) map.set(p.slug, p);
        setLiveBySlug(map);
      }
      if (lookRes.status === 'fulfilled' && Array.isArray(lookRes.value.data) && lookRes.value.data.length > 0) {
        setCmsLook(lookRes.value.data[0]);
      }
    });
  }, []);

  // Build hotspots from CMS look when it has matching hotspots, otherwise preserve curated defaults
  const baseHotspots = useMemo<HotspotConfig[]>(() => {
    const cmsSpots = cmsLook?.hotspots;
    if (Array.isArray(cmsSpots) && cmsSpots.length > 0) {
      // Preserve our calibrated default sides & coords if CMS rows match default look count and have no custom overrides
      const sorted = [...cmsSpots].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      // Use default exact flanking sides for clean visual symmetry when 4 items exist
      const hasLegacyDefaultLook =
        sorted.length === 4 &&
        sorted.every((h) => h.xPercent === 63 || h.xPercent === 61 || h.xPercent === 62 || h.xPercent === 52);

      if (hasLegacyDefaultLook) {
        return DEFAULT_LOOK_HOTSPOTS;
      }

      // Dynamic side assignment: x < 50 => left, x >= 50 => right (balanced if all fall on one side)
      let leftCount = sorted.filter((h) => h.xPercent < 50).length;
      let rightCount = sorted.length - leftCount;
      const shouldBalanceByIndex = leftCount === 0 || rightCount === 0;

      const byLeft: HotspotConfig[] = [];
      const byRight: HotspotConfig[] = [];
      sorted.forEach((h, idx) => {
        const side: CardSide = shouldBalanceByIndex
          ? idx < Math.ceil(sorted.length / 2)
            ? 'left'
            : 'right'
          : h.xPercent < 50
            ? 'left'
            : 'right';
        const fallback = DEFAULT_LOOK_HOTSPOTS[idx % DEFAULT_LOOK_HOTSPOTS.length];
        const item: HotspotConfig = {
          id: `cms-${h.id}`,
          side,
          order: side === 'left' ? byLeft.length : byRight.length,
          index: idx + 1,
          label: h.label || fallback.label,
          x: h.xPercent,
          y: h.yPercent,
          slug: h.productSlug || fallback.slug,
          fallbackHref: h.fallbackHref || fallback.fallbackHref,
          fallbackName: h.productName || h.label || fallback.fallbackName,
          fallbackImage: fallback.fallbackImage,
        };
        if (side === 'left') byLeft.push(item);
        else byRight.push(item);
      });
      return [...byLeft, ...byRight];
    }
    return DEFAULT_LOOK_HOTSPOTS;
  }, [cmsLook]);

  const enrichedSpots = useMemo(() => {
    return baseHotspots.map((spot) => {
      const live = liveBySlug.get(spot.slug);
      return {
        ...spot,
        liveProduct: live || null,
        displayName: cleanTitle(live?.name || spot.fallbackName),
        displayImage: resolveMediaUrl(live?.primaryImage?.url || spot.fallbackImage),
        displayHref: live ? `/products/${live.slug}` : spot.fallbackHref,
        pricePaise:
          live?.displayPricePaise && live.displayPricePaise > 0
            ? live.displayPricePaise
            : null,
      };
    });
  }, [baseHotspots, liveBySlug]);

  const leftSpots = useMemo(
    () => enrichedSpots.filter((s) => s.side === 'left'),
    [enrichedSpots]
  );
  const rightSpots = useMemo(
    () => enrichedSpots.filter((s) => s.side === 'right'),
    [enrichedSpots]
  );

  // Use CMS image if it is NOT the old brown backdrop; otherwise keep our seamless pure-white studio portrait
  const lookImageUrl = useMemo(() => {
    const raw = cmsLook?.imageUrl?.trim();
    if (!raw) return DEFAULT_LOOK_IMAGE;
    return resolveMediaUrl(raw);
  }, [cmsLook]);

  // Capture exact natural aspect ratio of portrait image on load so overlay ALWAYS matches pixel bounds
  const syncImageAspect = useCallback(() => {
    const img = imgRef.current;
    if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
      setImgAspectRatio(img.naturalWidth / img.naturalHeight);
    }
  }, []);

  /**
   * Computes pixel-exact orthogonal SVG connector paths relative to `stageRef`
   * connecting each card's inner edge to its matching portrait-anchored reticle edge.
   */
  const recomputePaths = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const sRect = stage.getBoundingClientRect();
    if (sRect.width === 0 || sRect.height === 0) return;

    const nextLines: ConnectorLine[] = [];
    for (const spot of enrichedSpots) {
      const cardEl = cardRefs.current.get(spot.id);
      const reticleEl = reticleRefs.current.get(spot.id);
      if (!cardEl || !reticleEl) continue;

      const kRect = cardEl.getBoundingClientRect();
      const rRect = reticleEl.getBoundingClientRect();
      if (kRect.width === 0 || rRect.width === 0) continue;

      const isLeft = spot.side === 'left';

      // Start at card's inner edge center
      const x1 = (isLeft ? kRect.right : kRect.left) - sRect.left;
      const y1 = kRect.top + kRect.height / 2 - sRect.top;

      // End cleanly at matching hotspot reticle's facing edge center
      const x2 = (isLeft ? rRect.left : rRect.right) - sRect.left;
      const y2 = rRect.top + rRect.height / 2 - sRect.top;

      // Orthogonal elbow cleanly between card edge and hotspot edge
      const gap = Math.abs(x2 - x1);
      const midX = isLeft
        ? x1 + Math.min(Math.max(gap * 0.35, 8), 38)
        : x1 - Math.min(Math.max(gap * 0.35, 8), 38);

      const d = `M ${x1.toFixed(1)},${y1.toFixed(1)} H ${midX.toFixed(1)} V ${y2.toFixed(1)} H ${x2.toFixed(1)}`;
      nextLines.push({ id: spot.id, d, x1, y1, x2, y2 });
    }
    setConnectors(nextLines);
  }, [enrichedSpots]);

  useLayoutEffect(() => {
    recomputePaths();
    const stage = stageRef.current;
    const imgBox = imageBoxRef.current;
    if (!stage) return;

    const ro = new ResizeObserver(() => {
      window.requestAnimationFrame(recomputePaths);
    });
    ro.observe(stage);
    if (imgBox) ro.observe(imgBox);

    window.addEventListener('resize', recomputePaths);
    const rafId = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(recomputePaths);
    });
    const settleTimer = window.setTimeout(recomputePaths, 260);
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => recomputePaths()).catch(() => {});
    }

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', recomputePaths);
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
    };
  }, [recomputePaths, imgAspectRatio, lookImageUrl]);

  async function handleQuickAdd(
    e: MouseEvent<HTMLButtonElement>,
    spot: (typeof enrichedSpots)[number]
  ) {
    e.preventDefault();
    e.stopPropagation();
    const live = spot.liveProduct;
    if (live && cart.items.some((item) => item.productId === live.id)) {
      openCartDrawer();
      return;
    }
    const variantId = live?.defaultVariant?.id;
    if (!live || !variantId || addingId === spot.id) {
      navigate(spot.displayHref);
      return;
    }
    setAddingId(spot.id);
    try {
      await addItem(live.id, variantId, 1);
    } catch {
      navigate(spot.displayHref);
    } finally {
      setAddingId((curr) => (curr === spot.id ? null : curr));
    }
  }

  async function handleShopEntireLook() {
    if (shopLookBusy) return;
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
        let live:
          | (ProductListItem & {
              variants?: Array<{ id: number; stockQty?: number | null; isDefault?: boolean; isActive?: boolean }>;
            })
          | null = s.liveProduct;

        if (!live || (!live.defaultVariant?.id && !(live as { variants?: unknown[] }).variants?.length)) {
          try {
            const detail = await apiFetch<
              ProductListItem & {
                variants?: Array<{ id: number; stockQty?: number | null; isDefault?: boolean; isActive?: boolean }>;
              }
            >(`/products/${encodeURIComponent(s.slug)}`);
            live = detail.data || null;
          } catch {
            skippedNames.push(s.displayName);
            continue;
          }
        }

        if (!live || (live.status && live.status !== 'active')) {
          skippedNames.push(s.displayName);
          continue;
        }

        const fallbackVariant =
          live.variants?.find((v) => v.isDefault && v.isActive !== false) ||
          live.variants?.find((v) => v.isActive !== false) ||
          null;
        const variantId = live.defaultVariant?.id ?? fallbackVariant?.id ?? null;

        if (!variantId) {
          skippedNames.push(s.displayName);
          continue;
        }

        const rawStock = live.defaultVariant?.stockQty ?? fallbackVariant?.stockQty ?? null;
        if (typeof rawStock === 'number' && rawStock <= 0 && !live.isReadyToShip) {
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
      navigate(themeSection?.ctaHref || '/jewelry');
    } finally {
      setShopLookBusy(false);
    }
  }

  function renderCard(spot: (typeof enrichedSpots)[number], staggerIdx: number) {
    const isActive = activeId === spot.id;
    const isDimmed = activeId !== null && !isActive;
    const isAdding = addingId === spot.id;
    const isAdded = Boolean(
      spot.liveProduct && cart.items.some((item) => item.productId === spot.liveProduct!.id)
    );
    const isCutout = spot.slug === 'vespera-classic-tennis-bracelet';
    // Subtle proportional horizontal stagger mirroring desktop editorial balance
    const staggerClass =
      spot.side === 'left'
        ? staggerIdx % 2 === 0
          ? 'self-start'
          : 'self-end'
        : staggerIdx % 2 === 0
          ? 'self-end'
          : 'self-start';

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
          opacity: isDimmed ? 0.38 : 1,
          filter: isDimmed ? 'blur(1.5px) saturate(0.75)' : 'none',
          transform: isActive ? 'translateY(-3px) scale(1.03)' : 'translateY(0) scale(1)',
          transition:
            'opacity 280ms cubic-bezier(0.22, 1, 0.36, 1), filter 280ms cubic-bezier(0.22, 1, 0.36, 1), transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`relative w-full max-w-[clamp(96px,20vw,224px)] ${staggerClass} ${
          isActive ? 'z-30' : 'z-20'
        }`}
      >
        <Link
          href={spot.displayHref}
          style={{
            boxShadow: isActive
              ? '0 18px 36px rgba(0, 48, 73, 0.28)'
              : '0 10px 26px rgba(0, 48, 73, 0.16)',
          }}
          className={`block overflow-hidden rounded-[clamp(10px,1.4vw,16px)] border bg-[#003049] p-[clamp(5px,0.8vw,12px)] text-white transition-[transform,border-color,box-shadow] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none ${
            isActive ? 'border-white ring-2 ring-[#003049]/40' : 'border-[#003049]/15'
          }`}
        >
          <div className="aspect-square w-full overflow-hidden rounded-[clamp(7px,1vw,12px)] bg-[#FFFFFF]">
            <img
              src={spot.displayImage}
              alt={spot.displayName}
              loading="lazy"
              decoding="async"
              className={`h-full w-full transition-transform duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.04] ${
                isCutout
                  ? 'object-contain object-center p-[clamp(4px,0.9vw,12px)] mix-blend-multiply'
                  : 'object-cover object-center'
              }`}
            />
          </div>
          <div className="flex flex-col gap-[clamp(2px,0.4vw,6px)] px-[2px] pt-[clamp(5px,0.8vw,12px)]">
            <p className="line-clamp-2 font-sans text-[clamp(8.5px,1.02vw,13.5px)] font-semibold leading-[1.25] text-white">
              {spot.displayName}
            </p>
            <div className="flex items-center justify-between gap-1 pt-[2px]">
              <span className="tabular-nums font-sans text-[clamp(9px,1.08vw,14px)] font-bold leading-none text-white/95">
                {spot.pricePaise ? formatInrFromPaise(spot.pricePaise) : 'Explore'}
              </span>
              <button
                type="button"
                onClick={(e) => handleQuickAdd(e, spot)}
                disabled={isAdding}
                aria-label={`Add ${spot.displayName} to bag`}
                className={`flex h-[clamp(18px,2.2vw,30px)] w-[clamp(18px,2.2vw,30px)] shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors duration-200 ${
                  isAdded
                    ? 'border-white bg-transparent text-white'
                    : 'border-white bg-white text-[#003049] hover:bg-transparent hover:text-white'
                }`}
              >
                {isAdding ? (
                  <Loader2 className="h-[clamp(10px,1.1vw,14px)] w-[clamp(10px,1.1vw,14px)] animate-spin stroke-[2]" />
                ) : isAdded ? (
                  <Check className="h-[clamp(10px,1.1vw,14px)] w-[clamp(10px,1.1vw,14px)] stroke-[2.2]" />
                ) : (
                  <ShoppingBag className="h-[clamp(10px,1.1vw,14px)] w-[clamp(10px,1.1vw,14px)] stroke-[1.75]" />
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
        backgroundColor: '#FFFFFF',
        color: '#003049',
      }}
      className="relative w-full overflow-x-clip py-[clamp(2.5rem,5vw,4.5rem)]"
    >
      {/* Heading & Subtitle with fluid clamp() typography */}
      <div className="relative z-10 mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-10">
        <ScrollReveal variant="fade-up" className="mb-[clamp(1.25rem,3vw,2.75rem)] text-center">
          <h2
            style={{ color: '#003049' }}
            className="font-display text-[clamp(1.45rem,3.4vw,2.625rem)] font-normal leading-tight tracking-[-0.01em]"
          >
            {heading}
          </h2>
          <p
            style={{ color: 'rgba(0, 48, 73, 0.72)' }}
            className="mt-1.5 font-sans text-[clamp(0.7rem,1.2vw,0.9rem)]"
          >
            {subtitle}
          </p>
        </ScrollReveal>
      </div>

      {/* UNIFIED 3-COLUMN RESPONSIVE STAGE (Identical flanking layout from 360px to 1920px!) */}
      <div
        ref={stageRef}
        className="relative mx-auto w-full max-w-[1440px] px-2 sm:px-5 lg:px-10"
      >
        {/* Dynamic Orthogonal SVG Connector Lines spanning the entire 3-column stage */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        >
          {connectors.map((line) => {
            const isActive = activeId === line.id;
            const isDimmed = activeId !== null && !isActive;
            return (
              <g key={line.id}>
                <path
                  d={line.d}
                  fill="none"
                  stroke={isActive ? '#003049' : lineColor}
                  strokeWidth={isActive ? 1.6 : lineWidth}
                  strokeOpacity={isActive ? 1 : isDimmed ? 0.2 : 0.85}
                  className="transition-[stroke-opacity,stroke-width,stroke] duration-250"
                />
                <circle
                  cx={line.x2}
                  cy={line.y2}
                  r={isActive ? 3 : 2}
                  fill={isActive ? '#003049' : lineColor}
                  fillOpacity={isActive ? 1 : isDimmed ? 0.2 : 0.9}
                />
              </g>
            );
          })}
        </svg>

        <div className="grid grid-cols-[minmax(92px,22%)_minmax(0,1fr)_minmax(92px,22%)] items-center gap-[clamp(6px,2.2vw,28px)] sm:grid-cols-[minmax(136px,23%)_minmax(0,1fr)_minmax(136px,23%)] lg:grid-cols-[minmax(196px,23%)_minmax(0,1fr)_minmax(196px,23%)]">
          {/* Left Column: 2 staggered dark navy cards */}
          <div className="flex h-full flex-col justify-between gap-[clamp(14px,3.2vw,44px)] py-[clamp(8px,2.5vw,32px)]">
            {leftSpots.map((spot, idx) => renderCard(spot, idx))}
          </div>

          {/* Center Column: Tightly shrink-wrapped model portrait on pure white */}
          <div className="flex items-center justify-center">
            <div
              ref={imageBoxRef}
              style={imgAspectRatio ? { aspectRatio: `${imgAspectRatio}` } : undefined}
              className="relative inline-block w-full max-w-[clamp(148px,45vw,520px)] bg-[#FFFFFF]"
            >
              <img
                ref={imgRef}
                src={lookImageUrl}
                alt="Calliro model wearing matching diamond ring, earrings, pendant, and bracelet"
                loading="lazy"
                decoding="async"
                onLoad={() => {
                  syncImageAspect();
                  window.requestAnimationFrame(recomputePaths);
                }}
                className="block h-auto w-full select-none object-contain mix-blend-multiply"
              />

              {/* Square Focus Reticles strictly locked to exact image pixel bounds */}
              {enrichedSpots.map((spot) => {
                const isActive = activeId === spot.id;
                const isDimmed = activeId !== null && !isActive;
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
                      setActiveId((curr) => (curr === spot.id ? null : spot.id));
                      navigate(spot.displayHref);
                    }}
                    aria-label={`Highlight ${spot.displayName}`}
                    aria-pressed={isActive}
                    style={{
                      left: `${spot.x}%`,
                      top: `${spot.y}%`,
                      transform: 'translate(-50%, -50%)',
                      width: reticleStyle === 'square' ? 'clamp(14px, 2.2vw, 30px)' : 'clamp(12px, 1.8vw, 22px)',
                      height: reticleStyle === 'square' ? 'clamp(14px, 2.2vw, 30px)' : 'clamp(12px, 1.8vw, 22px)',
                      opacity: isDimmed ? 0.3 : 1,
                      transition:
                        'opacity 250ms ease, border-color 250ms ease, box-shadow 250ms ease, background-color 250ms ease',
                    }}
                    className={`absolute z-20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003049] ${
                      reticleStyle === 'square'
                        ? `rounded-[3px] border ${
                            isActive
                              ? 'border-[#003049] bg-[#003049]/15 shadow-[0_0_0_3px_rgba(0,48,73,0.18)]'
                              : 'border-white/85 bg-transparent shadow-[0_0_0_1px_rgba(0,48,73,0.28)] hover:border-[#003049]'
                          }`
                        : `rounded-full border-2 ${
                            isActive
                              ? 'border-[#003049] bg-[#003049]'
                              : 'border-white bg-white/85 shadow-sm'
                          }`
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Right Column: 2 staggered dark navy cards */}
          <div className="flex h-full flex-col justify-between gap-[clamp(14px,3.2vw,44px)] py-[clamp(8px,2.5vw,32px)]">
            {rightSpots.map((spot, idx) => renderCard(spot, idx))}
          </div>
        </div>
      </div>

      {/* One-Click "Shop Entire Look" Batch Add CTA */}
      {showShopLookCta && (
        <div className="relative z-20 mt-[clamp(1.25rem,3vw,2.5rem)] flex flex-col items-center gap-2 text-center">
          <button
            type="button"
            disabled={shopLookBusy}
            onClick={handleShopEntireLook}
            data-block-id="look-cta-shop-entire"
            data-block-label="Shop Entire Look CTA"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#003049]/35 bg-[#FFFFFF] px-6 py-2.5 font-sans text-xs font-medium uppercase tracking-[0.14em] text-[#003049] transition-colors duration-300 hover:border-[#003049] hover:bg-[#003049] hover:text-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-60"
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
                shopLookState === 'error' ? 'text-[#8C2F39]' : 'text-[#003049]'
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
