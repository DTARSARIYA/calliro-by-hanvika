import { useCallback, useEffect, useRef, useState } from 'react';
import Link from '@/compat/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { buttonClasses } from '@/components/ui/Button';
import { ProductCard } from '@/components/catalog/ProductCard';
import type { ProductListItem } from '@/types';
import type { ThemeSection } from '@/types/theme';

/**
 * Centralized Sticky Pinned Horizontal Scroller constants.
 * Adjust runwayMultiplier, cardWidthPx, or stickyHeaderOffsetPx here or via /admin/theme.
 */
export const DEFAULT_PINNED_PRODUCTS_SETTINGS = {
  layoutMode: 'sticky_horizontal' as 'sticky_horizontal' | 'carousel' | 'grid',
  runwayMultiplier: 1.0,
  cardWidthPx: 320,
  stickyHeaderOffsetPx: 112,
  showProgressBar: true,
  showArrows: true,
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
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function PinnedHorizontalProducts({
  products,
  tabs,
  activeTab,
  onTabChange,
  themeSection,
}: PinnedHorizontalProductsProps) {
  const cfg = (themeSection?.config || {}) as Partial<typeof DEFAULT_PINNED_PRODUCTS_SETTINGS> & {
    imageRatio?: 'portrait' | 'square';
    imageFit?: 'cover' | 'contain';
    showCategoryLabel?: boolean;
    showQuickAddBag?: boolean;
  };
  const imageRatio = cfg.imageRatio || 'portrait';
  const imageFit = cfg.imageFit || 'cover';
  const showCategoryLabel = cfg.showCategoryLabel ?? true;
  const showQuickAddBag = cfg.showQuickAddBag ?? true;
  const layoutMode = cfg.layoutMode || DEFAULT_PINNED_PRODUCTS_SETTINGS.layoutMode;
  const runwayMultiplier =
    typeof cfg.runwayMultiplier === 'number'
      ? clamp(cfg.runwayMultiplier, 0.8, 1.6)
      : DEFAULT_PINNED_PRODUCTS_SETTINGS.runwayMultiplier;
  const cardWidthPx =
    typeof cfg.cardWidthPx === 'number'
      ? clamp(cfg.cardWidthPx, 260, 400)
      : DEFAULT_PINNED_PRODUCTS_SETTINGS.cardWidthPx;
  const stickyOffset =
    typeof cfg.stickyHeaderOffsetPx === 'number'
      ? cfg.stickyHeaderOffsetPx
      : DEFAULT_PINNED_PRODUCTS_SETTINGS.stickyHeaderOffsetPx;
  const showProgressBar = cfg.showProgressBar !== false;
  const showArrows = cfg.showArrows !== false;

  const heading = themeSection?.heading || 'Diamond Jewellery';
  const ctaLabel = themeSection?.ctaLabel || 'View All Jewellery';
  const ctaHref = themeSection?.ctaHref || '/jewelry';

  const sectionRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const [isDesktop, setIsDesktop] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [overflowDist, setOverflowDist] = useState(0);
  const [progressState, setProgressState] = useState(0);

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
  }, [measureOverflow, products, cardWidthPx, layoutMode, isDesktop]);

  const shouldActuallyPin = canPin && overflowDist > 24;
  const runwayTravel = shouldActuallyPin ? Math.round(overflowDist * runwayMultiplier) : 0;

  // Silky native sticky scroll-linked horizontal motion (zero wheel hijacking)
  useEffect(() => {
    if (!shouldActuallyPin) {
      if (trackRef.current) trackRef.current.style.transform = 'translate3d(0, 0, 0)';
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
      const pinnedHeight = Math.max(400, window.innerHeight - stickyOffset);
      const maxTravel = Math.max(1, rect.height - pinnedHeight);
      const p = clamp((stickyOffset - rect.top) / maxTravel, 0, 1);

      targetX = p * overflowDist;
      const delta = targetX - currentX;
      currentX = Math.abs(delta) < 0.5 ? targetX : currentX + delta * 0.22;

      track.style.transform = `translate3d(-${currentX.toFixed(2)}px, 0, 0)`;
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
  }, [shouldActuallyPin, overflowDist, stickyOffset, runwayTravel]);

  function handleTabClick(slug: string) {
    onTabChange(slug);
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
      const pinnedHeight = Math.max(400, window.innerHeight - stickyOffset);
      const maxTravel = Math.max(1, rect.height - pinnedHeight);
      const stepPx = Math.max(cardWidthPx + 24, maxTravel / Math.max(1, products.length - 1));
      const sectionStart = window.scrollY + rect.top - stickyOffset;
      const nextY = clamp(window.scrollY + dir * stepPx, sectionStart, sectionStart + maxTravel);
      window.scrollTo({ top: nextY, behavior: 'smooth' });
    } else if (viewportRef.current) {
      viewportRef.current.scrollBy({ left: dir * (cardWidthPx + 20), behavior: 'smooth' });
    }
  }

  const headerRow = (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="flex items-center gap-4">
        <h2 className="font-display text-[30px] font-normal tracking-[-0.01em] text-ink sm:text-[36px]">
          {heading}
        </h2>
        {showArrows && products.length > 1 && (
          <div className="hidden items-center gap-1 lg:flex">
            <button
              type="button"
              onClick={() => stepCarousel(-1)}
              aria-label="Previous products"
              className="cursor-pointer rounded-full p-1.5 text-stone transition-colors hover:bg-[#FFFFFF] hover:text-heritage"
            >
              <ChevronLeft className="h-4 w-4 stroke-[1.6]" />
            </button>
            <button
              type="button"
              onClick={() => stepCarousel(1)}
              aria-label="Next products"
              className="cursor-pointer rounded-full p-1.5 text-stone transition-colors hover:bg-[#FFFFFF] hover:text-heritage"
            >
              <ChevronRight className="h-4 w-4 stroke-[1.6]" />
            </button>
          </div>
        )}
      </div>
      <div className="no-scrollbar flex gap-6 overflow-x-auto border-b border-hairline sm:gap-7">
        {tabs.map((t) => (
          <button
            key={t.slug}
            type="button"
            onClick={() => handleTabClick(t.slug)}
            className={`shrink-0 cursor-pointer border-b-2 pb-2.5 text-[14px] font-medium transition-colors sm:text-[15px] ${
              activeTab === t.slug
                ? 'border-heritage text-heritage'
                : 'border-transparent text-stone hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );

  // Standard Grid Mode (selectable in Theme Customizer)
  if (layoutMode === 'grid') {
    return (
      <section
        data-section-id={themeSection?.id || 'sec-featured'}
        data-section-type="featured_products"
        data-section-label="Featured Products"
        className="overflow-x-clip bg-white py-14"
      >
        <Container>
          {headerRow}
          {products.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="border-y border-hairline px-6 py-16 text-center">
              <p className="font-display text-2xl font-normal text-ink">No Published Products Yet</p>
            </div>
          )}
          <div className="mt-8 text-center">
            <Link href={ctaHref} className={buttonClasses('primary', 'lg')}>
              {ctaLabel}
            </Link>
          </div>
        </Container>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      data-section-id={themeSection?.id || 'sec-featured'}
      data-section-type="featured_products"
      data-section-label="Featured Products"
      style={
        shouldActuallyPin
          ? { height: `calc((100vh - ${stickyOffset}px) + ${runwayTravel}px)` }
          : undefined
      }
      className="relative w-full overflow-x-clip bg-white"
    >
      <div
        style={
          shouldActuallyPin
            ? { top: `${stickyOffset}px`, height: `calc(100vh - ${stickyOffset}px)` }
            : undefined
        }
        className={
          shouldActuallyPin
            ? 'sticky flex flex-col justify-center overflow-x-clip py-6'
            : 'py-14'
        }
      >
        <Container className="w-full">
          {headerRow}

          {products.length > 0 ? (
            <div
              ref={viewportRef}
              className={
                shouldActuallyPin
                  ? 'overflow-x-clip py-3'
                  : 'no-scrollbar overflow-x-auto snap-x snap-mandatory py-3'
              }
            >
              <div
                ref={trackRef}
                className={
                  shouldActuallyPin
                    ? 'flex flex-nowrap items-stretch gap-6 will-change-transform pr-6'
                    : 'flex flex-nowrap items-stretch gap-4 lg:gap-6'
                }
              >
                {products.map((p) => (
                  <div
                    key={p.id}
                    data-block-id={`prod-${p.id}`}
                    data-block-label={p.name}
                    style={{
                      width: isDesktop ? `${cardWidthPx}px` : undefined,
                    }}
                    className={`shrink-0 snap-start ${
                      isDesktop ? '' : 'w-[68vw] max-w-[300px] sm:w-[44vw]'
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
          ) : (
            <div className="border-y border-hairline px-6 py-16 text-center">
              <p className="font-display text-2xl font-normal text-ink">No Published Products Yet</p>
              <p className="mt-1.5 text-xs text-stone">
                Genuine products published via the Calliro Admin Panel will automatically appear here.
              </p>
            </div>
          )}

          {/* Subtle Horizontal Scroll Progress Hairline */}
          {showProgressBar && products.length > 0 && (
            <div className="mt-6 h-[2px] w-full overflow-hidden rounded-full bg-[#DBE2E6]">
              <div
                ref={progressBarRef}
                style={{
                  transform: `scaleX(${shouldActuallyPin ? progressState : 1})`,
                  transformOrigin: 'left center',
                }}
                className="h-full w-full bg-[#003049] transition-opacity duration-300"
              />
            </div>
          )}

          <div className="mt-7 text-center">
            <Link href={ctaHref} className={buttonClasses('primary', 'lg')}>
              {ctaLabel}
            </Link>
          </div>
        </Container>
      </div>
    </section>
  );
}
