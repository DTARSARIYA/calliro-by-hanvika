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
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { resolveMediaUrl } from '@/lib/api';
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
  { aspect: 'aspect-[4/5]', isTall: true, floatCls: 'calliro-card-float-a', dur: '6.4s', delay: '0s' },
  { aspect: 'aspect-square', isTall: false, floatCls: 'calliro-card-float-b', dur: '7.1s', delay: '-1.6s' },
  { aspect: 'aspect-[4/5]', isTall: true, floatCls: 'calliro-card-float-a', dur: '5.9s', delay: '-0.8s' },
  { aspect: 'aspect-square', isTall: false, floatCls: 'calliro-card-float-b', dur: '7.5s', delay: '-2.2s' },
  { aspect: 'aspect-[4/5]', isTall: true, floatCls: 'calliro-card-float-a', dur: '6.7s', delay: '-1.2s' },
  { aspect: 'aspect-square', isTall: false, floatCls: 'calliro-card-float-b', dur: '6.1s', delay: '-2.9s' },
];

const SCATTER_SLOTS_SUBTLE = [
  { aspect: 'aspect-[4/5]', isTall: true, floatCls: 'calliro-card-float-a', dur: '6.4s', delay: '0s' },
  { aspect: 'aspect-[10/11]', isTall: false, floatCls: 'calliro-card-float-b', dur: '7.1s', delay: '-1.6s' },
  { aspect: 'aspect-[4/5]', isTall: true, floatCls: 'calliro-card-float-a', dur: '5.9s', delay: '-0.8s' },
  { aspect: 'aspect-[10/11]', isTall: false, floatCls: 'calliro-card-float-b', dur: '7.5s', delay: '-2.2s' },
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
  tileRadius = 'soft',
  imageFit = 'cover',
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
  tileRadius?: 'sharp' | 'soft';
  imageFit?: 'cover' | 'contain';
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
  const rawImageSrc = product.primaryImage?.url || null;
  const imageSrc = rawImageSrc ? resolveMediaUrl(rawImageSrc) : null;
  const pricePaise = product.displayPricePaise;
  const hasPrice = typeof pricePaise === 'number' && pricePaise > 0;
  const href = `/products/${product.slug}`;
  const isCutout = product.slug === 'vespera-classic-tennis-bracelet';
  const useContain = isCutout || imageFit === 'contain';

  const outerRadius = tileRadius === 'sharp' ? 'rounded-none' : 'rounded-[12px] sm:rounded-[15px] lg:rounded-[16px]';
  const innerRadius = tileRadius === 'sharp' ? 'rounded-none' : 'rounded-[9px] sm:rounded-[11px]';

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
        opacity: isDimmed ? 0.52 : 1,
        filter: isDimmed ? 'blur(1px)' : 'none',
        transform: isActive ? 'translateY(-4px) scale(1.03)' : 'translateY(0) scale(1)',
        transition:
          'opacity 280ms ease, filter 280ms ease, transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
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
            ? '0 20px 42px rgba(0, 48, 73, 0.16)'
            : '0 10px 28px rgba(0, 48, 73, 0.07)',
        }}
        className={`flex flex-col border border-[var(--color-hairline)] bg-[#FFFFFF] p-1.5 sm:p-2 lg:p-2.5 transition-shadow duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003049]/35 ${outerRadius} ${
          floatCls || ''
        }`}
      >
        {/* Rounded Inner Image Well */}
        <div
          className={`relative w-full overflow-hidden bg-[var(--color-surface-soft)] ${aspectClass} ${innerRadius}`}
        >
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={product.primaryImage?.altText || title}
              loading="lazy"
              decoding="async"
              className={`h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05] ${
                useContain
                  ? 'object-contain object-center p-2.5 sm:p-4 mix-blend-multiply'
                  : 'object-cover object-center'
              }`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[10px] uppercase tracking-[0.12em] text-[#527283] sm:text-xs">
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
            className="absolute right-1.5 top-1.5 z-10 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-[#003049]/15 bg-white/92 text-[#003049] backdrop-blur-sm transition-all duration-200 hover:bg-white sm:right-2 sm:top-2 sm:h-7 sm:w-7 lg:h-8 lg:w-8 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
          >
            {wishBusy ? (
              <Loader2 className="h-3 w-3 animate-spin stroke-[1.75] sm:h-3.5 sm:w-3.5" />
            ) : (
              <Heart
                className={`h-3 w-3 stroke-[1.75] sm:h-3.5 sm:w-3.5 ${
                  wishlisted ? 'fill-[#003049] text-[#003049]' : ''
                }`}
              />
            )}
          </button>
        </div>

        {/* Readable Title + INR Price + Quick-Add Bag */}
        <div className="flex flex-1 flex-col px-0.5 pb-0.5 pt-2 sm:px-1 sm:pt-2.5">
          <h3 className="line-clamp-2 font-sans text-[11px] font-semibold leading-snug text-[#000000] transition-colors group-hover:text-[#003049] sm:text-[12.5px] lg:text-[13.5px]">
            {title}
          </h3>
          <div className="mt-auto flex items-center justify-between gap-1.5 pt-1.5 sm:gap-2 sm:pt-2">
            <span className="tabular-nums font-sans text-[11.5px] font-bold leading-none text-[#000000] sm:text-[13px] lg:text-[14px]">
              {hasPrice ? formatInrFromPaise(pricePaise) : 'Price on request'}
            </span>
            <button
              type="button"
              onClick={handleQuickAdd}
              disabled={adding}
              aria-label={`Add ${title} to bag`}
              className={`flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-[7px] border transition-colors duration-200 sm:h-7 sm:w-7 sm:rounded-[8px] lg:h-8 lg:w-8 lg:rounded-[9px] ${
                added
                  ? 'border-[#003049] bg-[#FFFFFF] text-[#003049]'
                  : 'border-[#003049] bg-[#003049] text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#003049]'
              }`}
            >
              {adding ? (
                <Loader2 className="h-3 w-3 animate-spin stroke-[2] sm:h-3.5 sm:w-3.5" />
              ) : added ? (
                <Check className="h-3 w-3 stroke-[2.2] sm:h-3.5 sm:w-3.5" />
              ) : (
                <ShoppingBag className="h-3 w-3 stroke-[1.8] sm:h-3.5 sm:w-3.5 lg:h-4 lg:w-4" />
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
  const sideImageUrl = resolveMediaUrl(cfg.sideImageUrl || DEFAULT_SIDE_IMAGE);
  const showWatermark = cfg.showWatermark !== false;
  const scatterIntensity = cfg.scatterIntensity || DEFAULT_PINNED_PRODUCTS_SETTINGS.scatterIntensity;
  const hoverSpotlight = cfg.hoverSpotlight !== false;
  const cardWidthPx =
    typeof cfg.cardWidthPx === 'number'
      ? clamp(cfg.cardWidthPx, 220, 340)
      : DEFAULT_PINNED_PRODUCTS_SETTINGS.cardWidthPx;
  const showProgressBar = cfg.showProgressBar !== false;
  const showArrows = cfg.showArrows !== false;
  const showCategoryTabs = cfg.showCategoryTabs !== false;
  const tileRadius = cfg.tileRadius || DEFAULT_PINNED_PRODUCTS_SETTINGS.tileRadius;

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

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const [reducedMotion, setReducedMotion] = useState(false);
  const [scrollState, setScrollState] = useState({
    progress: 0,
    canScrollLeft: false,
    canScrollRight: false,
    hasOverflow: false,
  });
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
    const checkMotion = () => {
      setReducedMotion(
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
          document.documentElement.dataset.animations === 'off'
      );
    };
    checkMotion();
    window.addEventListener('resize', checkMotion);
    return () => window.removeEventListener('resize', checkMotion);
  }, []);

  const syncScrollMetrics = useCallback(() => {
    const el = viewportRef.current;
    if (!el) {
      setScrollState({ progress: 0, canScrollLeft: false, canScrollRight: false, hasOverflow: false });
      return;
    }
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const hasOverflow = maxScroll > 4;
    const progress = hasOverflow ? clamp(el.scrollLeft / maxScroll, 0, 1) : 1;
    setScrollState({
      progress,
      canScrollLeft: hasOverflow && el.scrollLeft > 4,
      canScrollRight: hasOverflow && el.scrollLeft < maxScroll - 4,
      hasOverflow,
    });
  }, []);

  useEffect(() => {
    syncScrollMetrics();
    const el = viewportRef.current;
    if (!el) return;

    const onScroll = () => syncScrollMetrics();
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', syncScrollMetrics);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncScrollMetrics) : null;
    if (ro) {
      ro.observe(el);
      if (el.firstElementChild) ro.observe(el.firstElementChild);
    }

    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', syncScrollMetrics);
      ro?.disconnect();
    };
  }, [syncScrollMetrics, products.length, layoutStyle, scatterIntensity, cardWidthPx, tabKey]);

  function handleTabClick(slug: string) {
    onTabChange(slug);
    setTabKey((k) => k + 1);
    setActiveCardId(null);
    if (viewportRef.current) {
      viewportRef.current.scrollTo({ left: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
    const btn = tabButtonRefs.current.get(slug);
    if (btn && tabListRef.current) {
      const list = tabListRef.current;
      const btnLeft = btn.offsetLeft;
      const btnRight = btnLeft + btn.offsetWidth;
      if (btnLeft < list.scrollLeft + 12 || btnRight > list.scrollLeft + list.clientWidth - 12) {
        list.scrollTo({
          left: Math.max(0, btnLeft - list.clientWidth / 2 + btn.offsetWidth / 2),
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      }
    }
  }

  function stepCarousel(dir: -1 | 1) {
    const el = viewportRef.current;
    if (!el) return;
    const firstCard = el.querySelector<HTMLElement>('[data-carousel-card]');
    const cardStep = firstCard
      ? firstCard.offsetWidth + (window.innerWidth >= 1024 ? 28 : window.innerWidth >= 640 ? 18 : 12)
      : Math.max(180, el.clientWidth * 0.72);
    el.scrollBy({ left: dir * cardStep, behavior: reducedMotion ? 'auto' : 'smooth' });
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
        className="relative z-10 w-full overflow-x-clip border-y border-[color:var(--color-hairline)] py-14 sm:py-16 lg:py-24"
      >
        {showWatermark && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 flex select-none items-center justify-center overflow-hidden px-6"
          >
            <span
              style={{
                fontSize: 'clamp(3rem, 13vw, 12.5rem)',
                color: 'rgba(0, 48, 73, 0.04)',
              }}
              className="max-w-full whitespace-nowrap text-center font-display uppercase leading-none tracking-[0.06em] md:tracking-[0.12em]"
            >
              CALLIRO
            </span>
          </div>
        )}
        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
          <div className="mb-8 text-center">
            <h2 className="font-display text-[32px] uppercase text-[#003049] sm:text-[46px]">
              {heading}
            </h2>
            <p className="mx-auto mt-2 max-w-lg font-sans text-sm text-[#003049]/72">
              {subtitle}
            </p>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4 lg:gap-6">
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
            <div className="flex min-h-[260px] flex-col items-center justify-center px-6 py-14 text-center">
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
            <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4 lg:gap-6">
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
            <div className="flex min-h-[280px] flex-col items-center justify-center px-6 py-16 text-center">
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

  // Unified all-screen proportional 2-column horizontal editorial carousel (360px → 1920px)
  const promoCardRadius = tileRadius === 'sharp' ? 'rounded-none' : 'rounded-[12px] sm:rounded-[16px] lg:rounded-[18px]';
  const progressBarFill = scrollState.hasOverflow ? Math.max(0.08, scrollState.progress) : 1;

  return (
    <section
      data-section-id={themeSection?.id || 'sec-featured'}
      data-section-type="featured_products"
      data-section-label="Featured Pieces"
      style={{
        backgroundColor: 'var(--section-bg, color-mix(in srgb, #003049 2.5%, #FFFFFF))',
      }}
      className="relative z-10 mt-0 w-full overflow-x-clip border-y border-[color:var(--section-border,var(--color-hairline))] py-6 sm:py-10 lg:py-14 xl:py-16"
    >
      <div
        style={{
          paddingLeft: 'clamp(10px, 2.6vw, 48px)',
          paddingRight: 'clamp(10px, 2.6vw, 48px)',
          gap: 'clamp(10px, 2.2vw, 38px)',
        }}
        className="relative z-10 mx-auto flex w-full max-w-[1480px] flex-row items-stretch"
      >
        {/* LEFT ANCHOR COLUMN: Always-visible Dark Rounded Promo Card */}
        <div
          style={{
            width: 'clamp(112px, 30vw, 390px)',
            minHeight: 'clamp(290px, 44vw, 560px)',
          }}
          className="relative shrink-0 self-stretch"
        >
          <div
            className={`relative h-full w-full overflow-hidden bg-[#002235] shadow-[0_14px_38px_rgba(0,48,73,0.12)] ${promoCardRadius}`}
          >
            <img
              src={sideImageUrl}
              alt={heading}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-center transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03]"
            />
            {/* Deep-navy bottom vignette */}
            <div
              aria-hidden="true"
              style={{
                background:
                  'linear-gradient(to top, rgba(0, 28, 46, 0.90) 0%, rgba(0, 28, 46, 0.48) 46%, rgba(0, 28, 46, 0.08) 78%, transparent 100%)',
              }}
              className="pointer-events-none absolute inset-0"
            />
            <div
              style={{
                padding: 'clamp(10px, 2.1vw, 32px)',
              }}
              className="absolute inset-x-0 bottom-0"
            >
              <p
                style={{ fontSize: 'clamp(7.5px, 0.8vw, 11px)' }}
                className="font-sans font-medium uppercase leading-snug tracking-[0.12em] text-white/82 sm:tracking-[0.16em]"
              >
                {eyebrow} <span aria-hidden="true">&middot;</span> {pieceCountLabel}
              </p>
              <h2
                style={{ fontSize: 'clamp(15px, 3vw, 44px)' }}
                className="mt-1 font-display font-normal uppercase leading-[1.03] tracking-[0.02em] text-white sm:mt-2 sm:tracking-[0.03em]"
              >
                {heading}
              </h2>
              {subtitle && (
                <p
                  style={{ fontSize: 'clamp(9px, 1vw, 13.5px)' }}
                  className="mt-1.5 line-clamp-3 max-w-[300px] font-sans leading-snug text-white/85 sm:mt-2.5 sm:line-clamp-4 sm:leading-relaxed lg:line-clamp-none"
                >
                  {subtitle}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT STAGE: Filter Tabs + Alternating Horizontal Carousel + Bottom Controls */}
        <div
          style={{ containerType: 'inline-size' }}
          className="relative flex min-w-0 flex-1 flex-col justify-between gap-2.5 sm:gap-3.5 lg:gap-4"
        >
          {/* Right-stage background watermark */}
          {showWatermark && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 flex select-none items-center justify-center overflow-hidden"
            >
              <span
                style={{
                  fontSize: 'clamp(2.2rem, 15.5cqw, 11.5rem)',
                  color: 'var(--section-watermark, rgba(0, 48, 73, 0.045))',
                }}
                className="max-w-full whitespace-nowrap px-2 text-center font-display uppercase leading-none tracking-[0.05em]"
              >
                CALLIRO
              </span>
            </div>
          )}

          {/* Top Strip: Single-line Scrollable Category Filter Tabs + Piece Count */}
          {showCategoryTabs && tabs.length > 1 && (
            <div className="relative z-10 flex items-end justify-between gap-3 border-b border-[color:var(--color-hairline)] sm:gap-5">
              <div
                ref={tabListRef}
                role="tablist"
                aria-label="Filter featured pieces by category"
                className="no-scrollbar relative flex min-w-0 flex-1 items-center gap-3.5 overflow-x-auto sm:gap-6 lg:gap-8 xl:gap-10"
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
                      style={{ fontSize: 'clamp(11px, 1.2vw, 16px)' }}
                      className={`inline-flex min-h-[34px] shrink-0 cursor-pointer items-end whitespace-nowrap pb-2 pt-1 font-sans leading-tight tracking-[0.01em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003049]/30 sm:min-h-[42px] sm:pb-3 lg:min-h-[46px] lg:pb-3.5 ${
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
                      : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), width 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease',
                  }}
                  className="pointer-events-none absolute bottom-0 left-0 h-[2.5px] rounded-full bg-[#003049] sm:h-[3px]"
                />
              </div>
              <span className="hidden shrink-0 pb-3 font-sans text-[11px] font-medium uppercase tracking-[0.14em] tabular-nums text-[#003049]/55 sm:inline-flex lg:pb-3.5 lg:text-[12px]">
                {products.length} {products.length === 1 ? 'PIECE' : 'PIECES'}
              </span>
            </div>
          )}

          {/* Middle Area: Unified Smooth Horizontal Alternating-Height Carousel */}
          {loading ? (
            <div
              role="status"
              aria-busy="true"
              className="relative z-10 flex flex-1 items-center gap-3 overflow-hidden py-2 sm:gap-4 lg:gap-7"
            >
              <span className="sr-only">Loading featured pieces…</span>
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  style={{ width: 'clamp(132px, 20vw, 264px)' }}
                  className="shrink-0 rounded-[14px] border border-[var(--color-hairline)] bg-white p-2 sm:p-2.5"
                >
                  <Skeleton
                    rounded="md"
                    className={idx % 2 === 0 ? 'aspect-[4/5] w-full' : 'aspect-square w-full'}
                  />
                  <Skeleton className="mt-2.5 h-3.5 w-3/4" />
                  <div className="mt-2 flex items-center justify-between">
                    <Skeleton className="h-3.5 w-14 sm:w-20" />
                    <Skeleton rounded="md" className="h-6 w-6 sm:h-8 sm:w-8" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="relative z-10 flex min-h-[180px] flex-1 flex-col items-center justify-center px-3 py-10 text-center sm:px-6 sm:py-16">
              <p className="font-display text-lg font-normal text-[#003049] sm:text-2xl">
                Unable to load featured pieces
              </p>
              <p className="mt-1.5 max-w-md font-sans text-xs text-[#003049]/70 sm:text-sm">
                {error}
              </p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className={buttonClasses('primary', 'sm', 'mt-4 cursor-pointer sm:mt-6')}
                >
                  Retry
                </button>
              )}
            </div>
          ) : products.length > 0 ? (
            <div className="relative z-10 min-w-0 flex-1 overflow-hidden">
              <div
                ref={viewportRef}
                className="no-scrollbar flex h-full w-full items-center overflow-x-auto scroll-smooth snap-x snap-mandatory py-2 sm:py-3"
              >
                {layoutStyle === 'editorial_collage' ? (
                  <div
                    key={`collage-tab-${tabKey}`}
                    className="anim-fade-in flex flex-nowrap items-center gap-3 pl-0.5 pr-4 sm:gap-[18px] sm:pr-6 lg:gap-7 lg:pr-10"
                  >
                    {products.map((p, idx) => {
                      const slot = slots[idx % slots.length];
                      const isActive = activeCardId === p.id;
                      const isDimmed = hoverSpotlight && activeCardId !== null && !isActive;
                      return (
                        <div
                          key={p.id}
                          data-carousel-card
                          style={{
                            width: 'clamp(132px, 20vw, 264px)',
                            marginTop: slot.isTall ? '0px' : 'clamp(8px, 1.4vw, 24px)',
                          }}
                          className="shrink-0 snap-start"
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
                            tileRadius={tileRadius}
                            imageFit={imageFit}
                          />
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    key={`classic-tab-${tabKey}`}
                    className="anim-fade-in flex flex-nowrap items-stretch gap-3 pl-0.5 pr-4 sm:gap-[18px] sm:pr-6 lg:gap-6 lg:pr-8"
                  >
                    {products.map((p) => (
                      <div
                        key={p.id}
                        data-carousel-card
                        style={{ width: `clamp(136px, 21vw, ${cardWidthPx}px)` }}
                        className="shrink-0 snap-start"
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
                )}
              </div>
            </div>
          ) : (
            <div className="relative z-10 flex min-h-[180px] flex-1 flex-col items-center justify-center px-3 py-10 text-center sm:px-6 sm:py-16">
              <p className="font-display text-lg font-normal text-[#003049] sm:text-2xl">
                No Published Products Yet
              </p>
            </div>
          )}

          {/* Bottom Controls Bar: Live Scroll Progress + < > Arrows + VIEW ALL JEWELLERY Pill */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pt-1 sm:flex-nowrap sm:gap-3 lg:pt-2">
            <div className="flex min-w-[60px] flex-1 items-center gap-2 sm:gap-3">
              {showProgressBar && products.length > 0 && (
                <div className="h-[2px] min-w-[28px] flex-1 overflow-hidden rounded-full bg-[var(--color-hairline)]">
                  <div
                    style={{
                      transform: `scaleX(${progressBarFill.toFixed(4)})`,
                      transformOrigin: 'left center',
                      transition: reducedMotion ? 'none' : 'transform 160ms ease-out',
                    }}
                    className="h-full w-full bg-[#003049]"
                  />
                </div>
              )}
              {showArrows && products.length > 1 && (
                <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                  <button
                    type="button"
                    onClick={() => stepCarousel(-1)}
                    disabled={!scrollState.canScrollLeft}
                    aria-label="Previous products"
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-[var(--color-hairline)] bg-white text-[#003049] transition-colors hover:border-[#003049] hover:bg-[#003049] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[var(--color-hairline)] disabled:hover:bg-white disabled:hover:text-[#003049] sm:h-7 sm:w-7 lg:h-8 lg:w-8"
                  >
                    <ChevronLeft className="h-3.5 w-3.5 stroke-[1.7] lg:h-4 lg:w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepCarousel(1)}
                    disabled={!scrollState.canScrollRight}
                    aria-label="Next products"
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-[var(--color-hairline)] bg-white text-[#003049] transition-colors hover:border-[#003049] hover:bg-[#003049] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[var(--color-hairline)] disabled:hover:bg-white disabled:hover:text-[#003049] sm:h-7 sm:w-7 lg:h-8 lg:w-8"
                  >
                    <ChevronRight className="h-3.5 w-3.5 stroke-[1.7] lg:h-4 lg:w-4" />
                  </button>
                </div>
              )}
            </div>

            <Link
              href={ctaHref}
              style={{ fontSize: 'clamp(9px, 0.9vw, 12px)' }}
              className={buttonClasses(
                'primary',
                'sm',
                'ml-auto shrink-0 whitespace-nowrap !px-3 !py-1.5 sm:!px-5 sm:!py-2.5 lg:!px-6'
              )}
            >
              {ctaLabel}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
