import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from '@/compat/link';
import { Container } from '@/components/ui/Container';
import type { ThemeSection } from '@/types/theme';

export interface DiamondShapeItem {
  id: string;
  name: string;
  q: string;
  videoUrl: string;
  videoScale?: number;
}

/**
 * ALL 10 uploaded rotating diamond MP4 videos rendered directly as looping <video> elements.
 * - shape-1.mp4 .. shape-10.mp4 live inside frontend/public/videos/shapes/
 * - Per-shape videoScale can be tuned here or inside /admin/theme Content Inspector.
 */
export const DEFAULT_DIAMOND_SHAPES: DiamondShapeItem[] = [
  { id: 'emerald', name: 'EMERALD', q: 'Emerald', videoUrl: '/videos/shapes/shape-7.mp4', videoScale: 1 },
  { id: 'oval', name: 'OVAL', q: 'Oval', videoUrl: '/videos/shapes/shape-9.mp4', videoScale: 1 },
  { id: 'cushion', name: 'CUSHION', q: 'Cushion', videoUrl: '/videos/shapes/shape-6.mp4', videoScale: 1.06 },
  { id: 'round', name: 'ROUND', q: 'Round', videoUrl: '/videos/shapes/shape-10.mp4', videoScale: 1.06 },
  { id: 'princess', name: 'PRINCESS', q: 'Princess', videoUrl: '/videos/shapes/shape-5.mp4', videoScale: 1.14 },
  { id: 'pear', name: 'PEAR', q: 'Pear', videoUrl: '/videos/shapes/shape-8.mp4', videoScale: 1 },
  { id: 'marquise', name: 'MARQUISE', q: 'Marquise', videoUrl: '/videos/shapes/shape-3.mp4', videoScale: 1 },
  { id: 'heart', name: 'HEART', q: 'Heart', videoUrl: '/videos/shapes/shape-1.mp4', videoScale: 1.04 },
  { id: 'asscher', name: 'ASSCHER', q: 'Asscher', videoUrl: '/videos/shapes/shape-2.mp4', videoScale: 1.08 },
  { id: 'radiant', name: 'RADIANT', q: 'Radiant', videoUrl: '/videos/shapes/shape-4.mp4', videoScale: 1 },
];

type ShapeConfigOverride = {
  id?: string;
  name?: string;
  href?: string;
  visible?: boolean;
  videoScale?: number;
};

function getBreakpointLayout(containerWidth: number, desktopTarget: number) {
  // Always exact integer visibleCount & gapPx so every diamond + label fits completely
  if (containerWidth >= 1280) {
    return { visibleCount: desktopTarget, gapPx: 24, isMobile: false };
  }
  if (containerWidth >= 1024) {
    return { visibleCount: Math.min(5, desktopTarget), gapPx: 20, isMobile: false };
  }
  if (containerWidth >= 768) {
    return { visibleCount: 4, gapPx: 16, isMobile: false };
  }
  return { visibleCount: 3, gapPx: 12, isMobile: true };
}

function buildStopIndices(maxStartIndex: number, step: number): number[] {
  if (maxStartIndex <= 0) return [0];
  const stops: number[] = [];
  for (let i = 0; i < maxStartIndex; i += step) {
    stops.push(i);
  }
  if (stops[stops.length - 1] !== maxStartIndex) {
    stops.push(maxStartIndex);
  }
  return stops;
}

export function DiamondShapesSection({
  themeSection,
}: {
  themeSection?: ThemeSection | null;
}) {
  const cfg = (themeSection?.config || {}) as {
    playbackMode?: 'visible' | 'hover';
    blendMode?: 'multiply' | 'normal';
    tileFit?: 'contain' | 'cover';
    sizeScale?: 'compact' | 'balanced' | 'large';
    gridLayout?: 'carousel' | 'grid_5x2' | 'single_row';
    showArrows?: boolean;
    showDots?: boolean;
    showLabels?: boolean;
    loopOnArrows?: boolean;
    visibleShapesDesktop?: number;
    arrowStep?: number;
    shapes?: ShapeConfigOverride[];
  };

  const playbackMode = cfg.playbackMode || 'visible';
  const blendMode = cfg.blendMode || 'multiply';
  const tileFit = cfg.tileFit || 'contain';
  const sizeScale = cfg.sizeScale || 'balanced';
  const gridLayout = cfg.gridLayout || 'carousel';
  const showArrows = cfg.showArrows ?? true;
  const showDots = cfg.showDots ?? true;
  const showLabels = cfg.showLabels ?? true;
  const loopOnArrows = Boolean(cfg.loopOnArrows);
  const arrowStep = Math.max(1, Math.min(4, Math.round(Number(cfg.arrowStep) || 2)));
  // Strictly integer desktop count (4..8, default 6) — never fractional
  const desktopVisibleTarget = Math.max(
    4,
    Math.min(8, Math.round(Number(cfg.visibleShapesDesktop) || 6))
  );

  const heading = themeSection?.heading || 'Shop by Diamond Shape';
  const subtitle =
    themeSection?.body ||
    'Emerald, oval, cushion, round, princess, pear, marquise, heart, asscher & radiant cuts';

  // Merge any per-shape visibility / label / videoScale overrides from Theme Customizer
  const shapes = useMemo(() => {
    const overrides = Array.isArray(cfg.shapes) ? cfg.shapes : null;
    if (!overrides || overrides.length === 0) return DEFAULT_DIAMOND_SHAPES;

    const byKey = new Map<string, ShapeConfigOverride>();
    overrides.forEach((o) => {
      if (o.id) byKey.set(o.id.toLowerCase(), o);
      if (o.name) byKey.set(o.name.toLowerCase(), o);
    });

    const merged = DEFAULT_DIAMOND_SHAPES.map((base) => {
      const ov = byKey.get(base.id.toLowerCase()) || byKey.get(base.name.toLowerCase());
      if (!ov) return { ...base, visible: true };
      return {
        ...base,
        name: ov.name ? ov.name.toUpperCase() : base.name,
        videoScale:
          typeof ov.videoScale === 'number' && Number.isFinite(ov.videoScale) && ov.videoScale > 0
            ? ov.videoScale
            : base.videoScale,
        visible: ov.visible !== false,
      };
    }).filter((s) => s.visible !== false);

    return merged.length > 0 ? merged : DEFAULT_DIAMOND_SHAPES;
  }, [cfg.shapes]);

  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());
  const rafRef = useRef<number | null>(null);
  const startIndexRef = useRef<number>(0);

  const [nearViewport, setNearViewport] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  const [layout, setLayout] = useState(() =>
    getBreakpointLayout(
      typeof window !== 'undefined' ? window.innerWidth : 1440,
      desktopVisibleTarget
    )
  );
  const [startIndex, setStartIndex] = useState(0);

  const visibleCount = Math.min(shapes.length, layout.visibleCount);
  const maxStartIndex = Math.max(0, shapes.length - visibleCount);
  const effectiveStep = layout.isMobile ? 1 : arrowStep;
  const stopIndices = useMemo(
    () => buildStopIndices(maxStartIndex, effectiveStep),
    [maxStartIndex, effectiveStep]
  );

  useEffect(() => {
    startIndexRef.current = startIndex;
  }, [startIndex]);

  // Respect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Generous IntersectionObserver: play when near/in viewport, pause only when far off-screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || playbackMode === 'hover') return;

    const observer = new IntersectionObserver(
      (entries) => {
        setNearViewport(Boolean(entries[0]?.isIntersecting));
      },
      { rootMargin: '400px 0px', threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [playbackMode]);

  // Ensure all 10 videos call play() in auto-play mode (unless reduced motion is active)
  useEffect(() => {
    if (playbackMode === 'hover' || reducedMotion) {
      videoRefs.current.forEach((v) => v.pause());
      return;
    }

    if (nearViewport) {
      videoRefs.current.forEach((v) => {
        v.muted = true;
        v.play().catch(() => {});
      });
    } else {
      videoRefs.current.forEach((v) => v.pause());
    }
  }, [nearViewport, playbackMode, reducedMotion, shapes]);

  // Compute exact scrollLeft for a whole-tile startIndex from live track metrics
  const getScrollLeftForIndex = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track) return 0;
      const clamped = Math.max(0, Math.min(maxStartIndex, index));
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      if (clamped >= maxStartIndex) return maxScroll;
      const firstChild = track.children[clamped] as HTMLElement | undefined;
      if (!firstChild) return 0;
      return Math.min(maxScroll, Math.max(0, firstChild.offsetLeft - track.offsetLeft));
    },
    [maxStartIndex]
  );

  // Measure breakpoint from actual viewport/section width & re-snap cleanly to whole tile on resize
  useEffect(() => {
    if (gridLayout !== 'carousel') return;
    const section = sectionRef.current;
    if (!section) return;

    const syncLayout = () => {
      const width = section.getBoundingClientRect().width || window.innerWidth;
      const next = getBreakpointLayout(width, desktopVisibleTarget);
      setLayout((prev) =>
        prev.visibleCount === next.visibleCount &&
        prev.gapPx === next.gapPx &&
        prev.isMobile === next.isMobile
          ? prev
          : next
      );

      // Re-snap cleanly after layout recalculation so no tile is ever left half-clipped
      window.requestAnimationFrame(() => {
        const track = trackRef.current;
        if (!track) return;
        const nextMax = Math.max(0, shapes.length - Math.min(shapes.length, next.visibleCount));
        const clamped = Math.min(startIndexRef.current, nextMax);
        setStartIndex(clamped);
        const child = track.children[clamped] as HTMLElement | undefined;
        if (child) {
          track.scrollTo({
            left: Math.min(
              Math.max(0, track.scrollWidth - track.clientWidth),
              Math.max(0, child.offsetLeft - track.offsetLeft)
            ),
            behavior: 'auto',
          });
        }
      });
    };

    syncLayout();
    const ro = new ResizeObserver(syncLayout);
    ro.observe(section);
    window.addEventListener('resize', syncLayout);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncLayout);
    };
  }, [desktopVisibleTarget, gridLayout, shapes.length]);

  // Keep startIndex synced when user swipes or scrolls manually
  useEffect(() => {
    if (gridLayout !== 'carousel') return;
    const track = trackRef.current;
    if (!track) return;

    const onScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        if (!track || maxStartIndex <= 0) {
          setStartIndex(0);
          return;
        }
        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
        if (maxScroll <= 2) {
          setStartIndex(0);
          return;
        }
        // Find the whole-tile child whose offsetLeft is closest to current scrollLeft
        const current = track.scrollLeft;
        let closest = 0;
        let bestDist = Infinity;
        for (let i = 0; i <= maxStartIndex; i += 1) {
          const child = track.children[i] as HTMLElement | undefined;
          const pos = child ? child.offsetLeft - track.offsetLeft : 0;
          const dist = Math.abs(pos - current);
          if (dist < bestDist) {
            bestDist = dist;
            closest = i;
          }
        }
        if (current >= maxScroll - 2) closest = maxStartIndex;
        setStartIndex(closest);
      });
    };

    track.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      track.removeEventListener('scroll', onScroll);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [gridLayout, maxStartIndex]);

  const scrollToIndex = (targetIdx: number) => {
    const track = trackRef.current;
    if (!track) return;
    const clamped = Math.max(0, Math.min(maxStartIndex, targetIdx));
    setStartIndex(clamped);
    track.scrollTo({
      left: getScrollLeftForIndex(clamped),
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const scrollByDirection = (direction: -1 | 1) => {
    if (direction === -1) {
      if (startIndex <= 0) {
        if (loopOnArrows) scrollToIndex(maxStartIndex);
        return;
      }
      scrollToIndex(Math.max(0, startIndex - effectiveStep));
    } else {
      if (startIndex >= maxStartIndex) {
        if (loopOnArrows) scrollToIndex(0);
        return;
      }
      scrollToIndex(Math.min(maxStartIndex, startIndex + effectiveStep));
    }
  };

  const handleTrackKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (gridLayout !== 'carousel') return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollByDirection(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollByDirection(1);
    }
  };

  // Active pagination dot = stopIndex closest to current startIndex
  const activeDot = useMemo(() => {
    let bestIdx = 0;
    let bestDist = Infinity;
    stopIndices.forEach((si, idx) => {
      const dist = Math.abs(si - startIndex);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, [startIndex, stopIndices]);

  const atStart = startIndex <= 0;
  const atEnd = startIndex >= maxStartIndex;
  const hasOverflow = maxStartIndex > 0;

  const sizeClass =
    sizeScale === 'compact'
      ? 'max-w-[96px] sm:max-w-[112px]'
      : sizeScale === 'large'
        ? 'max-w-[150px] sm:max-w-[172px]'
        : 'max-w-[126px] sm:max-w-[144px]';

  const desktopGridClass =
    gridLayout === 'single_row'
      ? 'lg:grid-cols-10 lg:gap-x-3'
      : 'lg:grid-cols-5 lg:gap-x-8 lg:gap-y-10';

  const renderArrowButton = (direction: -1 | 1, compact = false) => {
    const isPrev = direction === -1;
    const isDisabled = !loopOnArrows && (isPrev ? atStart : atEnd);
    return (
      <button
        type="button"
        aria-label={isPrev ? 'Previous diamond shapes' : 'Next diamond shapes'}
        aria-disabled={isDisabled}
        disabled={isDisabled}
        onClick={() => scrollByDirection(direction)}
        style={{
          backgroundColor: 'color-mix(in srgb, var(--color-secondary) 94%, transparent)',
          borderColor: 'color-mix(in srgb, var(--color-primary) 18%, transparent)',
          boxShadow: '0 6px 18px color-mix(in srgb, var(--color-primary) 12%, transparent)',
        }}
        className={`flex shrink-0 items-center justify-center rounded-full border text-[var(--color-primary)] transition-colors duration-300 hover:!border-[var(--color-primary)] hover:!bg-[var(--color-primary)] hover:!text-[var(--color-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
          compact ? 'h-8 w-8' : 'h-10 w-10 md:h-11 md:w-11'
        } ${
          isDisabled
            ? 'pointer-events-none cursor-not-allowed opacity-35'
            : 'cursor-pointer opacity-100'
        }`}
      >
        {isPrev ? (
          <ChevronLeft className={compact ? 'h-4 w-4' : 'h-5 w-5'} strokeWidth={1.75} />
        ) : (
          <ChevronRight className={compact ? 'h-4 w-4' : 'h-5 w-5'} strokeWidth={1.75} />
        )}
      </button>
    );
  };

  const renderShapeTile = (s: DiamondShapeItem, isCarousel: boolean) => {
    const videoScale = s.videoScale && s.videoScale !== 1 ? s.videoScale : 1;

    return (
      <div
        key={s.id}
        style={
          isCarousel
            ? {
                width: `calc((100% - ${(visibleCount - 1) * layout.gapPx}px) / ${visibleCount})`,
                flexShrink: 0,
              }
            : undefined
        }
        className={
          isCarousel
            ? 'box-border flex shrink-0 snap-start flex-col items-center justify-end px-1'
            : 'flex w-[34vw] shrink-0 snap-start flex-col items-center justify-end sm:w-auto'
        }
      >
        <Link
          href={`/jewelry?shape=${encodeURIComponent(s.q)}`}
          data-block-id={`shape-${s.id}`}
          data-block-label={s.name}
          onMouseEnter={() => {
            if (playbackMode === 'hover' && !reducedMotion) {
              videoRefs.current.get(s.id)?.play().catch(() => {});
            }
          }}
          onMouseLeave={() => {
            if (playbackMode === 'hover') {
              const vid = videoRefs.current.get(s.id);
              if (vid) {
                vid.pause();
                vid.currentTime = 0;
              }
            }
          }}
          className="group flex w-full flex-col items-center gap-3 text-center focus-visible:outline-none"
        >
          {/* Outer wrapper carries mix-blend-multiply (no transform here -> zero white box on hover!) */}
          <div
            className={`flex aspect-square w-full items-center justify-center overflow-hidden ${
              isCarousel ? '' : sizeClass
            } ${blendMode === 'multiply' ? 'mix-blend-multiply' : ''}`}
          >
            <video
              ref={(el) => {
                if (el) videoRefs.current.set(s.id, el);
                else videoRefs.current.delete(s.id);
              }}
              src={s.videoUrl}
              muted
              loop
              playsInline
              autoPlay={playbackMode !== 'hover' && !reducedMotion}
              preload="metadata"
              disablePictureInPicture
              aria-label={`${s.name} cut diamond`}
              onLoadedData={(e) => {
                if (playbackMode !== 'hover' && nearViewport && !reducedMotion) {
                  e.currentTarget.play().catch(() => {});
                }
              }}
              style={
                videoScale !== 1
                  ? ({ '--shape-scale': videoScale } as React.CSSProperties)
                  : undefined
              }
              className={`pointer-events-none h-full w-full transition-transform duration-500 ease-out [transform:scale(var(--shape-scale,1))] group-hover:[transform:translateY(-4px)_scale(calc(var(--shape-scale,1)*1.06))] ${
                tileFit === 'cover' ? 'object-cover' : 'object-contain'
              }`}
            />
          </div>
          {showLabels && (
            <span className="whitespace-nowrap border-b border-transparent pb-0.5 font-sans text-[10.5px] font-semibold uppercase leading-none tracking-[0.1em] text-[var(--color-primary)] transition-colors duration-300 group-hover:border-[var(--color-primary)] sm:text-[11px] sm:tracking-[0.14em]">
              {s.name}
            </span>
          )}
        </Link>
      </div>
    );
  };

  return (
    <section
      ref={sectionRef}
      data-section-id={themeSection?.id || 'sec-shapes'}
      data-section-type="diamond_shapes"
      data-section-label="Diamond Shapes & Cuts"
      className="overflow-x-clip bg-[var(--color-secondary)] py-14 sm:py-16"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 md:px-10">
        <div className="mb-9 text-center sm:mb-11">
          <h2 className="font-display text-[30px] font-normal leading-tight tracking-[-0.01em] text-[var(--color-primary-ink)] sm:text-[38px]">
            {heading}
          </h2>
          <p className="mt-2 font-sans text-sm text-[var(--color-primary-muted)]">{subtitle}</p>
        </div>
      </div>

      {gridLayout === 'carousel' ? (
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 md:px-10">
          {/* Dedicated 3-Part Gutter Layout: [Left Arrow] [Clipped Viewport] [Right Arrow] */}
          <div
            className="grid grid-cols-[minmax(0,1fr)] items-center gap-2 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-4"
            onKeyDown={handleTrackKeyDown}
          >
            {/* Desktop/Tablet Left Gutter Arrow */}
            {!layout.isMobile && showArrows && hasOverflow && (
              <div style={{ marginBottom: showLabels ? '28px' : '0px' }}>
                {renderArrowButton(-1)}
              </div>
            )}

            {/* Clipped Viewport displaying exact integer number of complete shapes */}
            <div className="min-w-0 overflow-hidden">
              <div
                ref={trackRef}
                role="region"
                aria-label="Diamond shapes carousel"
                tabIndex={0}
                style={{ gap: `${layout.gapPx}px` }}
                className="no-scrollbar flex flex-nowrap items-end overflow-x-auto scroll-smooth snap-x snap-mandatory py-2 focus-visible:outline-none"
              >
                {shapes.map((s) => renderShapeTile(s, true))}
              </div>
            </div>

            {/* Desktop/Tablet Right Gutter Arrow */}
            {!layout.isMobile && showArrows && hasOverflow && (
              <div style={{ marginBottom: showLabels ? '28px' : '0px' }}>
                {renderArrowButton(1)}
              </div>
            )}
          </div>

          {/* Bottom Centered Expanding-Pill Pagination Dots (with compact inline arrows on mobile) */}
          {hasOverflow && (showDots || (layout.isMobile && showArrows)) && (
            <div className="mt-8 flex items-center justify-center gap-4">
              {layout.isMobile && showArrows && renderArrowButton(-1, true)}

              {showDots && stopIndices.length > 1 && (
                <div
                  className="flex items-center justify-center gap-2"
                  role="tablist"
                  aria-label="Diamond shapes pagination"
                >
                  {stopIndices.map((stopIdx, idx) => {
                    const isActive = idx === activeDot;
                    return (
                      <button
                        key={stopIdx}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`View diamond shapes page ${idx + 1} of ${stopIndices.length}`}
                        onClick={() => scrollToIndex(stopIdx)}
                        style={{
                          backgroundColor: isActive
                            ? 'var(--color-primary)'
                            : 'color-mix(in srgb, var(--color-primary) 20%, transparent)',
                          transition:
                            'width 300ms cubic-bezier(0.22, 1, 0.36, 1), background-color 300ms ease',
                        }}
                        className={`h-2 cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 ${
                          isActive ? 'w-7' : 'w-2 hover:opacity-80'
                        }`}
                      />
                    );
                  })}
                </div>
              )}

              {layout.isMobile && showArrows && renderArrowButton(1, true)}
            </div>
          )}
        </div>
      ) : (
        <Container className={gridLayout === 'single_row' ? 'max-w-[1480px]' : 'max-w-[1200px]'}>
          <div
            className={`no-scrollbar flex gap-5 overflow-x-auto snap-x snap-mandatory pb-2 sm:grid sm:grid-cols-5 sm:gap-x-4 sm:gap-y-8 sm:overflow-visible ${desktopGridClass}`}
          >
            {shapes.map((s) => renderShapeTile(s, false))}
          </div>
        </Container>
      )}
    </section>
  );
}
