import { useEffect, useRef, useState } from 'react';
import Link from '@/compat/link';
import { ChevronLeft, ChevronRight, Gem } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { buttonClasses } from '@/components/ui/Button';
import { getCategoryImage } from '@/lib/assets';
import type { Category } from '@/types';

/**
 * Original Calliro Coverflow "Our Collections" Carousel.
 * Preserves all 11 backend categories with genuine existing images.
 * Zero borders/boxes on navigation arrows (per global Calliro arrow spec).
 */
export function CollectionsCoverflow({
  categories,
  title = 'Signature Collections',
  subtitle = 'Discover lab-grown diamond jewellery crafted for every milestone and moment.',
}: {
  categories: Category[];
  title?: string;
  subtitle?: string;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = categories.length;

  useEffect(() => {
    if (count <= 1) return;
    const timer = setInterval(() => {
      setActiveIdx((i) => (i + 1) % count);
    }, 5000);
    return () => clearInterval(timer);
  }, [count, activeIdx]);

  if (count === 0) return null;

  const prev = () => setActiveIdx((i) => (i - 1 + count) % count);
  const next = () => setActiveIdx((i) => (i + 1) % count);

  const getOffset = (idx: number) => {
    let diff = idx - activeIdx;
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    return diff;
  };

  return (
    <section
      className="overflow-hidden bg-white py-14 sm:py-20"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        if (Math.abs(dx) > 40) {
          if (dx < 0) next();
          else prev();
        }
        touchStartX.current = null;
      }}
    >
      <Container>
        <div className="mb-10 text-center sm:mb-12">
          <h2 className="font-display text-[32px] font-normal leading-tight tracking-[-0.01em] text-ink sm:text-[42px]">
            {title}
          </h2>
          <p className="mx-auto mt-2 max-w-lg font-sans text-xs text-stone sm:text-sm">
            {subtitle}
          </p>
        </div>

        {/* Coverflow Stage */}
        <div className="relative mx-auto flex h-[320px] w-full max-w-[1280px] items-center justify-center sm:h-[390px] lg:h-[440px]">
          {categories.map((cat, idx) => {
            const offset = getOffset(idx);
            const abs = Math.abs(offset);
            if (abs > 2) return null;

            const imgSrc = cat.imageUrl || getCategoryImage(cat.slug);
            const isCenter = offset === 0;

            // Layered coverflow transform tuned for desktop (5 visible), tablet (3), mobile (1 + peek)
            const translateX =
              offset === 0
                ? '0%'
                : offset === -1
                  ? '-54%'
                  : offset === 1
                    ? '54%'
                    : offset === -2
                      ? '-92%'
                      : '92%';

            const scale = isCenter ? 1 : abs === 1 ? 0.84 : 0.69;
            const zIndex = isCenter ? 30 : abs === 1 ? 20 : 10;
            const opacity = isCenter ? 1 : abs === 1 ? 0.88 : 0.68;
            const hideOnSmall = abs === 2 ? 'hidden md:block' : abs === 1 ? 'hidden sm:block' : 'block';

            return (
              <div
                key={cat.id}
                style={{
                  transform: `translateX(${translateX}) scale(${scale})`,
                  zIndex,
                  opacity,
                }}
                className={`absolute w-[92%] max-w-[680px] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[68%] lg:w-[54%] ${hideOnSmall}`}
              >
                {isCenter ? (
                  <Link
                    href={`/jewelry/${cat.slug}`}
                    className="group relative block aspect-[16/10] w-full overflow-hidden rounded-[14px] bg-[#F6F1E5] shadow-[0_20px_50px_rgba(36,33,31,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-heritage focus-visible:ring-offset-2 sm:aspect-[1.68/1]"
                  >
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={cat.name}
                        className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Gem className="h-12 w-12 stroke-[1] text-heritage/35" />
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/68 via-black/22 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-start justify-end p-5 sm:p-8">
                      <h3 className="font-display text-3xl font-normal leading-tight text-white sm:text-[42px]">
                        {cat.name}
                      </h3>
                      {cat.description && (
                        <p className="mt-1 line-clamp-1 max-w-md font-sans text-xs text-white/85 sm:text-sm">
                          {cat.description}
                        </p>
                      )}
                      <span className={buttonClasses('ivory', 'sm', 'mt-4')}>
                        Shop Now
                      </span>
                    </div>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    aria-label={`View ${cat.name} collection`}
                    className="relative block aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-[14px] bg-[#F6F1E5] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-heritage sm:aspect-[1.68/1]"
                  >
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={cat.name}
                        loading="lazy"
                        className="h-full w-full object-cover object-center"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Gem className="h-10 w-10 stroke-[1] text-heritage/35" />
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-black/20" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <p className="truncate font-display text-xl text-white/95 sm:text-2xl">
                        {cat.name}
                      </p>
                    </div>
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Minimal Navigation Controls (borderless, background-free arrows) */}
        <div className="mt-7 flex items-center justify-center gap-4 sm:gap-5">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous collection"
            className="cursor-pointer p-1 text-stone transition-colors hover:text-heritage focus-visible:outline-none"
          >
            <ChevronLeft className="h-4 w-4 stroke-[1.6]" />
          </button>

          <div className="flex items-center gap-2">
            {categories.map((cat, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`Go to ${cat.name}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    active ? 'w-5 bg-champagne-dark' : 'w-2 bg-champagne/40 hover:bg-champagne/70'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={next}
            aria-label="Next collection"
            className="cursor-pointer p-1 text-stone transition-colors hover:text-heritage focus-visible:outline-none"
          >
            <ChevronRight className="h-4 w-4 stroke-[1.6]" />
          </button>
        </div>
      </Container>
    </section>
  );
}
