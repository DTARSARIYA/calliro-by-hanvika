import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { CALLIRO_ASSETS } from '@/lib/assets';

interface Slide {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  image: string;
  alt: string;
}

const SLIDES: Slide[] = [
  {
    eyebrow: 'Calliro by Harvika • Fine Lab-Grown Diamonds',
    title: 'Modern Heritage, Worn Every Day.',
    subtitle:
      'Crafted for contemporary India with luminous lab-grown diamonds, refined silhouettes, and transparent INR pricing.',
    ctaLabel: 'Explore Collection',
    ctaHref: '/jewelry',
    secondaryLabel: 'Custom Ring Studio',
    secondaryHref: '/custom-ring-builder',
    image: CALLIRO_ASSETS.heroEditorial,
    alt: 'Calliro by Harvika fine lab-grown diamond jewelry editorial campaign',
  },
  {
    eyebrow: 'The Heritage Edit',
    title: 'Indian Elegance, Reimagined.',
    subtitle:
      'Delicate everyday luxury and timeless bridal pieces designed to move effortlessly from celebration to daily grace.',
    ctaLabel: 'Shop Necklaces & Sets',
    ctaHref: '/jewelry/necklaces',
    secondaryLabel: 'Book Consultation',
    secondaryHref: '/appointments',
    image: CALLIRO_ASSETS.editorialHeritage,
    alt: 'Modern Indian silk heritage jewelry lifestyle',
  },
  {
    eyebrow: 'Bespoke Atelier',
    title: 'Craft a Ring Uniquely Yours.',
    subtitle:
      'Choose your setting, metal purity, diamond shape, carat weight, and personal engraving with our guided studio.',
    ctaLabel: 'Open Ring Builder',
    ctaHref: '/custom-ring-builder',
    secondaryLabel: 'Take Style Guide',
    secondaryHref: '/style-quiz',
    image: CALLIRO_ASSETS.customStudio,
    alt: 'Calliro bespoke diamond ring atelier tray',
  },
];

export interface CmsHeroInput {
  id: number;
  sectionType: string;
  title: string | null;
  subtitle: string | null;
  mediaUrl?: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
}

export function HeroCarousel({ cmsHeroes = [] }: { cmsHeroes?: CmsHeroInput[] }) {
  const dynamicSlides: Slide[] = cmsHeroes
    .filter((h) => h.sectionType === 'hero' && h.title)
    .map((h) => ({
      eyebrow: 'Calliro by Harvika • Featured',
      title: h.title || '',
      subtitle: h.subtitle || '',
      ctaLabel: h.ctaLabel || 'Explore Collection',
      ctaHref: h.ctaHref || '/jewelry',
      secondaryLabel: 'Book Consultation',
      secondaryHref: '/appointments',
      image: h.mediaUrl || CALLIRO_ASSETS.heroEditorial,
      alt: h.title || 'Calliro by Harvika',
    }));

  const slides = dynamicSlides.length > 0 ? dynamicSlides : SLIDES;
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
      className="relative min-h-[76vh] w-full overflow-hidden bg-heritage sm:min-h-[82vh]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={slide.image}
        src={slide.image}
        alt={slide.alt}
        className="animate-ken-burns absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-ink/75 via-ink/40 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/50 via-transparent to-transparent" />

      <Container className="relative z-10 flex min-h-[76vh] flex-col justify-end py-16 sm:min-h-[82vh] sm:justify-center sm:py-24">
        <div key={active} className="max-w-xl">
          <p className="animate-fade-up mb-4 text-[11px] font-medium uppercase tracking-[0.28em] text-[#E8D6B3]">
            {slide.eyebrow}
          </p>
          <h1 className="animate-fade-up-delay-1 font-display text-5xl font-normal leading-[1.06] text-ivory sm:text-6xl lg:text-7xl">
            {slide.title}
          </h1>
          <p className="animate-fade-up-delay-2 mt-6 max-w-md text-sm leading-relaxed text-ivory/85 sm:text-base">
            {slide.subtitle}
          </p>
          <div className="animate-fade-up-delay-3 mt-9 flex flex-wrap gap-4">
            <Link
              href={slide.ctaHref}
              className="inline-flex items-center gap-2 bg-ivory px-7 py-3.5 text-[11px] font-medium uppercase tracking-[0.18em] text-ink transition-all duration-300 hover:bg-champagne hover:text-surface"
            >
              {slide.ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href={slide.secondaryHref}
              className="inline-flex items-center border border-ivory/75 bg-transparent px-7 py-3.5 text-[11px] font-medium uppercase tracking-[0.18em] text-ivory transition-all duration-300 hover:bg-ivory/15"
            >
              {slide.secondaryLabel}
            </Link>
          </div>
        </div>
      </Container>

      {/* Prev / Next Controls */}
      <button
        type="button"
        onClick={() => setActive((i) => (i - 1 + slides.length) % slides.length)}
        aria-label="Previous slide"
        className="absolute left-4 top-1/2 z-20 hidden -translate-y-1/2 border border-ivory/35 bg-ink/25 p-2.5 text-ivory transition-colors hover:bg-ink/50 sm:block"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => setActive((i) => (i + 1) % slides.length)}
        aria-label="Next slide"
        className="absolute right-4 top-1/2 z-20 hidden -translate-y-1/2 border border-ivory/35 bg-ink/25 p-2.5 text-ivory transition-colors hover:bg-ink/50 sm:block"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      {/* Slide Dots */}
      <div className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 gap-2.5">
        {slides.map((s, idx) => (
          <button
            key={s.title}
            type="button"
            onClick={() => setActive(idx)}
            aria-label={`Go to slide ${idx + 1}`}
            className={`h-1.5 transition-all duration-300 ${
              idx === active ? 'w-8 bg-ivory' : 'w-2 bg-ivory/45 hover:bg-ivory/75'
            }`}
          />
        ))}
      </div>
    </section>
  );
}
