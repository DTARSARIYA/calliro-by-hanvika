import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { buttonClasses } from '@/components/ui/Button';
import { isVideoMedia, MediaRenderer } from '@/components/ui/MediaRenderer';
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

const FALLBACK_SLIDES: InternalSlide[] = [
  {
    id: 'fallback-1',
    eyebrow: 'Featured Collection',
    title: 'Lab-Grown Diamond Fine Jewellery',
    subtitle:
      'Contemporary everyday luxury and Indian heritage silhouettes with transparent INR pricing and dedicated concierge guidance.',
    ctaLabel: 'Explore Jewellery',
    ctaHref: '/jewelry',
    secondaryLabel: 'Book a Visit',
    secondaryHref: '/appointments',
    desktopImage: '/images/calliro/hero-plain-gold.jpg',
    mobileImage: '/images/calliro/hero-plain-gold.jpg',
    textAlign: 'left',
    overlayOpacity: 55,
    textColor: 'light',
  },
];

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
}: {
  cmsHeroes?: CmsHeroInput[];
  themeSlides?: HeroSlide[];
  autoplay?: boolean;
  intervalSeconds?: number;
  activeSlideIndex?: number;
  sectionStyle?: SectionStyleSettings;
  sectionAdvanced?: SectionAdvancedSettings;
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
    desktopImage: s.desktopImage || null,
    mobileImage: s.mobileImage || s.desktopImage || null,
    textAlign: s.textAlign || 'left',
    overlayOpacity: typeof s.overlayOpacity === 'number' ? s.overlayOpacity : 55,
    textColor: s.textColor || 'light',
  }));

  const fromCms: InternalSlide[] = cmsHeroes
    .filter((h) => h.sectionType === 'hero' && h.title)
    .map((h) => ({
      id: `cms-${h.id}`,
      eyebrow: 'Featured Collection',
      title: h.title || '',
      subtitle: h.subtitle || '',
      ctaLabel: h.ctaLabel || 'Explore Jewellery',
      ctaHref: h.ctaHref || '/jewelry',
      secondaryLabel: 'Book a Visit',
      secondaryHref: '/appointments',
      desktopImage: h.mediaUrl || null,
      mobileImage: h.mediaUrl || null,
      textAlign: 'left',
      overlayOpacity: 55,
      textColor: 'light',
    }));

  const slides =
    fromTheme.length > 0 ? fromTheme : fromCms.length > 0 ? fromCms : FALLBACK_SLIDES;

  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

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

  const slide = slides[active % slides.length];
  const isLightText = slide.textColor !== 'dark';
  const alignClasses =
    slide.textAlign === 'center'
      ? 'mx-auto items-center text-center'
      : slide.textAlign === 'right'
        ? 'ml-auto items-end text-right'
        : 'items-start text-left';

  const rawSlide = themeSlides?.[active % slides.length];
  const overlayColorHex = rawSlide?.overlayColor || (isLightText ? '#181210' : '#FAF7F0');
  const focalPoint = rawSlide?.focalPoint || sectionStyle?.focalPoint || 'top';
  const visibilityClass = `${sectionAdvanced?.hideOnDesktop ? 'lg:hidden' : ''} ${sectionAdvanced?.hideOnMobile ? 'hidden sm:block' : ''}`;

  return (
    <section
      className={`group relative w-full overflow-hidden border-b border-hairline bg-heritage ${visibilityClass}`}
      style={{
        backgroundColor: sectionStyle?.backgroundColor || undefined,
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {slide.desktopImage && (
        <>
          {isVideoMedia(slide.desktopImage) ? (
            <MediaRenderer
              key={slide.desktopImage}
              src={slide.desktopImage}
              alt={slide.title}
              poster={slide.mobileImage && !isVideoMedia(slide.mobileImage) ? slide.mobileImage : null}
              autoPlay
              loop
              muted
              controls={false}
              isDecorative
              className="pointer-events-none absolute inset-0 h-full w-full"
              style={{ objectPosition: focalPoint, objectFit: sectionStyle?.imageFit || 'cover' }}
            />
          ) : (
            <picture>
              {slide.mobileImage && !isVideoMedia(slide.mobileImage) && (
                <source media="(max-width: 639px)" srcSet={slide.mobileImage} />
              )}
              <img
                key={slide.desktopImage}
                src={slide.desktopImage}
                alt={slide.title}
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
                className={buttonClasses(isLightText ? 'ivory' : 'primary', 'lg')}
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
