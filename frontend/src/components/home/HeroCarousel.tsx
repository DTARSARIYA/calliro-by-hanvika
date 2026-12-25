import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { buttonClasses } from '@/components/ui/Button';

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

interface Slide {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  image: string | null;
  pureImage?: boolean;
}

const DEFAULT_SLIDES: Slide[] = [
  {
    eyebrow: '',
    title: 'Plain Gold Designs',
    subtitle: '',
    ctaLabel: 'Explore Jewellery',
    ctaHref: '/jewelry',
    secondaryLabel: '',
    secondaryHref: '',
    image: '/images/calliro/hero-plain-gold.jpg',
    pureImage: true,
  },
  {
    eyebrow: 'New Collection',
    title: 'Lab-Grown Diamond Fine Jewellery',
    subtitle:
      'Fine diamond rings, earrings, necklaces, and heritage pieces priced clearly in INR.',
    ctaLabel: 'Shop Jewellery',
    ctaHref: '/jewelry',
    secondaryLabel: 'Custom Ring Studio',
    secondaryHref: '/custom-ring-builder',
    image: null,
  },
  {
    eyebrow: 'Made to Order',
    title: 'Design Your Own Ring',
    subtitle:
      'Pick your setting, gold purity, diamond shape, carat weight, and ring size to request a quote.',
    ctaLabel: 'Open Ring Studio',
    ctaHref: '/custom-ring-builder',
    secondaryLabel: 'Book a Visit',
    secondaryHref: '/appointments',
    image: null,
  },
];

export function HeroCarousel({ cmsHeroes = [] }: { cmsHeroes?: CmsHeroInput[] }) {
  const dynamicSlides: Slide[] = cmsHeroes
    .filter((h) => h.sectionType === 'hero' && h.title)
    .map((h) => ({
      eyebrow: 'Featured Collection',
      title: h.title || '',
      subtitle: h.subtitle || '',
      ctaLabel: h.ctaLabel || 'Shop Collection',
      ctaHref: h.ctaHref || '/jewelry',
      secondaryLabel: 'Book a Visit',
      secondaryHref: '/appointments',
      image: h.mediaUrl || null,
      pureImage: Boolean(h.config?.pureImage),
    }));

  const slides = dynamicSlides.length > 0 ? dynamicSlides : DEFAULT_SLIDES;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = setInterval(() => {
      setActive((i) => (i + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  const slide = slides[active % slides.length];

  return (
    <section
      className="group relative w-full overflow-hidden border-b border-hairline bg-heritage"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {slide.pureImage && slide.image ? (
        <Link href={slide.ctaHref} className="block w-full">
          <img
            key={slide.image}
            src={slide.image}
            alt={slide.title}
            className="h-[340px] w-full object-cover object-center sm:h-[460px] lg:h-[520px]"
          />
        </Link>
      ) : (
        <>
          {slide.image && (
            <>
              <img
                key={slide.image}
                src={slide.image}
                alt={slide.title}
                className="animate-ken-burns absolute inset-0 h-full w-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-ink/75 via-ink/35 to-transparent" />
            </>
          )}

          <Container className="relative z-10 flex min-h-[340px] flex-col justify-center py-16 sm:min-h-[460px] sm:py-20 lg:min-h-[520px]">
            <div key={active} className="max-w-2xl">
              <p className="animate-fade-up mb-3 text-[11px] font-medium uppercase tracking-[0.12em] text-[#E8D6B3]">
                {slide.eyebrow}
              </p>
              <h1 className="animate-fade-up-delay-1 font-display text-4xl font-normal leading-[1.08] text-ivory sm:text-5xl lg:text-6xl">
                {slide.title}
              </h1>
              <p className="animate-fade-up-delay-2 mt-5 max-w-lg text-sm leading-relaxed text-ivory/85 sm:text-base">
                {slide.subtitle}
              </p>
              <div className="animate-fade-up-delay-3 mt-8 flex flex-wrap gap-3">
                <Link
                  href={slide.ctaHref}
                  className={buttonClasses('ivory', 'lg')}
                >
                  {slide.ctaLabel}
                </Link>
                {slide.secondaryLabel && (
                  <Link
                    href={slide.secondaryHref}
                    className={buttonClasses('ivory-outline', 'lg')}
                  >
                    {slide.secondaryLabel}
                  </Link>
                )}
              </div>
            </div>
          </Container>
        </>
      )}

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => setActive((i) => (i - 1 + slides.length) % slides.length)}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 z-20 -translate-x-1 -translate-y-1/2 cursor-pointer p-2 text-ivory/90 opacity-100 transition-all duration-300 hover:text-white focus-visible:opacity-100 focus-visible:outline-none sm:left-5 sm:opacity-0 sm:group-hover:translate-x-0 sm:group-hover:opacity-100"
          >
            <ChevronLeft className="h-6 w-6 stroke-[1.5]" />
          </button>
          <button
            type="button"
            onClick={() => setActive((i) => (i + 1) % slides.length)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 z-20 -translate-y-1/2 translate-x-1 cursor-pointer p-2 text-ivory/90 opacity-100 transition-all duration-300 hover:text-white focus-visible:opacity-100 focus-visible:outline-none sm:right-5 sm:opacity-0 sm:group-hover:translate-x-0 sm:group-hover:opacity-100"
          >
            <ChevronRight className="h-6 w-6 stroke-[1.5]" />
          </button>
          <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 gap-2">
            {slides.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                onClick={() => setActive(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-1.5 transition-all ${idx === active ? 'w-7 bg-ivory' : 'w-2 bg-ivory/40'}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
