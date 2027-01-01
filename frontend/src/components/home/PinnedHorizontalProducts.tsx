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
  {
    desktopAspect: 'lg:aspect-[4/5]',
    mobileImgHeight: 'h-[clamp(146px,21svh,215px)] sm:h-[clamp(190px,24svh,250px)]',
    isTall: true,
    floatCls: 'calliro-card-float-a',
    dur: '6.4s',
    delay: '0s',
  },
  {
    desktopAspect: 'lg:aspect-square',
    mobileImgHeight: 'h-[clamp(118px,17svh,176px)] sm:h-[clamp(155px,20svh,205px)]',
    isTall: false,
    floatCls: 'calliro-card-float-b',
    dur: '7.1s',
    delay: '-1.6s',
  },
  {
    desktopAspect: 'lg:aspect-[4/5]',
    mobileImgHeight: 'h-[clamp(146px,21svh,215px)] sm:h-[clamp(190px,24svh,250px)]',
    isTall: true,
    floatCls: 'calliro-card-float-a',
    dur: '5.9s',
    delay: '-0.8s',
  },
  {
    desktopAspect: 'lg:aspect-square',
    mobileImgHeight: 'h-[clamp(118px,17svh,176px)] sm:h-[clamp(155px,20svh,205px)]',
    isTall: false,
    floatCls: 'calliro-card-float-b',
    dur: '7.5s',
    delay: '-2.2s',
  },
  {
    desktopAspect: 'lg:aspect-[4/5]',
    mobileImgHeight: 'h-[clamp(146px,21svh,215px)] sm:h-[clamp(190px,24svh,250px)]',
    isTall: true,
    floatCls: 'calliro-card-float-a',
    dur: '6.7s',
    delay: '-1.2s',
  },
  {
    desktopAspect: 'lg:aspect-square',
    mobileImgHeight: 'h-[clamp(118px,17svh,176px)] sm:h-[clamp(155px,20svh,205px)]',
    isTall: false,
    floatCls: 'calliro-card-float-b',
    dur: '6.1s',
    delay: '-2.9s',
  },
];

const SCATTER_SLOTS_SUBTLE = [
  {
    desktopAspect: 'lg:aspect-[4/5]',
    mobileImgHeight: 'h-[clamp(142px,20svh,205px)] sm:h-[clamp(185px,23svh,240px)]',
    isTall: true,
    floatCls: 'calliro-card-float-a',
    dur: '6.4s',
    delay: '0s',
  },
  {
    desktopAspect: 'lg:aspect-[10/11]',
    mobileImgHeight: 'h-[clamp(126px,18svh,188px)] sm:h-[clamp(165px,21svh,215px)]',
    isTall: false,
    floatCls: 'calliro-card-float-b',
    dur: '7.1s',
    delay: '-1.6s',
  },
];

/** Dynamically measures the fixed/sticky site <header> height via ResizeObserver. */
function useStickyHeaderOffset(fallbackPx: number): number {
  const [offset, setOffset] = useState(fallbackPx);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const findHeader = (): HTMLElement | null => {
      const el = document.querySelector('header');
      if (!el) return null;
      const pos = window.getComputedStyle(el).position;
      return pos === 'fixed' || pos === 'sticky' ? el : null;
    };

    let headerEl = findHeader();

    const measure = () => {
      if (!headerEl || !document.body.contains(headerEl)) {
        headerEl = findHeader();
      }
      if (!headerEl) {
        setOffset(fallbackPx);
        return;
      }
      const next = Math.max(0, Math.round(headerEl.getBoundingClientRect().height));
      if (next > 0) setOffset(next);
    };

    measure();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro && headerEl) ro.observe(headerEl);

    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [fallbackPx]);

  return offset;
}

function ScatteredProductCard({
  product,
  mobileImgHeight,
  desktopAspect,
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
  mobileImgHeight: string;
  desktopAspect: string;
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
  const { cart, addItem, openCartDrawer } = useCart();
  const { isWishlisted, isPending, toggleWishlist, showWishlistToast } = useWishlist();

  const wishlisted = isWishlisted(product.id);
  const wishBusy = isPending(product.id);
  const [adding, setAdding] = useState(false);
  const added = cart.items.some((item) => item.productId === product.id);

  const title = cleanDisplayTitle(product.name);
  const rawImageSrc = product.primaryImage?.url || null;
  const imageSrc = rawImageSrc ? resolveMediaUrl(rawImageSrc) : null;
  const pricePaise = product.displayPricePaise;
  const hasPrice = typeof pricePaise === 'number' && pricePaise > 0;
  const href = `/products/${product.slug}`;
  const isCutout = product.slug === 'vespera-classic-tennis-bracelet';
  const useContain = isCutout || imageFit === 'contain';

  const outerRadius = tileRadius === 'sharp' ? 'rounded-none' : 'rounded-[14px] lg:rounded-[16px]';
  const innerRadius = tileRadius === 'sharp' ? 'rounded-none' : 'rounded-[10px] lg:rounded-[11px]';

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
    if (added) {
      openCartDrawer();
      return;
    }
    const variantId = product.defaultVariant?.id;
    if (!variantId || adding) {
      navigate(href);
      return;
    }
    setAdding(true);
    try {
      await addItem(product.id, variantId, 1);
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
        className={`flex flex-col border border-[var(--color-hairline)] bg-[#FFFFFF] p-2 transition-[transform,box-shadow] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003049]/35 lg:p-2.5 ${outerRadius} ${
          floatCls || ''
        }`}
      >
        {/* Rounded Inner Image Well */}
        <div
          className={`relative w-full overflow-hidden bg-[var(--color-surface-soft)] ${mobileImgHeight} lg:h-auto ${desktopAspect} ${innerRadius}`}
        >
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={product.primaryImage?.altText || title}
              loading="lazy"
              decoding="async"
              className={`h-full w-full transition-transform duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05] ${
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
            className="absolute right-2 top-2 z-10 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#003049]/15 bg-white/92 text-[#003049] backdrop-blur-sm transition-all duration-200 hover:bg-white lg:h-8 lg:w-8 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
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

        {/* Readable Title + INR Price + Quick-Add Bag */}
        <div className="flex flex-1 flex-col px-0.5 pb-0.5 pt-2 sm:px-1 sm:pt-2.5">
          <h3 className="line-clamp-2 font-sans text-[12px] font-semibold leading-snug text-[#000000] transition-colors group-hover:text-[#003049] sm:text-[13px] lg:text-[13.5px]">
            {title}
          </h3>
          <div className="mt-auto flex items-center justify-between gap-2 pt-1.5 sm:pt-2">
            <span className="tabular-nums font-sans text-[12.5px] font-bold leading-none text-[#000000] sm:text-[13.5px] lg:text-[14px]">
              {hasPrice ? formatInrFromPaise(pricePaise) : 'Price on request'}
            </span>
            <button
              type="button"
              onClick={handleQuickAdd}
              disabled={adding}
              aria-label={`Add ${title} to bag`}
              className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border transition-colors duration-200 lg:h-8 lg:w-8 lg:rounded-[9px] ${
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
                <ShoppingBag className="h-3.5 w-3.5 stroke-[1.8] lg:h-4 lg:w-4" />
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
  const runwayMultiplier =
    typeof cfg.runwayMultiplier === 'number'
      ? clamp(cfg.runwayMultiplier, 0.8, 1.6)
      : DEFAULT_PINNED_PRODUCTS_SETTINGS.runwayMultiplier;
  const cardWidthPx =
    typeof cfg.cardWidthPx === 'number'
      ? clamp(cfg.cardWidthPx, 220, 340)
      : DEFAULT_PINNED_PRODUCTS_SETTINGS.cardWidthPx;
  const fallbackStickyOffset =
    typeof cfg.stickyHeaderOffsetPx === 'number'
      ? cfg.stickyHeaderOffsetPx
      : DEFAULT_PINNED_PRODUCTS_SETTINGS.stickyHeaderOffsetPx;
  const showProgressBar = cfg.showProgressBar !== false;
  const showArrows = cfg.showArrows !== false;
  const showCategoryTabs = cfg.showCategoryTabs !== false;
  const tileRadius = cfg.tileRadius || DEFAULT_PINNED_PRODUCTS_SETTINGS.tileRadius;

  const imageRatio = cfg.imageRatio || 'portrait';
  const imageFit = cfg.imageFit || 'cover';
  const showCategoryLabel = cfg.showCategoryLabel ?? true;
  const showQuickAddBag = cfg.showQuickAddBag ?? true;

  const headerOffset = useStickyHeaderOffset(fallbackStickyOffset);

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
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const progressRef = useRef(0);
  const edgeStateRef = useRef({ canLeft: false, canRight: false });

  const [reducedMotion, setReducedMotion] = useState(false);
  const [maxTranslateX, setMaxTranslateX] = useState(0);
  const [edgeState, setEdgeState] = useState({ canLeft: false, canRight: false });
  const [tabKey, setTabKey] = useState(0);
  const [activeCardId, setActiveCardId] = useState<number | null>(null);
  const [tabIndicator, setTabIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const slots = scatterIntensity === 'subtle' ? SCATTER_SLOTS_SUBTLE : SCATTER_SLOTS_BOLD;

  const commitEdgeState = useCallback((canLeft: boolean, canRight: boolean) => {
    const prev = edgeStateRef.current;
    if (prev.canLeft === canLeft && prev.canRight === canRight) return;
    edgeStateRef.current = { canLeft, canRight };
    setEdgeState({ canLeft, canRight });
  }, []);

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

  const canPin = layoutMode === 'sticky_horizontal' && !reducedMotion;

  const measureOverflow = useCallback(() => {
    const vp = viewportRef.current;
    const track = trackRef.current;
    if (!vp || !track) {
      setMaxTranslateX(0);
      return;
    }
    const dist = Math.max(0, Math.round(track.scrollWidth - vp.clientWidth));
    setMaxTranslateX(dist);
  }, []);

  useEffect(() => {
    measureOverflow();
    const vp = viewportRef.current;
    const track = trackRef.current;
    if (!vp || !track) return;

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measureOverflow) : null;
    if (ro) {
      ro.observe(vp);
      ro.observe(track);
    }
    window.addEventListener('resize', measureOverflow, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measureOverflow);
    };
  }, [measureOverflow, products.length, layoutStyle, scatterIntensity, cardWidthPx, tabKey, headerOffset, loading]);

  const shouldPin = canPin && maxTranslateX > 4 && !loading && !error && products.length > 0;
  const runwayTravel = shouldPin ? Math.round(maxTranslateX * runwayMultiplier) : 0;

  // GPU-accelerated vertical-to-horizontal scroll pinning for BOTH mobile & desktop (0 React re-renders/frame)
  useEffect(() => {
    if (!shouldPin) {
      if (trackRef.current) trackRef.current.style.transform = 'translate3d(0, 0, 0)';
      if (progressFillRef.current) progressFillRef.current.style.transform = 'scaleX(1)';
      progressRef.current = 0;

      // Sync arrow edges for non-pinned horizontal scroll fallback
      const vp = viewportRef.current;
      if (!vp) {
        commitEdgeState(false, false);
        return;
      }
      const syncFallback = () => {
        const maxScroll = Math.max(0, vp.scrollWidth - vp.clientWidth);
        const hasOverflow = maxScroll > 4;
        const p = hasOverflow ? clamp(vp.scrollLeft / maxScroll, 0, 1) : 1;
        if (progressFillRef.current) {
          progressFillRef.current.style.transform = `scaleX(${Math.max(0.06, p).toFixed(4)})`;
        }
        commitEdgeState(hasOverflow && vp.scrollLeft > 4, hasOverflow && vp.scrollLeft < maxScroll - 4);
      };
      syncFallback();
      vp.addEventListener('scroll', syncFallback, { passive: true });
      window.addEventListener('resize', syncFallback, { passive: true });
      return () => {
        vp.removeEventListener('scroll', syncFallback);
        window.removeEventListener('resize', syncFallback);
      };
    }

    let rafId = 0;

    const applyFrame = () => {
      rafId = 0;
      const section = sectionRef.current;
      const track = trackRef.current;
      if (!section || !track || runwayTravel <= 0) return;

      const rect = section.getBoundingClientRect();
      const progress = clamp((headerOffset - rect.top) / runwayTravel, 0, 1);
      progressRef.current = progress;

      const tx = progress * maxTranslateX;
      track.style.transform = `translate3d(-${tx.toFixed(2)}px, 0, 0)`;

      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleX(${Math.max(0.06, progress).toFixed(4)})`;
      }

      commitEdgeState(progress > 0.01, progress < 0.99);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(applyFrame);
    };

    applyFrame();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [shouldPin, headerOffset, maxTranslateX, runwayTravel, commitEdgeState]);

  function handleTabClick(slug: string) {
    onTabChange(slug);
    setTabKey((k) => k + 1);
    setActiveCardId(null);
    progressRef.current = 0;
    if (trackRef.current) {
      trackRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
    if (progressFillRef.current) {
      progressFillRef.current.style.transform = 'scaleX(0.06)';
    }
    if (shouldPin && sectionRef.current) {
      const rect = sectionRef.current.getBoundingClientRect();
      if (rect.top < headerOffset - 4) {
        const startY = Math.max(0, window.scrollY + rect.top - headerOffset);
        window.scrollTo({ top: startY, behavior: 'smooth' });
      }
    } else if (viewportRef.current) {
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
    const firstCard = trackRef.current?.querySelector<HTMLElement>('[data-carousel-card]');
    const gapPx = window.innerWidth >= 1024 ? 28 : window.innerWidth >= 640 ? 18 : 14;
    const stepPx = firstCard ? firstCard.offsetWidth + gapPx : 220;

    if (shouldPin && sectionRef.current && runwayTravel > 0 && maxTranslateX > 0) {
      const rect = sectionRef.current.getBoundingClientRect();
      const startY = window.scrollY + rect.top - headerOffset;
      const currentP = progressRef.current;
      const nextP = clamp(currentP + dir * (stepPx / maxTranslateX), 0, 1);
      const targetY = Math.max(0, startY + nextP * runwayTravel);
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    } else if (viewportRef.current) {
      viewportRef.current.scrollBy({ left: dir * stepPx, behavior: reducedMotion ? 'auto' : 'smooth' });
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

  const promoCardRadius = tileRadius === 'sharp' ? 'rounded-none' : 'rounded-2xl lg:rounded-[18px]';
  const showArrowsActive = showArrows && products.length > 1;

  return (
    <section
      ref={sectionRef}
      data-section-id={themeSection?.id || 'sec-featured'}
      data-section-type="featured_products"
      data-section-label="Featured Pieces"
      style={{
        backgroundColor: 'var(--section-bg, color-mix(in srgb, #003049 2.5%, #FFFFFF))',
        ...(shouldPin
          ? { height: `calc((100svh - ${headerOffset}px) + ${runwayTravel}px)` }
          : undefined),
      }}
      className="relative z-10 mt-0 w-full border-y border-[color:var(--section-border,var(--color-hairline))]"
    >
      {/* Sticky Pinned Inner Stage (works on BOTH mobile & desktop) */}
      <div
        style={
          shouldPin
            ? {
                top: `${headerOffset}px`,
                height: `calc(100svh - ${headerOffset}px)`,
              }
            : undefined
        }
        className={
          shouldPin
            ? 'sticky z-10 flex w-full flex-col justify-center overflow-x-clip py-2.5 sm:py-4 lg:py-6'
            : 'relative z-10 flex w-full flex-col justify-center overflow-x-clip py-6 sm:py-10 lg:py-16'
        }
      >
        <div className="relative z-10 mx-auto flex w-full max-w-[1480px] flex-col gap-2.5 px-3 sm:gap-3.5 sm:px-6 lg:flex-row lg:items-center lg:gap-8 lg:px-10 xl:gap-10 xl:px-14">
          {/* TOP BANNER on Mobile/Tablet (<1024px) | LEFT PROMO CARD on Desktop (>=1024px) */}
          <div className="relative w-full shrink-0 lg:w-[30%] xl:w-[31%]">
            <div
              className={`relative h-[clamp(140px,20svh,200px)] w-full overflow-hidden bg-[#002235] shadow-[0_14px_38px_rgba(0,48,73,0.12)] sm:h-[clamp(172px,22svh,235px)] lg:h-[clamp(440px,62svh,590px)] ${promoCardRadius}`}
            >
              <img
                src={sideImageUrl}
                alt={heading}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-center transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03]"
              />
              {/* Smooth dark scrim (left+bottom on mobile banner, bottom vignette on desktop) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(0,28,46,0.90)_0%,rgba(0,28,46,0.52)_52%,rgba(0,28,46,0.16)_100%)] lg:bg-[linear-gradient(to_top,rgba(0,28,46,0.88)_0%,rgba(0,28,46,0.38)_46%,transparent_76%)]"
              />
              <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-5 lg:p-7 xl:p-8">
                <p className="font-sans text-[10px] font-medium uppercase leading-none tracking-[0.16em] text-white/82 sm:text-[11px]">
                  {eyebrow} <span aria-hidden="true">&middot;</span> {pieceCountLabel}
                </p>
                <h2 className="mt-1.5 font-display text-[25px] font-normal uppercase leading-[1.02] tracking-[0.025em] text-white sm:mt-2 sm:text-[32px] lg:text-[38px] xl:text-[44px]">
                  {heading}
                </h2>
                {subtitle && (
                  <p className="mt-1.5 max-w-[96%] font-sans text-[11px] leading-snug text-white/88 sm:mt-2 sm:max-w-[82%] sm:text-[13px] sm:leading-relaxed lg:max-w-[300px] lg:text-[13.5px]">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT / BOTTOM STAGE: Filter Tabs + Alternating Product Track + Bottom Controls */}
          <div
            style={{ containerType: 'inline-size' }}
            className="relative flex min-w-0 flex-1 flex-col justify-between gap-2 sm:gap-3 lg:h-[clamp(440px,62svh,590px)] lg:gap-4"
          >
            {/* Right-stage background watermark */}
            {showWatermark && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 flex select-none items-center justify-center overflow-hidden"
              >
                <span
                  style={{
                    fontSize: 'clamp(2.4rem, 15.5cqw, 11.5rem)',
                    color: 'var(--section-watermark, rgba(0, 48, 73, 0.045))',
                  }}
                  className="max-w-full whitespace-nowrap px-2 text-center font-display uppercase leading-none tracking-[0.05em]"
                >
                  CALLIRO
                </span>
              </div>
            )}

            {/* 1. Filter Tabs Bar + X PIECES count */}
            {showCategoryTabs && tabs.length > 1 && (
              <div className="relative z-10 flex items-end justify-between gap-3 border-b border-[color:var(--color-hairline)] sm:gap-5">
                <div
                  ref={tabListRef}
                  role="tablist"
                  aria-label="Filter featured pieces by category"
                  className="no-scrollbar relative flex min-w-0 flex-1 touch-pan-x items-center gap-4 overflow-x-auto whitespace-nowrap sm:gap-7 lg:gap-8 xl:gap-10"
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
                        className={`inline-flex min-h-[34px] shrink-0 cursor-pointer items-end whitespace-nowrap pb-2 pt-1 font-sans text-[12.5px] leading-tight tracking-[0.01em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003049]/30 sm:min-h-[42px] sm:pb-3 sm:text-[14.5px] lg:min-h-[46px] lg:pb-3.5 lg:text-[16px] ${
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
                <span className="inline-flex shrink-0 pb-2 font-sans text-[10px] font-medium uppercase tracking-[0.12em] tabular-nums text-[#003049]/60 sm:pb-3 sm:text-[11px] lg:pb-3.5 lg:text-[12px]">
                  {products.length} {products.length === 1 ? 'PIECE' : 'PIECES'}
                </span>
              </div>
            )}

            {/* 2. Product Cards Track (translate3d driven by vertical scroll when pinned) */}
            {loading ? (
              <div
                role="status"
                aria-busy="true"
                className="relative z-10 flex flex-1 items-center gap-3.5 overflow-hidden py-1 sm:gap-[18px] lg:gap-7"
              >
                <span className="sr-only">Loading featured pieces…</span>
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="w-[clamp(152px,44vw,210px)] shrink-0 rounded-[14px] border border-[var(--color-hairline)] bg-white p-2 sm:w-[215px] lg:w-[250px] lg:p-2.5"
                  >
                    <Skeleton
                      rounded="md"
                      className={
                        idx % 2 === 0
                          ? 'h-[clamp(146px,21svh,215px)] w-full lg:h-auto lg:aspect-[4/5]'
                          : 'h-[clamp(118px,17svh,176px)] w-full lg:h-auto lg:aspect-square'
                      }
                    />
                    <Skeleton className="mt-2.5 h-3.5 w-3/4" />
                    <div className="mt-2 flex items-center justify-between">
                      <Skeleton className="h-3.5 w-16" />
                      <Skeleton rounded="md" className="h-7 w-7 lg:h-8 lg:w-8" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="relative z-10 flex min-h-[180px] flex-1 flex-col items-center justify-center px-3 py-10 text-center sm:px-6">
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
                    className={buttonClasses('primary', 'sm', 'mt-4 cursor-pointer')}
                  >
                    Retry
                  </button>
                )}
              </div>
            ) : products.length > 0 ? (
              <div
                ref={viewportRef}
                className={
                  shouldPin
                    ? 'relative z-10 min-w-0 flex-1 overflow-x-clip py-1 lg:py-2'
                    : 'no-scrollbar relative z-10 min-w-0 flex-1 overflow-x-auto scroll-smooth snap-x snap-mandatory py-1 lg:py-2'
                }
              >
                <div
                  key={`track-tab-${tabKey}`}
                  ref={trackRef}
                  className={
                    layoutStyle === 'editorial_collage'
                      ? 'anim-fade-in flex h-full w-max flex-nowrap items-center gap-3.5 pl-0.5 pr-4 will-change-transform sm:gap-[18px] sm:pr-6 lg:gap-7 lg:pr-10'
                      : 'anim-fade-in flex h-full w-max flex-nowrap items-stretch gap-3.5 pl-0.5 pr-4 will-change-transform sm:gap-[18px] sm:pr-6 lg:gap-6 lg:pr-8'
                  }
                >
                  {layoutStyle === 'editorial_collage'
                    ? products.map((p, idx) => {
                        const slot = slots[idx % slots.length];
                        const isActive = activeCardId === p.id;
                        const isDimmed = hoverSpotlight && activeCardId !== null && !isActive;
                        return (
                          <div
                            key={p.id}
                            data-carousel-card
                            className={`w-[clamp(152px,44vw,210px)] shrink-0 snap-start sm:w-[215px] md:w-[228px] lg:w-[242px] xl:w-[260px] ${
                              slot.isTall ? 'mt-0' : 'mt-3 sm:mt-4 lg:mt-6'
                            }`}
                          >
                            <ScatteredProductCard
                              product={p}
                              mobileImgHeight={slot.mobileImgHeight}
                              desktopAspect={slot.desktopAspect}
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
                      })
                    : products.map((p) => (
                        <div
                          key={p.id}
                          data-carousel-card
                          style={{ width: `clamp(156px, 46vw, ${cardWidthPx}px)` }}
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
              </div>
            ) : (
              <div className="relative z-10 flex min-h-[180px] flex-1 flex-col items-center justify-center px-3 py-10 text-center">
                <p className="font-display text-lg font-normal text-[#003049] sm:text-2xl">
                  No Published Products Yet
                </p>
              </div>
            )}

            {/* 3. Bottom Controls Bar: Single Row — Progress Rail + < > Arrows + VIEW ALL JEWELLERY Pill */}
            <div className="relative z-10 flex flex-nowrap items-center justify-between gap-2 pt-0.5 sm:gap-3 lg:pt-1">
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                {showProgressBar && products.length > 0 && (
                  <div className="h-[2px] min-w-[28px] flex-1 overflow-hidden rounded-full bg-[var(--color-hairline)]">
                    <div
                      ref={progressFillRef}
                      style={{
                        transform: 'scaleX(0.06)',
                        transformOrigin: 'left center',
                        willChange: 'transform',
                      }}
                      className="h-full w-full bg-[#003049]"
                    />
                  </div>
                )}
                {showArrowsActive && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => stepCarousel(-1)}
                      disabled={!edgeState.canLeft}
                      aria-label="Previous products"
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[var(--color-hairline)] bg-white text-[#003049] transition-colors hover:border-[#003049] hover:bg-[#003049] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[var(--color-hairline)] disabled:hover:bg-white disabled:hover:text-[#003049] lg:h-8 lg:w-8"
                    >
                      <ChevronLeft className="h-3.5 w-3.5 stroke-[1.7] lg:h-4 lg:w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepCarousel(1)}
                      disabled={!edgeState.canRight}
                      aria-label="Next products"
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[var(--color-hairline)] bg-white text-[#003049] transition-colors hover:border-[#003049] hover:bg-[#003049] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[var(--color-hairline)] disabled:hover:bg-white disabled:hover:text-[#003049] lg:h-8 lg:w-8"
                    >
                      <ChevronRight className="h-3.5 w-3.5 stroke-[1.7] lg:h-4 lg:w-4" />
                    </button>
                  </div>
                )}
              </div>

              <Link
                href={ctaHref}
                className={buttonClasses(
                  'primary',
                  'sm',
                  'shrink-0 whitespace-nowrap !min-h-[34px] !px-3 !py-1.5 !text-[9.5px] sm:!min-h-[38px] sm:!px-5 sm:!py-2 sm:!text-[11px] lg:!px-6'
                )}
              >
                {ctaLabel}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
