import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Loader2,
  ShoppingBag,
} from 'lucide-react';
import Link from '@/compat/link';
import { buttonClasses } from '@/components/ui/Button';
import { ProductCard } from '@/components/catalog/ProductCard';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import type { ProductListItem } from '@/types';
import type { ThemeSection } from '@/types/theme';

const DEFAULT_SIDE_IMAGE = '/images/calliro/cat-engagement-rings.avif';

export const DEFAULT_PINNED_PRODUCTS_SETTINGS = {
  layoutStyle: 'editorial_collage' as 'editorial_collage' | 'classic_carousel',
  layoutMode: 'sticky_horizontal' as 'sticky_horizontal' | 'carousel' | 'grid',
  sideImageUrl: DEFAULT_SIDE_IMAGE,
  showWatermark: true,
  scatterIntensity: 'bold' as 'subtle' | 'bold',
  hoverSpotlight: true,
  runwayMultiplier: 1.0,
  cardWidthPx: 260,
  stickyHeaderOffsetPx: 84,
  showProgressBar: true,
  showArrows: true,
  showCategoryTabs: true,
  enableParallax: true,
  tileRadius: 'soft' as 'sharp' | 'soft',
  productLimit: 8,
};

interface ProductTab {
  slug: string;
  label: string;
}

export interface PinnedHorizontalProductsProps {
  products: ProductListItem[];
  tabs: ProductTab[];
  activeTab: string;
  onTabChange: (slug: string) => void;
  themeSection?: ThemeSection | null;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function cleanDisplayTitle(name: string): string {
  return name.replace(/\s*\(Sample\)\s*$/i, '').trim();
}

const SCATTER_SLOTS_BOLD = [
  { aspect: 'aspect-[4/5]', widthCls: 'w-[235px] xl:w-[258px]', offsetCls: 'mt-0', drift: -18, floatCls: 'calliro-card-float-a', dur: '6.4s', delay: '0s' },
  { aspect: 'aspect-square', widthCls: 'w-[258px] xl:w-[280px]', offsetCls: 'mt-28 xl:mt-32', drift: 22, floatCls: 'calliro-card-float-b', dur: '7.1s', delay: '-1.6s' },
  { aspect: 'aspect-[4/5]', widthCls: 'w-[228px] xl:w-[248px]', offsetCls: 'mt-10 xl:mt-12', drift: -16, floatCls: 'calliro-card-float-a', dur: '5.9s', delay: '-0.8s' },
  { aspect: 'aspect-square', widthCls: 'w-[266px] xl:w-[288px]', offsetCls: 'mt-32 xl:mt-36', drift: 20, floatCls: 'calliro-card-float-b', dur: '7.5s', delay: '-2.2s' },
  { aspect: 'aspect-[4/5]', widthCls: 'w-[240px] xl:w-[262px]', offsetCls: 'mt-4 xl:mt-6', drift: -20, floatCls: 'calliro-card-float-a', dur: '6.7s', delay: '-1.2s' },
  { aspect: 'aspect-square', widthCls: 'w-[250px] xl:w-[272px]', offsetCls: 'mt-24 xl:mt-28', drift: 16, floatCls: 'calliro-card-float-b', dur: '6.1s', delay: '-2.9s' },
];

const SCATTER_SLOTS_SUBTLE = [
  { aspect: 'aspect-[4/5]', widthCls: 'w-[240px] xl:w-[262px]', offsetCls: 'mt-0', drift: -10, floatCls: 'calliro-card-float-a', dur: '6.4s', delay: '0s' },
  { aspect: 'aspect-square', widthCls: 'w-[252px] xl:w-[274px]', offsetCls: 'mt-10', drift: 12, floatCls: 'calliro-card-float-b', dur: '7.1s', delay: '-1.6s' },
  { aspect: 'aspect-[4/5]', widthCls: 'w-[235px] xl:w-[255px]', offsetCls: 'mt-4', drift: -10, floatCls: 'calliro-card-float-a', dur: '5.9s', delay: '-0.8s' },
  { aspect: 'aspect-square', widthCls: 'w-[256px] xl:w-[278px]', offsetCls: 'mt-14', drift: 12, floatCls: 'calliro-card-float-b', dur: '7.5s', delay: '-2.2s' },
];

function ScatteredProductCard({
  product,
  aspectClass,
  isActive,
  isDimmed,
  onEnter,
  onLeave,
  floatCls,
  floatDur,
  floatDelay,
  showActionsOnTouch = false,
}: {
  product: ProductListItem;
  aspectClass: string;
  isActive: boolean;
  isDimmed: boolean;
  onEnter?: () => void;
  onLeave?: () => void;
  floatCls?: string;
  floatDur?: string;
  floatDelay?: string;
  showActionsOnTouch?: boolean;
}) {
  const navigate = useNavigate();
  const { token } = useAuth();
  const { addItem } = useCart();
  const { isWishlisted, isPending, toggleWishlist, showWishlistToast } = useWishlist();

  const wishlisted = isWishlisted(product.id);
  const wishBusy = isPending(product.id);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const title = cleanDisplayTitle(product.name);
  const imageSrc = product.primaryImage?.url || null;
  const pricePaise = product.displayPricePaise;
  const hasPrice = typeof pricePaise === 'number' && pricePaise > 0;
  const href = `/products/${product.slug}`;
  const isCutout = product.slug === 'vespera-classic-tennis-bracelet';

  async function handleWishlist(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (wishBusy) return;
    if (!token) {
      showWishlistToast('Please login to add products to your wishlist.', 'error');
      navigate('/login');
      return;
    }
    try {
      await toggleWishlist(product.id, product.defaultVariant?.id);
    } catch {
      // Toast is already displayed by WishlistContext
    }
  }

  async function handleQuickAdd(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    const variantId = product.defaultVariant?.id;
    if (!variantId || adding || added) {
      navigate(href);
      return;
    }
    setAdding(true);
    try {
      await addItem(product.id, variantId, 1);
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1200);
    } catch {
      navigate(href);
    } finally {
      setAdding(false);
    }
  }

  return (
    <article
      data-block-id={`prod-${product.id}`}
      data-block-label={title}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}
      style={{
        opacity: isDimmed ? 0.5 : 1,
        filter: isDimmed ? 'blur(1.2px)' : 'none',
        transform: isActive ? 'translateY(-5px) scale(1.035)' : 'translateY(0) scale(1)',
        transition:
          'opacity 300ms ease, filter 300ms ease, transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`group relative ${isActive ? 'z-20' : 'z-10'}`}
    >
      <Link
        href={href}
        style={{
          animationDuration: floatDur,
          animationDelay: floatDelay,
          animationPlayState: isActive ? 'paused' : 'running',
          boxShadow: isActive
            ? '0 20px 44px rgba(0, 48, 73, 0.16)'
            : '0 12px 32px rgba(0, 48, 73, 0.07)',
        }}
        className={`flex flex-col rounded-[16px] border border-[var(--color-hairline)] bg-[#FFFFFF] p-2.5 transition-shadow duration-300 focus-visible:outline-none lg:p-3 ${
          floatCls || ''
        }`}
      >
        {/* Rounded Inner Image Well */}
        <div className={`relative w-full overflow-hidden rounded-[11px] bg-[var(--color-surface-soft)] ${aspectClass}`}>
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={product.primaryImage?.altText || title}
              loading="lazy"
              className={`h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05] ${
                isCutout
                  ? 'object-contain object-center p-4 mix-blend-multiply'
                  : 'object-cover object-center'
              }`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-[0.12em] text-[#527283]">
              Calliro
            </div>
          )}

          {/* Top-right Wishlist Heart */}
          <button
            type="button"
            onClick={handleWishlist}
            disabled={wishBusy}
            aria-label={wishlisted ? `Remove ${title} from wishlist` : `Save ${title} to wishlist`}
            aria-pressed={wishlisted}
            className={`absolute right-2.5 top-2.5 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#003049]/15 bg-white/90 text-[#003049] backdrop-blur-sm transition-opacity duration-200 hover:bg-white ${
              showActionsOnTouch
                ? 'opacity-100'
                : 'opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100'
            }`}
          >
            {wishBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin stroke-[1.75]" />
            ) : (
              <Heart
                className={`h-3.5 w-3.5 stroke-[1.75] ${
                  wishlisted ? 'fill-[#003049] text-[#003049]' : ''
                }`}
              />
            )}
          </button>
        </div>

        {/* Full Readable Title (line-clamp-2, zero awkward cutoff!) + Price + Quick-Add Bag */}
        <div className="flex flex-1 flex-col px-1 pb-0.5 pt-3">
          <h3 className="line-clamp-2 font-sans text-[13.5px] font-semibold leading-snug text-[#000000] transition-colors group-hover:text-[#003049]">
            {title}
          </h3>
          <div className="mt-auto flex items-center justify-between gap-2 pt-2">
            <span className="tabular-nums font-sans text-[14px] font-bold leading-none text-[#000000]">
              {hasPrice ? formatInrFromPaise(pricePaise) : 'Price on request'}
            </span>
            <button
              type="button"
              onClick={handleQuickAdd}
              disabled={adding}
              aria-label={`Add ${title} to bag`}
              className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[9px] border transition-colors duration-200 ${
                added
                  ? 'border-[#003049] bg-[#FFFFFF] text-[#003049]'
                  : 'border-[#003049] bg-[#003049] text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#003049]'
              }`}
            >
              {adding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin stroke-[2]" />
              ) : added ? (
                <Check className="h-3.5 w-3.5 stroke-[2.2]" />
              ) : (
                <ShoppingBag className="h-4 w-4 stroke-[1.75]" />
              )}
            </button>
          </div>
        </div>
      </Link>
    </article>
  );
}

export function PinnedHorizontalProducts({
  products,
  tabs,
  activeTab,
  onTabChange,
  themeSection,
  loading = false,
  error = null,
  onRetry,
}: PinnedHorizontalProductsProps) {
  const cfg = (themeSection?.config || {}) as Partial<typeof DEFAULT_PINNED_PRODUCTS_SETTINGS> & {
    imageRatio?: 'portrait' | 'square';
    imageFit?: 'cover' | 'contain';
    showCategoryLabel?: boolean;
    showQuickAddBag?: boolean;
  };

  const layoutStyle = cfg.layoutStyle || DEFAULT_PINNED_PRODUCTS_SETTINGS.layoutStyle;
  const layoutMode = cfg.layoutMode || DEFAULT_PINNED_PRODUCTS_SETTINGS.layoutMode;
  const sideImageUrl = cfg.sideImageUrl || DEFAULT_SIDE_IMAGE;
  const showWatermark = cfg.showWatermark !== false;
  const scatterIntensity = cfg.scatterIntensity || DEFAULT_PINNED_PRODUCTS_SETTINGS.scatterIntensity;
  const hoverSpotlight = cfg.hoverSpotlight !== false;
  const runwayMultiplier =
    typeof cfg.runwayMultiplier === 'number'
      ? clamp(cfg.runwayMultiplier, 0.8, 1.6)
      : DEFAULT_PINNED_PRODUCTS_SETTINGS.runwayMultiplier;
  const cardWidthPx =
    typeof cfg.cardWidthPx === 'number'
      ? clamp(cfg.cardWidthPx, 240, 380)
      : DEFAULT_PINNED_PRODUCTS_SETTINGS.cardWidthPx;
  const stickyOffset =
    typeof cfg.stickyHeaderOffsetPx === 'number'
      ? cfg.stickyHeaderOffsetPx
      : DEFAULT_PINNED_PRODUCTS_SETTINGS.stickyHeaderOffsetPx;
  const showProgressBar = cfg.showProgressBar !== false;
  const showArrows = cfg.showArrows !== false;
  const showCategoryTabs = cfg.showCategoryTabs !== false;
  const enableParallax = cfg.enableParallax !== false;

  const imageRatio = cfg.imageRatio || 'portrait';
  const imageFit = cfg.imageFit || 'cover';
  const showCategoryLabel = cfg.showCategoryLabel ?? true;
  const showQuickAddBag = cfg.showQuickAddBag ?? true;

  const eyebrow = themeSection?.eyebrow || 'Signature Edit';
  const heading = themeSection?.heading || 'Featured Pieces';
  const subtitle =
    themeSection?.body ||
    'Discover fine lab-grown diamond silhouettes crafted for quiet luminosity and everyday elegance.';
  const activeTabObj = tabs.find((t) => t.slug === activeTab);
  const isAllTab = !activeTab || activeTab === 'all' || !activeTabObj;
  const ctaLabel = isAllTab
    ? themeSection?.ctaLabel || 'View All Jewellery'
    : `View All ${activeTabObj.label}`;
  const ctaHref = isAllTab
    ? themeSection?.ctaHref || '/jewelry'
    : `/jewelry/${encodeURIComponent(activeTabObj.slug)}`;

  const sectionRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const tileRefs = useRef<(HTMLDivElement | null)[]>([]);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const [isDesktop, setIsDesktop] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [overflowDist, setOverflowDist] = useState(0);
  const [progressState, setProgressState] = useState(0);
  const [tabKey, setTabKey] = useState(0);
  const [activeCardId, setActiveCardId] = useState<number | null>(null);
  const [tabIndicator, setTabIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const slots = scatterIntensity === 'subtle' ? SCATTER_SLOTS_SUBTLE : SCATTER_SLOTS_BOLD;

  const updateTabIndicator = useCallback(() => {
    const activeBtn = tabButtonRefs.current.get(activeTab);
    if (!activeBtn) {
      setTabIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    setTabIndicator({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  }, [activeTab]);

  useEffect(() => {
    if (!showCategoryTabs || tabs.length <= 1) return;
    updateTabIndicator();

    const listEl = tabListRef.current;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateTabIndicator) : null;
    if (ro && listEl) {
      ro.observe(listEl);
      tabButtonRefs.current.forEach((btn) => ro.observe(btn));
    }

    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) updateTabIndicator();
      });
    }

    window.addEventListener('resize', updateTabIndicator);
    return () => {
      cancelled = true;
      ro?.disconnect();
      window.removeEventListener('resize', updateTabIndicator);
    };
  }, [updateTabIndicator, showCategoryTabs, tabs]);

  useEffect(() => {
    const checkEnv = () => {
      setIsDesktop(window.innerWidth >= 1024);
      setReducedMotion(
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
          document.documentElement.dataset.animations === 'off'
      );
    };
    checkEnv();
    window.addEventListener('resize', checkEnv);
    return () => window.removeEventListener('resize', checkEnv);
  }, []);

  const canPin = layoutMode === 'sticky_horizontal' && isDesktop && !reducedMotion;

  const measureOverflow = useCallback(() => {
    if (!viewportRef.current || !trackRef.current) {
      setOverflowDist(0);
      return;
    }
    const dist = Math.max(0, trackRef.current.scrollWidth - viewportRef.current.clientWidth);
    setOverflowDist(dist);
  }, []);

  useEffect(() => {
    measureOverflow();
    if (!viewportRef.current || !trackRef.current) return;
    const ro = new ResizeObserver(() => measureOverflow());
    ro.observe(viewportRef.current);
    ro.observe(trackRef.current);
    return () => ro.disconnect();
  }, [measureOverflow, products, cardWidthPx, layoutMode, layoutStyle, isDesktop, scatterIntensity]);

  const shouldActuallyPin = canPin && overflowDist > 24;
  const runwayTravel = shouldActuallyPin ? Math.round(overflowDist * runwayMultiplier) : 0;

  // Silky native sticky horizontal scroll + opposing vertical parallax drift
  useEffect(() => {
    if (!shouldActuallyPin) {
      if (trackRef.current) trackRef.current.style.transform = 'translate3d(0, 0, 0)';
      tileRefs.current.forEach((el) => {
        if (el) el.style.transform = 'translate3d(0, 0, 0)';
      });
      if (progressBarRef.current) progressBarRef.current.style.transform = 'scaleX(0)';
      setProgressState(0);
      return;
    }

    let rafId = 0;
    let currentX = 0;
    let targetX = 0;

    const update = () => {
      rafId = 0;
      const section = sectionRef.current;
      const track = trackRef.current;
      if (!section || !track) return;

      const rect = section.getBoundingClientRect();
      const pinnedHeight = Math.max(460, window.innerHeight - stickyOffset);
      const maxTravel = Math.max(1, rect.height - pinnedHeight);
      const p = clamp((stickyOffset - rect.top) / maxTravel, 0, 1);

      targetX = p * overflowDist;
      const delta = targetX - currentX;
      currentX = Math.abs(delta) < 0.5 ? targetX : currentX + delta * 0.22;

      track.style.transform = `translate3d(-${currentX.toFixed(2)}px, 0, 0)`;

      if (enableParallax && layoutStyle === 'editorial_collage') {
        const centered = p - 0.5;
        tileRefs.current.forEach((el, idx) => {
          if (!el) return;
          const slot = slots[idx % slots.length];
          const y = centered * slot.drift * 2;
          el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
        });
      }

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }
      setProgressState(p);

      if (Math.abs(targetX - currentX) >= 0.5) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [shouldActuallyPin, overflowDist, stickyOffset, runwayTravel, enableParallax, layoutStyle, slots]);

  function handleTabClick(slug: string) {
    onTabChange(slug);
    setTabKey((k) => k + 1);
    setActiveCardId(null);
    if (trackRef.current) {
      trackRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = 'scaleX(0)';
    }
    if (sectionRef.current && shouldActuallyPin) {
      const rect = sectionRef.current.getBoundingClientRect();
      if (rect.top < stickyOffset - 8) {
        const targetY = window.scrollY + rect.top - stickyOffset;
        window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
      }
    }
  }

  function stepCarousel(dir: -1 | 1) {
    if (shouldActuallyPin && sectionRef.current) {
      const rect = sectionRef.current.getBoundingClientRect();
      const pinnedHeight = Math.max(460, window.innerHeight - stickyOffset);
      const maxTravel = Math.max(1, rect.height - pinnedHeight);
      const stepPx = Math.max(cardWidthPx + 40, maxTravel / Math.max(1, products.length - 1));
      const sectionStart = window.scrollY + rect.top - stickyOffset;
      const nextY = clamp(window.scrollY + dir * stepPx, sectionStart, sectionStart + maxTravel);
      window.scrollTo({ top: nextY, behavior: 'smooth' });
    } else if (viewportRef.current) {
      viewportRef.current.scrollBy({ left: dir * (cardWidthPx + 32), behavior: 'smooth' });
    }
  }

  const pieceCountLabel = `${String(products.length).padStart(2, '0')} ${
    products.length === 1 ? 'Piece' : 'Pieces'
  }`;

  // Classic Grid fallback (selectable in Theme Customizer)
  if (layoutMode === 'grid') {
    return (
      <section
        data-section-id={themeSection?.id || 'sec-featured'}
        data-section-type="featured_products"
        data-section-label="Featured Pieces"
        style={{ backgroundColor: 'color-mix(in srgb, #003049 2.5%, #FFFFFF)' }}
        className="relative z-10 w-full overflow-x-clip border-y border-[color:var(--color-hairline)] py-16 lg:py-24"
      >
        {showWatermark && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 flex select-none items-center justify-center overflow-hidden px-6"
          >
            <span
              style={{
                fontSize: 'clamp(3.5rem, 13vw, 12.5rem)',
                color: 'rgba(0, 48, 73, 0.04)',
              }}
              className="max-w-full whitespace-nowrap text-center font-display uppercase leading-none tracking-[0.06em] md:tracking-[0.12em]"
            >
              CALLIRO
            </span>
          </div>
        )}
        <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="mb-8 text-center">
            <h2 className="font-display text-[36px] uppercase text-[#003049] sm:text-[46px]">
              {heading}
            </h2>
            <p className="mx-auto mt-2 max-w-lg font-sans text-sm text-[#003049]/72">
              {subtitle}
            </p>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-[18px] border border-[var(--color-hairline)] bg-white p-3"
                >
                  <Skeleton rounded="md" className="aspect-[4/5] w-full" />
                  <Skeleton className="mt-3 h-4 w-3/4" />
                  <Skeleton className="mt-2 h-4 w-1/3" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center px-6 py-16 text-center">
              <p className="font-display text-2xl font-normal text-[#003049]">
                Unable to load products right now
              </p>
              <p className="mt-2 max-w-md font-sans text-sm text-[#003049]/70">{error}</p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className={buttonClasses('primary', 'sm', 'mt-6 cursor-pointer')}
                >
                  Retry
                </button>
              )}
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
              {products.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  imageRatio={imageRatio}
                  imageFit={imageFit}
                  showCategoryLabel={showCategoryLabel}
                  showQuickAddBag={showQuickAddBag}
                />
              ))}
            </div>
          ) : (
            <div className="flex min-h-[340px] flex-col items-center justify-center px-6 py-20 text-center">
              <p className="font-display text-2xl font-normal text-[#003049]">
                No Published Products Yet
              </p>
            </div>
          )}
          <div className="mt-10 text-center">
            <Link href={ctaHref} className={buttonClasses('primary', 'md')}>
              {ctaLabel}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      data-section-id={themeSection?.id || 'sec-featured'}
      data-section-type="featured_products"
      data-section-label="Featured Pieces"
      style={{
        backgroundColor: 'var(--section-bg, color-mix(in srgb, #003049 2.5%, #FFFFFF))',
        ...(shouldActuallyPin
          ? { height: `calc((100vh - ${stickyOffset}px) + ${runwayTravel}px)` }
          : undefined),
      }}
      className="relative z-10 mt-0 w-full overflow-x-clip border-y border-[color:var(--section-border,var(--color-hairline))]"
    >
      <div
        style={
          shouldActuallyPin
            ? { top: `${stickyOffset}px`, height: `calc(100vh - ${stickyOffset}px)` }
            : undefined
        }
        className={
          shouldActuallyPin
            ? 'sticky z-10 flex flex-col justify-center overflow-x-clip py-6'
            : 'relative z-10 py-16 lg:py-24'
        }
      >
        <div className="relative z-10 mx-auto flex w-full max-w-[1480px] flex-col gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:gap-10 lg:px-10 xl:px-14">
          {/* LEFT ANCHOR COLUMN: Tall Lifestyle Editorial Image */}
          <div className="relative w-full shrink-0 lg:w-[31%] xl:w-[32%]">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px] bg-[#002235] shadow-[0_18px_48px_rgba(0,48,73,0.12)] lg:aspect-auto lg:h-[580px] lg:rounded-[16px] xl:h-[640px]">
              <img
                src={sideImageUrl}
                alt={heading}
                className="h-full w-full object-cover object-center transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03]"
              />
              {/* Deep-navy bottom vignette */}
              <div
                aria-hidden="true"
                style={{
                  background:
                    'linear-gradient(to top, rgba(0, 28, 46, 0.86) 0%, rgba(0, 28, 46, 0.36) 44%, transparent 74%)',
                }}
                className="pointer-events-none absolute inset-0"
              />
              <div className="absolute inset-x-0 bottom-0 p-6 lg:p-8">
                <p className="font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-white/80">
                  {eyebrow} &middot; {pieceCountLabel}
                </p>
                <h2 className="mt-2 font-display text-[32px] font-normal uppercase leading-[1.02] tracking-[0.03em] text-white lg:text-[40px] xl:text-[44px]">
                  {heading}
                </h2>
                {subtitle && (
                  <p className="mt-2.5 max-w-[300px] font-sans text-[13px] leading-relaxed text-white/85 lg:text-[13.5px]">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT STAGE: Category Tabs + Bigger Scattered Collage + Bottom Action Bar */}
          <div
            style={{ containerType: 'inline-size' }}
            className="relative flex min-w-0 flex-1 flex-col justify-between lg:h-[580px] xl:h-[640px]"
          >
            {/* Right-stage background watermark (strictly centered in open space right of the image card) */}
            {showWatermark && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 flex select-none items-center justify-center overflow-hidden"
              >
                <span
                  style={{
                    fontSize: 'clamp(2.8rem, 16.5cqw, 11.5rem)',
                    color: 'var(--section-watermark, rgba(0, 48, 73, 0.045))',
                  }}
                  className="max-w-full whitespace-nowrap px-4 text-center font-display uppercase leading-none tracking-[0.05em]"
                >
                  CALLIRO
                </span>
              </div>
            )}

            {/* Top Strip: Category Filter Tabs */}
            {showCategoryTabs && tabs.length > 1 && (
              <div className="relative z-10 mb-5 flex items-end justify-between gap-6 border-b border-[color:var(--color-hairline)] lg:mb-3">
                <div
                  ref={tabListRef}
                  role="tablist"
                  aria-label="Filter featured pieces by category"
                  className="no-scrollbar relative -mx-4 flex min-w-0 flex-1 items-center gap-7 overflow-x-auto px-4 md:mx-0 md:px-0 lg:gap-9 xl:gap-11"
                >
                  {tabs.map((t) => {
                    const isSelected = activeTab === t.slug;
                    return (
                      <button
                        key={t.slug}
                        ref={(el) => {
                          if (el) {
                            tabButtonRefs.current.set(t.slug, el);
                          } else {
                            tabButtonRefs.current.delete(t.slug);
                          }
                        }}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => handleTabClick(t.slug)}
                        className={`inline-flex min-h-[48px] shrink-0 cursor-pointer items-end whitespace-nowrap pt-2 pb-4 font-sans text-[15px] leading-tight tracking-[0.01em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003049]/30 focus-visible:ring-offset-2 lg:text-[16px] xl:text-[17px] ${
                          isSelected
                            ? 'font-semibold text-[#003049]'
                            : 'font-medium text-[#003049]/60 hover:text-[#003049]'
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                  <span
                    aria-hidden="true"
                    style={{
                      transform: `translate3d(${tabIndicator.left}px, 0, 0)`,
                      width: `${tabIndicator.width}px`,
                      opacity: tabIndicator.ready ? 1 : 0,
                      transition: reducedMotion
                        ? 'none'
                        : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1), width 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
                    }}
                    className="pointer-events-none absolute bottom-0 left-0 h-[3px] rounded-full bg-[#003049]"
                  />
                </div>
                <span className="hidden shrink-0 pb-4 font-sans text-[12px] font-medium uppercase tracking-[0.14em] tabular-nums text-[#003049]/55 md:flex">
                  {products.length} {products.length === 1 ? 'PIECE' : 'PIECES'}
                </span>
              </div>
            )}

            {/* Middle Area: BIGGER Scattered Collage Track (Desktop) / 2-Col Staggered Masonry (Mobile) */}
            {loading ? (
              <div
                role="status"
                aria-busy="true"
                className="relative z-10 flex flex-1 items-center gap-6 overflow-hidden py-4 lg:gap-8"
              >
                <span className="sr-only">Loading featured pieces…</span>
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`w-[235px] shrink-0 rounded-[16px] border border-[var(--color-hairline)] bg-white p-3 xl:w-[258px] ${
                      idx === 1 ? 'lg:mt-16' : 'mt-0'
                    }`}
                  >
                    <Skeleton
                      rounded="md"
                      className={idx % 2 === 0 ? 'aspect-[4/5] w-full' : 'aspect-square w-full'}
                    />
                    <Skeleton className="mt-3 h-4 w-3/4" />
                    <div className="mt-2.5 flex items-center justify-between">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton rounded="md" className="h-8 w-8" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="relative z-10 flex min-h-[340px] flex-1 flex-col items-center justify-center px-6 py-20 text-center">
                <p className="font-display text-2xl font-normal text-[#003049]">
                  Unable to load featured pieces
                </p>
                <p className="mt-2 max-w-md font-sans text-sm text-[#003049]/70">{error}</p>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className={buttonClasses('primary', 'sm', 'mt-6 cursor-pointer')}
                  >
                    Retry
                  </button>
                )}
              </div>
            ) : products.length > 0 ? (
              layoutStyle === 'editorial_collage' ? (
                <>
                  {/* Desktop (>=1024px) */}
                  <div
                    ref={viewportRef}
                    className={
                      shouldActuallyPin
                        ? 'relative z-10 hidden flex-1 items-center overflow-x-clip py-3 lg:flex'
                        : 'no-scrollbar relative z-10 hidden flex-1 items-center overflow-x-auto snap-x snap-mandatory py-3 lg:flex'
                    }
                  >
                    <div
                      key={`desk-tab-${tabKey}`}
                      ref={trackRef}
                      className="anim-fade-in flex flex-nowrap items-start gap-8 pl-2 pr-10 will-change-transform lg:gap-10"
                    >
                      {products.map((p, idx) => {
                        const slot = slots[idx % slots.length];
                        const isActive = activeCardId === p.id;
                        const isDimmed = hoverSpotlight && activeCardId !== null && !isActive;
                        return (
                          <div
                            key={p.id}
                            ref={(el) => {
                              tileRefs.current[idx] = el;
                            }}
                            className={`shrink-0 snap-start ${slot.widthCls} ${slot.offsetCls}`}
                          >
                            <ScatteredProductCard
                              product={p}
                              aspectClass={slot.aspect}
                              isActive={isActive}
                              isDimmed={isDimmed}
                              onEnter={() => setActiveCardId(p.id)}
                              onLeave={() => setActiveCardId(null)}
                              floatCls={reducedMotion ? undefined : slot.floatCls}
                              floatDur={slot.dur}
                              floatDelay={slot.delay}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mobile & Tablet (<1024px): 2-Column Boldly Staggered Collage */}
                  <div
                    key={`mob-tab-${tabKey}`}
                    className="relative z-10 grid grid-cols-2 items-start gap-3.5 sm:gap-5 lg:hidden"
                  >
                    {products.map((p, idx) => (
                      <ScrollReveal
                        key={p.id}
                        variant="fade-up"
                        delay={(idx % 4) * 60}
                        className={idx % 2 === 1 ? 'mt-10' : 'mt-0'}
                      >
                        <ScatteredProductCard
                          product={p}
                          aspectClass={idx % 3 === 0 ? 'aspect-square' : 'aspect-[4/5]'}
                          isActive={false}
                          isDimmed={false}
                          showActionsOnTouch
                        />
                      </ScrollReveal>
                    ))}
                  </div>
                </>
              ) : (
                <div
                  ref={viewportRef}
                  className={
                    shouldActuallyPin
                      ? 'relative z-10 overflow-x-clip py-3'
                      : 'no-scrollbar relative z-10 overflow-x-auto snap-x snap-mandatory py-3'
                  }
                >
                  <div
                    ref={trackRef}
                    className="flex flex-nowrap items-stretch gap-5 pl-1 pr-6 will-change-transform"
                  >
                    {products.map((p) => (
                      <div
                        key={p.id}
                        style={{ width: isDesktop ? `${cardWidthPx}px` : undefined }}
                        className={`shrink-0 snap-start ${
                          isDesktop ? '' : 'w-[68vw] max-w-[290px]'
                        }`}
                      >
                        <ProductCard
                          product={p}
                          imageRatio={imageRatio}
                          imageFit={imageFit}
                          showCategoryLabel={showCategoryLabel}
                          showQuickAddBag={showQuickAddBag}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )
            ) : (
              <div className="relative z-10 flex min-h-[340px] flex-1 flex-col items-center justify-center px-6 py-20 text-center">
                <p className="font-display text-2xl font-normal text-[#003049]">
                  No Published Products Yet
                </p>
              </div>
            )}

            {/* Bottom Action Bar: Scroll Progress + < > Arrows + VIEW ALL JEWELLERY Pill BELOW cards */}
            <div className="relative z-10 mt-8 flex flex-col items-center gap-4 lg:mt-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="hidden min-w-0 flex-1 items-center gap-3 lg:flex">
                {showProgressBar && products.length > 0 && (
                  <div className="h-[2px] flex-1 overflow-hidden rounded-full bg-[var(--color-hairline)]">
                    <div
                      ref={progressBarRef}
                      style={{
                        transform: `scaleX(${shouldActuallyPin ? progressState : 1})`,
                        transformOrigin: 'left center',
                      }}
                      className="h-full w-full bg-[#003049]"
                    />
                  </div>
                )}
                {showArrows && products.length > 1 && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => stepCarousel(-1)}
                      aria-label="Previous products"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--color-hairline)] bg-white text-[#003049] transition-colors hover:border-[#003049] hover:bg-[#003049] hover:text-white"
                    >
                      <ChevronLeft className="h-4 w-4 stroke-[1.6]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepCarousel(1)}
                      aria-label="Next products"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--color-hairline)] bg-white text-[#003049] transition-colors hover:border-[#003049] hover:bg-[#003049] hover:text-white"
                    >
                      <ChevronRight className="h-4 w-4 stroke-[1.6]" />
                    </button>
                  </div>
                )}
              </div>

              <Link href={ctaHref} className={buttonClasses('primary', 'md', 'shrink-0 lg:ml-4')}>
                {ctaLabel}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
