import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { buttonClasses } from '@/components/ui/Button';
import { SmoothImage } from '@/components/ui/SmoothImage';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import type { ProductListItem } from '@/types';

interface HotspotConfig {
  id: string;
  label: string;
  /** Exact percentage coordinates anchored to the 3:4 model portrait */
  x: number;
  y: number;
  slug?: string;
  fallbackCategoryHref: string;
  fallbackName: string;
  fallbackImage: string;
  fallbackMeta: string;
}

const LOOK_IMAGE = '/images/calliro/curated-look.jpg';

const LOOK_HOTSPOTS: HotspotConfig[] = [
  {
    id: 'earring',
    label: 'Diamond Drop Earring',
    x: 65.5,
    y: 36.5,
    slug: 'lumiere-diamond-studs-sample',
    fallbackCategoryHref: '/jewelry/earrings',
    fallbackName: 'Lumiere Diamond Studs',
    fallbackImage: '/images/calliro/cat-earrings.avif',
    fallbackMeta: '14K White Gold • Lab-Grown Diamond',
  },
  {
    id: 'ring',
    label: 'Diamond Ring',
    x: 71.5,
    y: 49.5,
    slug: 'aurelia-solitaire-ring-sample',
    fallbackCategoryHref: '/jewelry/engagement-rings',
    fallbackName: 'Aurelia Solitaire Ring',
    fallbackImage: '/images/calliro/cat-engagement-rings.avif',
    fallbackMeta: '18K Yellow Gold • Lab-Grown Diamond',
  },
  {
    id: 'pendant',
    label: 'Diamond Pendant',
    x: 50.5,
    y: 67.0,
    slug: 'sora-teardrop-pendant-sample',
    fallbackCategoryHref: '/jewelry/pendants',
    fallbackName: 'Sora Teardrop Pendant',
    fallbackImage: '/images/calliro/cat-pendants.jpg',
    fallbackMeta: '18K Rose Gold • Lab-Grown Diamond',
  },
  {
    id: 'bracelet',
    label: 'Diamond Bracelet',
    x: 69.5,
    y: 84.0,
    fallbackCategoryHref: '/jewelry/bracelets',
    fallbackName: 'Tennis Bracelets',
    fallbackImage: '/images/calliro/cat-bracelets.avif',
    fallbackMeta: '18K Yellow Gold • Lab-Grown Diamond',
  },
];

export function CuratedLooksSection() {
  const [activeSpotIdx, setActiveSpotIdx] = useState(1); // Start on Diamond Ring
  const [breakupOpen, setBreakupOpen] = useState(false);
  const [liveBySlug, setLiveBySlug] = useState<Map<string, ProductListItem>>(new Map());

  useEffect(() => {
    apiFetch<ProductListItem[]>('/products?limit=24')
      .then((res) => {
        const map = new Map<string, ProductListItem>();
        for (const p of res.data) map.set(p.slug, p);
        setLiveBySlug(map);
      })
      .catch(() => {});
  }, []);

  const spot = LOOK_HOTSPOTS[activeSpotIdx % LOOK_HOTSPOTS.length];
  const liveProduct = spot.slug ? liveBySlug.get(spot.slug) : undefined;

  const displayName = liveProduct?.name || spot.fallbackName;
  const displayImage = liveProduct?.primaryImage?.url || spot.fallbackImage;
  const displayHref = liveProduct ? `/products/${liveProduct.slug}` : spot.fallbackCategoryHref;
  const isCalculated = liveProduct?.priceBreakup?.status === 'calculated';
  const displayMeta = liveProduct
    ? `${liveProduct.availablePurities.join(' / ')}${
        liveProduct.defaultVariant?.diamondCarat ? ` • ${liveProduct.defaultVariant.diamondCarat} ct` : ''
      }`
    : spot.fallbackMeta;

  function goPrev() {
    setBreakupOpen(false);
    setActiveSpotIdx((i) => (i - 1 + LOOK_HOTSPOTS.length) % LOOK_HOTSPOTS.length);
  }

  function goNext() {
    setBreakupOpen(false);
    setActiveSpotIdx((i) => (i + 1) % LOOK_HOTSPOTS.length);
  }

  return (
    <section className="bg-white py-12 sm:py-16 lg:py-20">
      <Container className="max-w-[1180px]">
        {/* Header */}
        <div className="mb-8 text-center sm:mb-12">
          <h2 className="font-display text-[28px] font-normal leading-tight tracking-[-0.01em] text-ink sm:text-[36px] lg:text-[42px]">
            Curated Diamond Looks For You
          </h2>
          <p className="mt-2 font-sans text-xs text-stone sm:text-sm">
            Explore jewellery pieces that define the look
          </p>
        </div>

        {/* 2-Col Split Stage (Mobile stacks interactive photo on top) */}
        <div className="grid grid-cols-1 items-center gap-8 md:gap-10 lg:grid-cols-2 lg:gap-14">
          {/* LEFT COLUMN: Clean Studio Product Showcase */}
          <div className="order-2 flex flex-col items-center lg:order-1">
            <div className="relative flex w-full max-w-[440px] items-center justify-center px-8 sm:px-11">
              {/* Minimal Borderless Left Arrow */}
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous piece in look"
                className="absolute left-0 top-1/2 -translate-y-1/2 cursor-pointer p-2 text-stone transition-colors hover:text-heritage focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-heritage"
              >
                <ChevronLeft className="h-5 w-5 stroke-[1.5]" />
              </button>

              {/* Active Product Image */}
              <div
                key={spot.id}
                className="anim-fade-in aspect-square w-full max-w-[230px] overflow-hidden rounded-[6px] bg-[#FAF8F4] p-4 sm:max-w-[300px] sm:p-6 lg:max-w-[340px]"
              >
                <SmoothImage
                  src={displayImage}
                  alt={displayName}
                  className="h-full w-full object-contain"
                />
              </div>

              {/* Minimal Borderless Right Arrow */}
              <button
                type="button"
                onClick={goNext}
                aria-label="Next piece in look"
                className="absolute right-0 top-1/2 -translate-y-1/2 cursor-pointer p-2 text-stone transition-colors hover:text-heritage focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-heritage"
              >
                <ChevronRight className="h-5 w-5 stroke-[1.5]" />
              </button>
            </div>

            {/* Active Product Meta & Pricing */}
            <div key={`meta-${spot.id}`} className="anim-fade-up mt-6 flex w-full max-w-sm flex-col items-center text-center">
              <h3 className="font-sans text-[15px] font-medium text-ink sm:text-[16px]">
                {displayName}
              </h3>
              <p className="mt-1 font-sans text-xs text-stone">{displayMeta}</p>

              <p className="tabular-nums mt-3 font-sans text-[17px] font-semibold text-ink">
                {isCalculated ? formatInrFromPaise(liveProduct!.displayPricePaise) : 'Price pending'}
              </p>

              {liveProduct && (
                <div className="mt-2 w-full">
                  <button
                    type="button"
                    onClick={() => setBreakupOpen((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1 font-sans text-[11px] font-medium text-heritage hover:text-ink"
                  >
                    Clear INR Price Breakup
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${breakupOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {breakupOpen && (
                    <div className="anim-fade-down mt-2 rounded-[4px] border border-hairline bg-ivory/60 px-4 py-3 text-left text-[11px] text-stone">
                      {isCalculated ? (
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span>Final Payable</span>
                            <span className="font-medium text-ink">
                              {formatInrFromPaise(liveProduct.displayPricePaise)}
                            </span>
                          </div>
                          <p className="pt-1 text-[10px] text-stone">
                            View the product page for full metal, diamond, making charge, and GST breakup.
                          </p>
                        </div>
                      ) : (
                        <p>
                          Final INR breakup will appear once approved metal rates, making charges, and GST rules are configured in the Admin Panel.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <Link
                href={displayHref}
                className={buttonClasses('primary', 'sm', 'mt-5')}
              >
                {liveProduct ? 'View Piece' : 'Explore Collection'}
              </Link>

              {/* Synced Pagination Dots (Active elongated pill) */}
              <div className="mt-6 flex items-center justify-center gap-2">
                {LOOK_HOTSPOTS.map((s, idx) => {
                  const active = idx === activeSpotIdx;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setActiveSpotIdx(idx);
                        setBreakupOpen(false);
                      }}
                      aria-label={`Show ${s.label}`}
                      aria-pressed={active}
                      className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                        active ? 'w-6 bg-heritage' : 'w-1.5 bg-stone/35 hover:bg-heritage/60'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Single Unified Model Portrait with 4 Exact Hotspots */}
          <div className="order-1 lg:order-2">
            <div className="relative mx-auto aspect-[3/4] w-full max-w-[340px] overflow-hidden rounded-[14px] bg-[#3D2824] sm:max-w-[400px] lg:max-w-[460px]">
              <SmoothImage
                src={LOOK_IMAGE}
                alt="Calliro model wearing matching diamond drop earring, ring, pendant necklace, and bracelet"
                className="h-full w-full object-cover object-center"
              />

              {LOOK_HOTSPOTS.map((s, idx) => {
                const active = idx === activeSpotIdx;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setActiveSpotIdx(idx);
                      setBreakupOpen(false);
                    }}
                    aria-label={`Select ${s.label}`}
                    aria-pressed={active}
                    style={{ left: `${s.x}%`, top: `${s.y}%` }}
                    className="calliro-hotspot absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-ink/40 sm:h-14 sm:w-14"
                  >
                    <span className="calliro-hotspot-label absolute bottom-full left-1/2 mb-1 whitespace-nowrap rounded-full bg-white/95 px-3 py-1 font-sans text-[11px] font-medium text-ink shadow-md">
                      {s.label}
                    </span>

                    {!active && (
                      <span
                        aria-hidden="true"
                        className="calliro-hotspot-ring absolute h-4 w-4 rounded-full bg-white/75"
                      />
                    )}

                    <span
                      className={`relative flex h-4 w-4 items-center justify-center rounded-full border-2 border-white shadow-sm transition-transform duration-200 ${
                        active ? 'scale-110 bg-heritage' : 'bg-white/90'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          active ? 'bg-ivory' : 'bg-ink/70'
                        }`}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
