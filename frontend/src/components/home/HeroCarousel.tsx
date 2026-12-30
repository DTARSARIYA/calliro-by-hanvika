import { useEffect, useRef, useState } from 'react';
import Link from '@/compat/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { buttonClasses } from '@/components/ui/Button';
import { isVideoMedia } from '@/components/ui/MediaRenderer';
import { Skeleton } from '@/components/ui/Skeleton';
import { resolveMediaUrl } from '@/lib/api';
import type { HeroSlide, SectionAdvancedSettings, SectionStyleSettings } from '@/types/theme';

export interface CmsHeroInput {
  id: number;
  sectionType: string;
  title: string | null;
  subtitle: string | null;
  mediaUrl?: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  config?: { pureImage?: boolean } | null;
}

interface InternalSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  desktopImage: string | null;
  mobileImage: string | null;
  textAlign: 'left' | 'center' | 'right';
  overlayOpacity: number;
  textColor: 'light' | 'dark';
}

const REMOVED_HERO_IMAGE_PATTERN = /hero-plain-gold\.jpg/i;

function isSafeHeroMedia(url?: string | null): url is string {
  return Boolean(url && !REMOVED_HERO_IMAGE_PATTERN.test(url));
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(24, 18, 16, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return `rgba(24, 18, 16, ${alpha})`;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function HeroCarousel({
  cmsHeroes = [],
  themeSlides,
  autoplay = true,
  intervalSeconds = 6,
  activeSlideIndex,
  sectionStyle,
  sectionAdvanced,
  loading = false,
}: {
  cmsHeroes?: CmsHeroInput[];
  themeSlides?: HeroSlide[];
  autoplay?: boolean;
  intervalSeconds?: number;
  activeSlideIndex?: number;
  sectionStyle?: SectionStyleSettings;
  sectionAdvanced?: SectionAdvancedSettings;
  loading?: boolean;
}) {
  const fromTheme: InternalSlide[] = (themeSlides || []).map((s) => ({
    id: s.id,
    eyebrow: s.eyebrow || '',
    title: s.heading || '',
    subtitle: s.body || '',
    ctaLabel: s.ctaLabel || 'Explore Jewellery',
    ctaHref: s.ctaHref || '/jewelry',
    secondaryLabel: s.secondaryLabel || '',
    secondaryHref: s.secondaryHref || '/appointments',
    desktopImage: isSafeHeroMedia(s.desktopImage) ? resolveMediaUrl(s.desktopImage) : null,
    mobileImage: isSafeHeroMedia(s.mobileImage)
      ? resolveMediaUrl(s.mobileImage)
      : isSafeHeroMedia(s.desktopImage)
        ? resolveMediaUrl(s.desktopImage)
        : null,
    textAlign: s.textAlign || 'left',
    overlayOpacity: typeof s.overlayOpacity === 'number' ? s.overlayOpacity : 55,
    textColor: s.textColor || 'light',
  }));

  const fromCms: InternalSlide[] = cmsHeroes
    .filter((h) => h.sectionType === 'hero' && h.title && isSafeHeroMedia(h.mediaUrl))
    .map((h) => ({
      id: `cms-${h.id}`,
      eyebrow: '',
      title: h.title || '',
      subtitle: h.subtitle || '',
      ctaLabel: h.ctaLabel || 'Explore Jewellery',
      ctaHref: h.ctaHref || '/jewelry',
      secondaryLabel: 'Book a Visit',
      secondaryHref: '/appointments',
      desktopImage: h.mediaUrl ? resolveMediaUrl(h.mediaUrl) : null,
      mobileImage: h.mediaUrl ? resolveMediaUrl(h.mediaUrl) : null,
      textAlign: 'left',
      overlayOpacity: 55,
      textColor: 'light',
    }));

  const slides = fromTheme.length > 0 ? fromTheme : fromCms;

  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (typeof activeSlideIndex === 'number' && activeSlideIndex >= 0 && activeSlideIndex < slides.length) {
      setActive(activeSlideIndex);
    }
  }, [activeSlideIndex, slides.length]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === 'EDITOR_SET_SLIDE' && typeof e.data.index === 'number') {
        const idx = e.data.index;
        if (idx >= 0 && idx < slides.length) {
          setActive(idx);
          setPaused(true);
        }
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [slides.length]);

  function selectSlide(idx: number) {
    setActive(idx);
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'EDITOR_SET_SLIDE', index: idx }, window.location.origin);
    }
  }

  useEffect(() => {
    if (!autoplay || paused || slides.length <= 1) return;
    const ms = Math.max(2000, (intervalSeconds || 6) * 1000);
    const timer = setInterval(() => {
      setActive((i) => (i + 1) % slides.length);
    }, ms);
    return () => clearInterval(timer);
  }, [autoplay, paused, slides.length, intervalSeconds]);

  const [skeletonMounted, setSkeletonMounted] = useState(true);
  const revealTimerRef = useRef<number | null>(null);
  const currentSlide = slides.length > 0 ? slides[active % slides.length] : null;
  const currentIsVideo = Boolean(currentSlide?.desktopImage && isVideoMedia(currentSlide.desktopImage));

  const markVideoReady = () => {
    window.requestAnimationFrame(() => {
      setVideoReady(true);
      if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = window.setTimeout(() => setSkeletonMounted(false), 520);
    });
  };

  // Reset readiness on slide change; immediately mark ready if cached (readyState >= 2)
  useEffect(() => {
    setVideoError(false);
    if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current);
    if (currentIsVideo) {
      if (videoRef.current && videoRef.current.readyState >= 2) {
        setVideoReady(true);
        setSkeletonMounted(false);
      } else {
        setVideoReady(false);
        setSkeletonMounted(true);
      }
    } else {
      setVideoReady(true);
      setSkeletonMounted(false);
    }
    return () => {
      if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current);
    };
  }, [currentSlide?.desktopImage, currentIsVideo]);

  const visibilityClass = `${sectionAdvanced?.hideOnDesktop ? 'lg:hidden' : ''} ${sectionAdvanced?.hideOnMobile ? 'hidden sm:block' : ''}`;

  // While theme/CMS is loading: show Hero Skeleton ONLY (zero old photo flash!)
  if (loading) {
    return (
      <section
        aria-busy="true"
        aria-label="Loading hero showcase"
        className={`relative w-full overflow-hidden border-b border-hairline bg-[#FFFFFF] ${visibilityClass}`}
      >
        <div
          className="relative flex min-h-[340px] w-full flex-col justify-center sm:min-h-[460px] lg:min-h-[520px]"
          style={{
            minHeight: sectionStyle?.minHeightPx ? `${sectionStyle.minHeightPx}px` : undefined,
          }}
        >
          <Skeleton rounded="none" className="absolute inset-0 h-full w-full" />
        </div>
      </section>
    );
  }

  // Graceful brand-consistent fallback when API is unreachable or returns zero slides
  if (!currentSlide) {
    return (
      <section
        aria-label="Calliro by Hanvika hero showcase"
        className={`relative w-full overflow-hidden border-b border-hairline bg-[#003049] ${visibilityClass}`}
        style={{
          backgroundColor: sectionStyle?.backgroundColor || '#003049',
        }}
      >
        <Container
          className="relative z-10 flex min-h-[340px] flex-col justify-center py-16 sm:min-h-[460px] sm:py-20 lg:min-h-[520px]"
          style={{
            minHeight: sectionStyle?.minHeightPx ? `${sectionStyle.minHeightPx}px` : undefined,
          }}
        >
          <div className="flex max-w-2xl flex-col items-start text-left">
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-[#FFFFFF]/75">
              Calliro by Hanvika
            </p>
            <h1 className="font-display text-4xl font-normal leading-[1.08] text-[#FFFFFF] sm:text-5xl lg:text-6xl">
              Lab-Grown Diamond Fine Jewellery
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#FFFFFF]/80 sm:text-base">
              Timeless silhouettes crafted with certified lab-grown diamonds, transparent INR pricing, and private consultations.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/jewelry" className={buttonClasses('ivory', 'lg', 'hover:border-white')}>
                Explore Jewellery
              </Link>
              <Link href="/appointments" className={buttonClasses('ivory-outline', 'lg')}>
                Book a Visit
              </Link>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  const slide = currentSlide;
  const isLightText = slide.textColor !== 'dark';
  const alignClasses =
    slide.textAlign === 'center'
      ? 'mx-auto items-center text-center'
      : slide.textAlign === 'right'
        ? 'ml-auto items-end text-right'
        : 'items-start text-left';

  const rawSlide = themeSlides?.[active % slides.length];
  const overlayColorHex = rawSlide?.overlayColor || (isLightText ? '#181210' : '#FFFFFF');
  const focalPoint = rawSlide?.focalPoint || sectionStyle?.focalPoint || 'top';

  return (
    <section
      className={`group relative w-full overflow-hidden border-b border-hairline bg-[#003049] ${visibilityClass}`}
      style={{
        backgroundColor: sectionStyle?.backgroundColor || undefined,
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {slide.desktopImage && (
        <>
          {currentIsVideo ? (
            <>
              {/* Hero Skeleton cross-fades smoothly out once the first video frame is painted */}
              {skeletonMounted && !videoError && (
                <Skeleton
                  rounded="none"
                  className={`pointer-events-none absolute inset-0 z-[1] h-full w-full transition-opacity duration-[460ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    videoReady ? 'opacity-0' : 'opacity-100'
                  }`}
                />
              )}
              {videoError ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  style={{
                    background: 'linear-gradient(135deg, #003049 0%, #002235 60%, #001826 100%)',
                  }}
                />
              ) : (
                <video
                  ref={videoRef}
                  key={slide.desktopImage}
                  src={slide.desktopImage}
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="metadata"
                  onLoadedData={markVideoReady}
                  onCanPlay={markVideoReady}
                  onError={() => {
                    setVideoError(true);
                    setSkeletonMounted(false);
                  }}
                  style={{
                    objectPosition: focalPoint,
                    objectFit: sectionStyle?.imageFit || 'cover',
                    opacity: videoReady ? 1 : 0,
                    transform: videoReady ? 'scale(1)' : 'scale(1.015)',
                    transition:
                      'opacity 550ms cubic-bezier(0.22, 1, 0.36, 1), transform 550ms cubic-bezier(0.22, 1, 0.36, 1)',
                    willChange: 'opacity, transform',
                  }}
                  className="pointer-events-none absolute inset-0 h-full w-full"
                />
              )}
            </>
          ) : (
            <picture>
              {slide.mobileImage && !isVideoMedia(slide.mobileImage) && (
                <source media="(max-width: 639px)" srcSet={slide.mobileImage} />
              )}
              <img
                key={slide.desktopImage}
                src={slide.desktopImage}
                alt={slide.title}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                style={{ objectPosition: focalPoint, objectFit: sectionStyle?.imageFit || 'cover' }}
                className="animate-ken-burns pointer-events-none absolute inset-0 h-full w-full"
              />
            </picture>
          )}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundColor: hexToRgba(
                overlayColorHex,
                Math.min(0.85, Math.max(0, slide.overlayOpacity / 100))
              ),
            }}
          />
        </>
      )}

      <Container
        className="relative z-10 flex min-h-[340px] flex-col justify-center py-16 sm:min-h-[460px] sm:py-20 lg:min-h-[520px]"
        style={{
          minHeight: sectionStyle?.minHeightPx ? `${sectionStyle.minHeightPx}px` : undefined,
          paddingTop: sectionStyle?.paddingTopPx !== undefined ? `${sectionStyle.paddingTopPx}px` : undefined,
          paddingBottom: sectionStyle?.paddingBottomPx !== undefined ? `${sectionStyle.paddingBottomPx}px` : undefined,
        }}
      >
        <div key={`${slide.id}-${active}`} className={`flex max-w-2xl flex-col ${alignClasses}`}>
          {slide.eyebrow && (
            <p
              className={`animate-fade-up mb-3 text-[11px] font-medium uppercase tracking-[0.12em] ${
                isLightText ? 'text-[#E8D6B3]' : 'text-heritage'
              }`}
              style={{ color: sectionStyle?.eyebrowColor || undefined }}
            >
              {slide.eyebrow}
            </p>
          )}
          <h1
            className={`animate-fade-up-delay-1 font-display text-4xl font-normal leading-[1.08] sm:text-5xl lg:text-6xl ${
              isLightText ? 'text-ivory' : 'text-ink'
            }`}
            style={{
              color: sectionStyle?.headingColor || undefined,
              fontSize: sectionStyle?.headingSizePx ? `${sectionStyle.headingSizePx}px` : undefined,
            }}
          >
            {slide.title}
          </h1>
          {slide.subtitle && (
            <p
              className={`animate-fade-up-delay-2 mt-5 max-w-lg text-sm leading-relaxed sm:text-base ${
                isLightText ? 'text-ivory/85' : 'text-stone'
              }`}
              style={{
                color: sectionStyle?.bodyColor || undefined,
                fontSize: sectionStyle?.bodySizePx ? `${sectionStyle.bodySizePx}px` : undefined,
              }}
            >
              {slide.subtitle}
            </p>
          )}
          <div
            className={`animate-fade-up-delay-3 mt-8 flex flex-wrap gap-3 ${
              slide.textAlign === 'center'
                ? 'justify-center'
                : slide.textAlign === 'right'
                  ? 'justify-end'
                  : 'justify-start'
            }`}
          >
            {slide.ctaLabel && (
              <Link
                href={slide.ctaHref || '/jewelry'}
                className={buttonClasses(isLightText ? 'ivory' : 'primary', 'lg', 'hover:border-white')}
              >
                {slide.ctaLabel}
              </Link>
            )}
            {slide.secondaryLabel && (
              <Link
                href={slide.secondaryHref || '/appointments'}
                className={buttonClasses(isLightText ? 'ivory-outline' : 'outline', 'lg')}
              >
                {slide.secondaryLabel}
              </Link>
            )}
          </div>
        </div>
      </Container>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => selectSlide((active - 1 + slides.length) % slides.length)}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 z-20 -translate-x-1 -translate-y-1/2 cursor-pointer p-2 text-ivory/90 opacity-100 transition-all duration-300 hover:text-white focus-visible:opacity-100 focus-visible:outline-none sm:left-5 sm:opacity-0 sm:group-hover:translate-x-0 sm:group-hover:opacity-100"
          >
            <ChevronLeft className="h-6 w-6 stroke-[1.5]" />
          </button>
          <button
            type="button"
            onClick={() => selectSlide((active + 1) % slides.length)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 z-20 -translate-y-1/2 translate-x-1 cursor-pointer p-2 text-ivory/90 opacity-100 transition-all duration-300 hover:text-white focus-visible:opacity-100 focus-visible:outline-none sm:right-5 sm:opacity-0 sm:group-hover:translate-x-0 sm:group-hover:opacity-100"
          >
            <ChevronRight className="h-6 w-6 stroke-[1.5]" />
          </button>
          <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 gap-2">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => selectSlide(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-1.5 cursor-pointer transition-all ${idx === active ? 'w-7 bg-ivory' : 'w-2 bg-ivory/40'}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
