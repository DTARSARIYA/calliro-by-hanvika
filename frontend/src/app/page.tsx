import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { ArrowUpRight, Calendar, Gem, IndianRupee, ShieldCheck } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { ScrollProgressBar, ScrollReveal } from '@/components/ui/ScrollReveal';
import { HeroCarousel, type CmsHeroInput } from '@/components/home/HeroCarousel';
import { SignatureCollectionsSplit } from '@/components/home/SignatureCollectionsSplit';
import { PinnedHorizontalProducts } from '@/components/home/PinnedHorizontalProducts';
import { DiamondShapesSection } from '@/components/home/DiamondShapesSection';
import { CuratedLooksSection } from '@/components/home/CuratedLooksSection';
import { BrandPromisesSection } from '@/components/home/BrandPromisesSection';
import { FaqAccordion } from '@/components/home/FaqAccordion';
import { ProductCard } from '@/components/catalog/ProductCard';
import { apiFetch, resolveMediaUrl } from '@/lib/api';
import { CALLIRO_ASSETS, getCategoryImage } from '@/lib/assets';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { useThemeTemplate } from '@/lib/useThemeTemplate';
import type { Category, ProductListItem } from '@/types';
import { applyThemeTokensToDocument, type ThemeSettings } from '@/types/theme';

const OCCASIONS = [
  { name: 'Engagement', q: 'Bridal', note: 'Solitaires & promise rings' },
  { name: 'Wedding', q: 'Bridal', note: 'Heritage & bridal creations' },
  { name: 'Anniversary', q: 'Gifting', note: 'Timeless milestone gifts' },
  { name: 'Everyday', q: 'Everyday Luxury', note: 'Refined daily diamond wear' },
];

const PRODUCT_TABS = [
  { slug: 'all', label: 'All' },
  { slug: 'solitaires', label: 'Solitaires' },
  { slug: 'engagement-rings', label: 'Rings' },
  { slug: 'earrings', label: 'Earrings' },
  { slug: 'bracelets', label: 'Bracelets' },
  { slug: 'necklaces', label: 'Necklaces' },
];

const TICKER_ITEMS = [
  'Lab-Grown Diamond Jewellery',
  'Clear INR Pricing',
  'Video Appointments',
  'Verified Certificates Only',
];

// Intentional 12-column editorial rhythm for 11 categories: 2 (7+5) + 3 (4+4+4) + 2 (5+7) + 4 (3+3+3+3)
const EDITORIAL_CATEGORY_ORDER: {
  slug: string;
  lgSpan: string;
  mdSpan: string;
  mobileSpan: string;
  height: string;
  objPos?: string;
}[] = [
  { slug: 'engagement-rings', lgSpan: 'lg:col-span-7', mdSpan: 'md:col-span-3', mobileSpan: 'col-span-2', height: 'aspect-[16/10] md:aspect-auto md:h-[340px] lg:h-[420px]' },
  { slug: 'earrings', lgSpan: 'lg:col-span-5', mdSpan: 'md:col-span-3', mobileSpan: 'col-span-1', height: 'aspect-[4/5] md:aspect-auto md:h-[340px] lg:h-[420px]' },
  { slug: 'pendants', lgSpan: 'lg:col-span-4', mdSpan: 'md:col-span-2', mobileSpan: 'col-span-1', height: 'aspect-[4/5] md:aspect-auto md:h-[260px] lg:h-[320px]' },
  { slug: 'necklaces', lgSpan: 'lg:col-span-4', mdSpan: 'md:col-span-2', mobileSpan: 'col-span-1', height: 'aspect-[4/5] md:aspect-auto md:h-[260px] lg:h-[320px]' },
  { slug: 'bracelets', lgSpan: 'lg:col-span-4', mdSpan: 'md:col-span-2', mobileSpan: 'col-span-1', height: 'aspect-[4/5] md:aspect-auto md:h-[260px] lg:h-[320px]' },
  { slug: 'mangalsutras', lgSpan: 'lg:col-span-5', mdSpan: 'md:col-span-3', mobileSpan: 'col-span-2', height: 'aspect-[16/10] md:aspect-auto md:h-[300px] lg:h-[360px]' },
  { slug: 'solitaires', lgSpan: 'lg:col-span-7', mdSpan: 'md:col-span-3', mobileSpan: 'col-span-2', height: 'aspect-[16/10] md:aspect-auto md:h-[300px] lg:h-[360px]', objPos: 'object-center' },
  { slug: 'cocktail-rings', lgSpan: 'lg:col-span-3', mdSpan: 'md:col-span-3', mobileSpan: 'col-span-1', height: 'aspect-[4/4] md:aspect-auto md:h-[240px] lg:h-[260px]' },
  { slug: 'nose-pins', lgSpan: 'lg:col-span-3', mdSpan: 'md:col-span-3', mobileSpan: 'col-span-1', height: 'aspect-[4/4] md:aspect-auto md:h-[240px] lg:h-[260px]' },
  { slug: 'mens-bands', lgSpan: 'lg:col-span-3', mdSpan: 'md:col-span-3', mobileSpan: 'col-span-1', height: 'aspect-[4/4] md:aspect-auto md:h-[240px] lg:h-[260px]' },
  { slug: 'womens-bands', lgSpan: 'lg:col-span-3', mdSpan: 'md:col-span-3', mobileSpan: 'col-span-1', height: 'aspect-[4/4] md:aspect-auto md:h-[240px] lg:h-[260px]' },
];

const SIGNATURE_COLLECTIONS: Category[] = [
  {
    id: 1001,
    name: 'Solitaires',
    slug: 'solitaires',
    description: 'Classic single-diamond designs crafted for everyday wear.',
    imageUrl: CALLIRO_ASSETS.signature.solitaires,
    displayOrder: 1,
    productCount: 0,
    demoProductCount: 0,
  },
  {
    id: 1002,
    name: 'Engagement Rings',
    slug: 'engagement-rings',
    description: 'Bridal diamond rings designed to mark lasting promises.',
    imageUrl: CALLIRO_ASSETS.signature.engagement,
    displayOrder: 2,
    productCount: 0,
    demoProductCount: 0,
  },
  {
    id: 1003,
    name: 'Modern Mangalsutras',
    slug: 'mangalsutras',
    description: 'Everyday heritage diamond mangalsutras for modern Indian elegance.',
    imageUrl: CALLIRO_ASSETS.signature.mangalsutras,
    displayOrder: 3,
    productCount: 0,
    demoProductCount: 0,
  },
  {
    id: 1004,
    name: 'Diamond Earrings',
    slug: 'earrings',
    description: 'Studs, drops, and everyday sparkle crafted for effortless wear.',
    imageUrl: CALLIRO_ASSETS.categories.earrings,
    displayOrder: 4,
    productCount: 0,
    demoProductCount: 0,
  },
  {
    id: 1005,
    name: 'Tennis Bracelets',
    slug: 'bracelets',
    description: 'Fluid lines of lab-grown diamonds designed for stacking or solo shine.',
    imageUrl: CALLIRO_ASSETS.categories.bracelets,
    displayOrder: 5,
    productCount: 0,
    demoProductCount: 0,
  },
  {
    id: 1006,
    name: 'Heritage Necklaces',
    slug: 'necklaces',
    description: 'Refined diamond necklaces made for celebrations and lasting keepsakes.',
    imageUrl: CALLIRO_ASSETS.categories.necklaces,
    displayOrder: 6,
    productCount: 0,
    demoProductCount: 0,
  },
];

export default function HomePage() {
  useDocumentMeta(
    'Lab-Grown Diamond Fine Jewellery',
    'Calliro by Hanvika — Contemporary Indian lab-grown diamond fine jewellery with transparent INR pricing.'
  );

  const [categories, setCategories] = useState<Category[]>([]);
  const [cmsSections, setCmsSections] = useState<CmsHeroInput[]>([]);
  const [activeTab, setActiveTab] = useState('all');
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [productsRetryKey, setProductsRetryKey] = useState(0);
  const [email, setEmail] = useState('');
  const [nlStatus, setNlStatus] = useState<string | null>(null);
  const { sections: homeTemplateSections, seo: homeSeo, loading: homeTemplateLoading } = useThemeTemplate('home');
  const [previewHeroSlideIdx, setPreviewHeroSlideIdx] = useState<number | undefined>(undefined);

  useDocumentMeta(
    homeSeo?.metaTitle || 'Lab-Grown Diamond Fine Jewellery',
    homeSeo?.metaDescription ||
      'Calliro by Hanvika — Contemporary Indian lab-grown diamond fine jewellery with transparent INR pricing.'
  );

  useEffect(() => {
    Promise.allSettled([
      apiFetch<Category[]>('/categories'),
      apiFetch<CmsHeroInput[]>('/cms/home'),
    ]).then(([catResult, cmsResult]) => {
      if (catResult.status === 'fulfilled' && Array.isArray(catResult.value.data)) {
        setCategories(catResult.value.data);
      }
      if (cmsResult.status === 'fulfilled' && Array.isArray(cmsResult.value.data)) {
        setCmsSections(cmsResult.value.data);
      }
    });
  }, []);

  // Listen for active hero slide selection & theme token preview from /admin/theme iframe parent
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isPreviewIframe =
      window.location.search.includes('preview=draft') ||
      (window.parent && window.parent !== window);
    if (isPreviewIframe) {
      document.documentElement.classList.add('no-scrollbar');
      document.body.classList.add('no-scrollbar');
    }
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'CALLIRO_THEME_PREVIEW') {
        if (event.data.settings) {
          applyThemeTokensToDocument(event.data.settings as Partial<ThemeSettings>);
        }
        if (typeof event.data.activeHeroSlideIndex === 'number') {
          setPreviewHeroSlideIdx(event.data.activeHeroSlideIndex);
        }
      }
    };
    window.addEventListener('message', onMessage);
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'CALLIRO_PREVIEW_READY' }, window.location.origin);
    }
    return () => {
      window.removeEventListener('message', onMessage);
      document.documentElement.classList.remove('no-scrollbar');
      document.body.classList.remove('no-scrollbar');
    };
  }, []);

  const themeSections = homeTemplateSections.length > 0 ? homeTemplateSections : null;
  const heroSection = themeSections?.find((s) => s.type === 'hero');
  const heroVisible = heroSection ? heroSection.visible !== false : true;
  const promisesSection = themeSections?.find((s) => s.type === 'brand_promises');
  const promisesVisible = promisesSection ? promisesSection.visible !== false : true;
  const categoriesSection = themeSections?.find((s) => s.type === 'categories');
  const categoriesVisible = categoriesSection ? categoriesSection.visible !== false : true;
  const collectionsSection = themeSections?.find((s) => s.type === 'collections');
  const collectionsVisible = collectionsSection ? collectionsSection.visible !== false : true;
  const featuredSection = themeSections?.find((s) => s.type === 'featured_products');
  const featuredVisible = featuredSection ? featuredSection.visible !== false : true;
  const shapesSection = themeSections?.find((s) => s.type === 'diamond_shapes');
  const shapesVisible = shapesSection ? shapesSection.visible !== false : true;
  const looksSection = themeSections?.find((s) => s.type === 'curated_looks');
  const looksVisible = looksSection ? looksSection.visible !== false : true;

  // Dynamic alternating section surfaces (primary -> light -> primary -> light ...) based on visible order
  let visibleSurfaceIdx = 0;
  const nextSurface = (isVisible: boolean): 'light' | 'primary' => {
    if (!isVisible) return 'light';
    const s = visibleSurfaceIdx % 2 === 0 ? 'primary' : 'light';
    visibleSurfaceIdx += 1;
    return s;
  };
  const promisesSurface = nextSurface(promisesVisible);
  const categoriesSurface = nextSurface(categoriesVisible);
  const collectionsSurface = nextSurface(collectionsVisible);
  const featuredSurface = nextSurface(featuredVisible);
  const shapesSurface = nextSurface(shapesVisible);
  const looksSurface = nextSurface(looksVisible);

  useEffect(() => {
    let cancelled = false;
    setProductsLoading(true);
    setProductsError(null);
    const query = activeTab === 'all' ? '?limit=8' : `?category=${encodeURIComponent(activeTab)}&limit=8`;
    apiFetch<ProductListItem[]>(`/products${query}`)
      .then((res) => {
        if (cancelled) return;
        setProducts(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        if (cancelled) return;
        setProducts([]);
        setProductsError(err instanceof Error ? err.message : 'Unable to load products right now.');
      })
      .finally(() => {
        if (!cancelled) setProductsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, productsRetryKey]);

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    setNlStatus(null);
    try {
      await apiFetch('/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email, source: 'homepage' }),
      });
      setEmail('');
      setNlStatus('Thank you for joining the Calliro community.');
    } catch {
      setNlStatus('Unable to subscribe right now.');
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <ScrollProgressBar />
      <div data-section-id="sec-header" data-section-type="header" data-section-label="Header">
        <Header />
      </div>

      <main className="flex-1">
        {/* S1: Full-width Hero Banner Carousel */}
        {heroVisible && (
          <div data-section-id={heroSection?.id || 'sec-hero'} data-section-type="hero" data-section-label="Hero Slideshow">
            <HeroCarousel
              cmsHeroes={cmsSections}
              themeSlides={heroSection?.slides}
              autoplay={heroSection?.autoplay ?? true}
              intervalSeconds={heroSection?.intervalSeconds ?? 6}
              activeSlideIndex={previewHeroSlideIdx}
              sectionStyle={heroSection?.style}
              sectionAdvanced={heroSection?.advanced}
              loading={homeTemplateLoading}
            />
          </div>
        )}

        {/* S2: 4-Col Trust Strip */}
        {promisesVisible && (
        <section
          data-surface={promisesSurface}
          data-section-id={promisesSection?.id || 'sec-promises'}
          data-section-type="brand_promises"
          data-section-label="Trust Promises Strip"
          className="border-b border-[color:var(--section-border)]"
        >
          <Container className="grid min-h-[112px] grid-cols-2 items-center gap-6 py-7 md:grid-cols-4">
            <div style={{ color: 'var(--section-fg)' }} className="flex items-center justify-center gap-3 text-[13.5px] font-medium sm:text-[14.5px]">
              <Gem className="h-6 w-6 shrink-0 stroke-[1.4]" />
              <span>Lab-Grown Diamond Jewellery</span>
            </div>
            <div style={{ color: 'var(--section-fg)' }} className="flex items-center justify-center gap-3 text-[13.5px] font-medium sm:text-[14.5px]">
              <ShieldCheck className="h-6 w-6 shrink-0 stroke-[1.4]" />
              <span>Verified Certificates Only</span>
            </div>
            <div style={{ color: 'var(--section-fg)' }} className="flex items-center justify-center gap-3 text-[13.5px] font-medium sm:text-[14.5px]">
              <IndianRupee className="h-6 w-6 shrink-0 stroke-[1.4]" />
              <span>Clear INR Price Breakup</span>
            </div>
            <div style={{ color: 'var(--section-fg)' }} className="flex items-center justify-center gap-3 text-[13.5px] font-medium sm:text-[14.5px]">
              <Calendar className="h-6 w-6 shrink-0 stroke-[1.4]" />
              <span>Private Video Appointments</span>
            </div>
          </Container>
        </section>
        )}

        {/* S3: Shop Diamond Jewellery Online — Original Editorial 12-Col Grid */}
        {(() => {
          const catSec = categoriesSection || null;
          if (!categoriesVisible) return null;
          return (
            <section
              data-surface={categoriesSurface}
              data-section-id={catSec?.id || 'sec-categories'}
              data-section-type="categories"
              data-section-label={catSec?.label || 'Category Showcase'}
              style={catSec?.style?.backgroundColor ? { backgroundColor: catSec.style.backgroundColor } : undefined}
              className="py-16"
            >
              <Container>
                <ScrollReveal variant="fade-up" className="mb-10 flex flex-col items-center text-center">
                  <h2
                    style={{ color: catSec?.style?.headingColor || 'var(--section-fg)' }}
                    className="font-display text-[32px] font-normal leading-tight tracking-[-0.01em] sm:text-[40px]"
                  >
                    {catSec?.heading || 'Shop Diamond Jewellery Online'}
                  </h2>
                  <p
                    style={{ color: 'var(--section-muted)' }}
                    className="mt-2 max-w-md font-sans text-xs sm:text-sm"
                  >
                    {catSec?.body || 'Explore every Calliro silhouette crafted for everyday wear and lasting milestones.'}
                  </p>
                </ScrollReveal>

            {(() => {
              const bySlug = new Map(categories.map((c) => [c.slug, c]));
              const orderedSlots = EDITORIAL_CATEGORY_ORDER.map((slot) => {
                const cat = bySlug.get(slot.slug);
                return cat ? { ...slot, cat } : null;
              }).filter((item): item is NonNullable<typeof item> => item !== null);

              const placedSlugs = new Set(orderedSlots.map((s) => s.slug));
              const extras = categories
                .filter((c) => !placedSlugs.has(c.slug))
                .map((cat) => ({
                  slug: cat.slug,
                  lgSpan: 'lg:col-span-4',
                  mdSpan: 'md:col-span-3',
                  mobileSpan: 'col-span-1',
                  height: 'aspect-[4/4] md:aspect-auto md:h-[260px]',
                  objPos: 'object-center',
                  cat,
                }));

              const allItems = [...orderedSlots, ...extras];

              return (
                <div className="grid grid-cols-2 gap-3.5 sm:gap-4 md:grid-cols-6 lg:grid-cols-12 lg:gap-5">
                  {allItems.map((item) => {
                    const imgSrc = item.cat.imageUrl || getCategoryImage(item.cat.slug);
                    const isLarge = item.lgSpan === 'lg:col-span-7' || item.lgSpan === 'lg:col-span-5';
                    return (
                      <Link
                        key={item.cat.id}
                        href={`/jewelry/${item.cat.slug}`}
                        className={`group relative block overflow-hidden rounded-[6px] bg-[#FFFFFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-heritage focus-visible:ring-offset-2 ${item.mobileSpan} ${item.mdSpan} ${item.lgSpan} ${item.height}`}
                      >
                        {imgSrc ? (
                          <img
                            src={resolveMediaUrl(imgSrc)}
                            alt={item.cat.name}
                            loading="lazy"
                            decoding="async"
                            className={`absolute inset-0 h-full w-full object-cover ${item.objPos || 'object-center'} transition-transform duration-700 ease-out group-hover:scale-[1.04]`}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Gem className="h-9 w-9 stroke-[1] text-heritage/35" />
                          </div>
                        )}
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent transition-opacity duration-500 group-hover:from-black/70" />
                        <div className="absolute bottom-0 left-0 right-0 z-10 p-4 sm:p-6">
                          <h3
                            className={`font-display font-normal leading-tight text-white ${
                              isLarge ? 'text-2xl sm:text-[32px]' : 'text-lg sm:text-[22px]'
                            }`}
                          >
                            {item.cat.name}
                          </h3>
                          <span className="mt-1 inline-block border-b border-white/60 pb-0.5 font-sans text-[11px] font-medium tracking-[0.04em] text-white/95 transition-colors group-hover:border-white group-hover:text-white">
                            Explore
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              );
            })()}
          </Container>
        </section>
          );
        })()}

        {/* S4: Signature Collections — 50/50 Split Editorial Accordion + Monochrome-to-Color Spotlight */}
        {collectionsVisible && (
          <div data-surface={collectionsSurface} className="w-full">
            <SignatureCollectionsSplit
              collections={SIGNATURE_COLLECTIONS}
              liveCategories={categories}
              liveProducts={products}
              themeSection={collectionsSection || null}
            />
          </div>
        )}

        {/* S5: Featured Products — Sticky Pinned Horizontal Scroller (Desktop) / Swipe Carousel (Mobile) */}
        {featuredVisible && (
          <div data-surface={featuredSurface} className="w-full">
            <PinnedHorizontalProducts
              products={products}
              tabs={PRODUCT_TABS}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              themeSection={featuredSection || null}
              loading={productsLoading}
              error={productsError}
              onRetry={() => setProductsRetryKey((k) => k + 1)}
            />
          </div>
        )}

        {/* S6: Diamond by Shapes and Cuts — 8-Col Video/Cutout Showcase */}
        {shapesVisible && (
          <div data-surface={shapesSurface} className="w-full">
            <DiamondShapesSection
              themeSection={shapesSection || null}
            />
          </div>
        )}

        {/* S6.5: Curated Diamond Looks For You — Editorial Portrait + Floating Cards + SVG Connectors */}
        {looksVisible && (
          <div data-surface={looksSurface} className="w-full">
            <CuratedLooksSection
              themeSection={looksSection || null}
            />
          </div>
        )}

        {/* S7: Primary Marquee Strip (editable in Theme Customizer) */}
        {(() => {
          const marqueeSec = themeSections?.find((s) => s.id === 'sec-marquee' || s.type === 'marquee') || null;
          if (marqueeSec && marqueeSec.visible === false) return null;
          const items: string[] = Array.isArray(marqueeSec?.config?.items) && marqueeSec.config.items.length > 0
            ? (marqueeSec.config.items as string[])
            : TICKER_ITEMS;
          return (
            <div
              data-section-id={marqueeSec?.id || 'sec-marquee'}
              data-section-type="marquee"
              data-section-label={marqueeSec?.label || 'Marquee Ticker Strip'}
              style={marqueeSec?.style?.backgroundColor ? { backgroundColor: marqueeSec.style.backgroundColor } : undefined}
              className="overflow-hidden border-y border-hairline bg-[#FFFFFF] py-3 text-[11px] font-medium tracking-[0.06em] text-heritage"
            >
              <div className="animate-marquee">
                {[...items, ...items].map((txt, i) => (
                  <span key={i} className="mx-8 whitespace-nowrap">
                    {txt} <span className="ml-8 text-champagne">•</span>
                  </span>
                ))}
              </div>
            </div>
          );
        })()}

        {/* S8: Diamond Jewellery by Occasion — Editable 4-Col Tall Portrait */}
        {(() => {
          const occSec = themeSections?.find((s) => s.id === 'sec-occasions' || s.type === 'occasions') || null;
          if (occSec && occSec.visible === false) return null;
          const occItems: Array<{ id?: string; name: string; note: string; href?: string; image?: string }> =
            Array.isArray(occSec?.config?.items) && occSec.config.items.length > 0
              ? (occSec.config.items as Array<{ id?: string; name: string; note: string; href?: string; image?: string }>)
              : OCCASIONS.map((o) => ({
                  name: o.name,
                  note: o.note,
                  href: `/search?q=${encodeURIComponent(o.q)}`,
                  image: CALLIRO_ASSETS.occasions[o.name],
                }));
          const occCols = Number(occSec?.config?.columns) || 4;
          const occGridClass =
            occCols === 2
              ? 'grid grid-cols-2 gap-4 lg:gap-5'
              : occCols === 3
                ? 'grid grid-cols-2 gap-4 lg:grid-cols-3 lg:gap-5'
                : 'grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5';
          return (
            <ScrollReveal variant="fade-up">
              <section
                data-surface="primary"
                data-section-id={occSec?.id || 'sec-occasions'}
                data-section-type="occasions"
                data-section-label={occSec?.label || 'Diamond Jewellery by Occasion'}
                style={occSec?.style?.backgroundColor ? { backgroundColor: occSec.style.backgroundColor } : undefined}
                className="relative overflow-x-clip border-y border-white/10 bg-[var(--color-primary)] py-16 sm:py-20 lg:py-24"
              >
                {/* Subtle ambient radial glow for depth on deep navy */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(ellipse 68% 52% at 50% 42%, rgba(255, 255, 255, 0.08) 0%, transparent 72%)',
                  }}
                />

                <Container className="relative z-10">
                  <div className="mb-10 text-center sm:mb-12 lg:mb-14">
                    <div className="mb-3 inline-flex items-center gap-3 text-[10.5px] font-medium uppercase tracking-[0.26em] text-white/65 sm:text-[11px]">
                      <span aria-hidden="true" className="h-px w-7 bg-white/30 sm:w-10" />
                      <span>Shop by Moment</span>
                      <span aria-hidden="true" className="h-px w-7 bg-white/30 sm:w-10" />
                    </div>
                    <h2
                      style={occSec?.style?.headingColor ? { color: occSec.style.headingColor } : undefined}
                      className="font-display text-[32px] font-normal tracking-[-0.01em] text-[var(--color-secondary)] sm:text-[40px] lg:text-[44px]"
                    >
                      {occSec?.heading || 'Diamond Jewellery by Occasion'}
                    </h2>
                    <p className="mx-auto mt-2.5 max-w-md font-sans text-[13px] leading-relaxed text-white/70 sm:text-[14px]">
                      Timeless lab-grown diamond creations curated for every milestone and everyday grace.
                    </p>
                  </div>

                  <div className={`${occGridClass} items-start lg:gap-6`}>
                    {occItems.map((o, idx) => {
                      const rawImg = o.image || CALLIRO_ASSETS.occasions[o.name];
                      const occImg = rawImg ? resolveMediaUrl(rawImg) : '';
                      const isStaggered = occCols === 4 && idx % 2 === 1;
                      return (
                        <Link
                          key={o.id || `${o.name}-${idx}`}
                          href={o.href || '/jewelry'}
                          className={`group relative flex aspect-[4/5] sm:aspect-[5/7] flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-[#002235] p-3.5 shadow-[0_18px_42px_rgba(0,18,29,0.38)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:border-white/45 hover:shadow-[0_26px_54px_rgba(0,12,20,0.52)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:p-5 lg:p-6 ${
                            isStaggered ? 'lg:mt-8' : ''
                          }`}
                        >
                          {occImg && (
                            <>
                              <img
                                src={occImg}
                                alt={o.name}
                                loading="lazy"
                                decoding="async"
                                className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.07]"
                              />
                              {/* Refined deep-navy editorial gradient scrim */}
                              <div
                                aria-hidden="true"
                                className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,22,35,0.28)_0%,rgba(0,22,35,0.04)_34%,rgba(0,22,35,0.42)_68%,rgba(0,20,32,0.92)_100%)] transition-opacity duration-500 group-hover:opacity-95"
                              />
                            </>
                          )}

                          {/* Subtle inner luxury frame that reveals on hover */}
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-2.5 z-10 rounded-xl border border-white/0 transition-colors duration-500 group-hover:border-white/25 sm:inset-3"
                          />

                          {/* Top Row: Circular Action Arrow */}
                          <div className="relative z-10 flex items-center justify-end">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/30 bg-[#001F30]/35 text-white backdrop-blur-sm transition-all duration-300 group-hover:scale-105 group-hover:border-white group-hover:bg-white group-hover:text-[var(--color-primary)] sm:h-9 sm:w-9">
                              <ArrowUpRight className="h-3.5 w-3.5 stroke-[1.7] transition-transform duration-300 group-hover:translate-x-[1px] group-hover:-translate-y-[1px] sm:h-4 sm:w-4" />
                            </span>
                          </div>

                          {/* Bottom Content Stack */}
                          <div className="relative z-10">
                            <h3 className={`break-words font-display text-[20px] font-normal leading-tight tracking-[0.01em] sm:text-2xl lg:text-[30px] ${occImg ? 'text-white' : 'text-ink group-hover:text-heritage'}`}>
                              {o.name}
                            </h3>
                            <p className={`mt-1 font-sans text-[11px] leading-snug sm:text-[12.5px] ${occImg ? 'text-white/82' : 'text-stone'}`}>
                              {o.note}
                            </p>
                            {/* Expanding editorial explore underline */}
                            <div className="mt-3 flex items-center gap-2 sm:mt-4">
                              <span className="font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-white/85 transition-colors duration-300 group-hover:text-white sm:text-[10.5px]">
                                Explore
                              </span>
                              <span
                                aria-hidden="true"
                                className="h-px w-6 bg-white/45 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:w-14 group-hover:bg-white"
                              />
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </Container>
              </section>
            </ScrollReveal>
          );
        })()}

        {/* S8.5: Calliro Promises — 6-Col Trust Medallion Strip */}
        <Reveal>
          <div data-section-id="sec-promises" data-section-type="brand_promises" data-section-label="Trust Promises Strip">
            <BrandPromisesSection />
          </div>
        </Reveal>

        {/* S9: Personalised Services — Editable Open Editorial 3-Column Layout */}
        {(() => {
          const srvSec = themeSections?.find((s) => s.id === 'sec-services' || s.type === 'services') || null;
          if (srvSec && srvSec.visible === false) return null;
          const srvItems: Array<{ id?: string; title: string; desc: string; cta: string; href: string; image?: string }> =
            Array.isArray(srvSec?.config?.items) && srvSec.config.items.length > 0
              ? (srvSec.config.items as Array<{ id?: string; title: string; desc: string; cta: string; href: string; image?: string }>)
              : [
                  {
                    title: 'Virtual Consultation',
                    desc: 'Connect with a Calliro specialist via video call before selecting your piece.',
                    cta: 'Schedule a call',
                    href: '/appointments',
                    image: CALLIRO_ASSETS.explore['Virtual Consultation'],
                  },
                  {
                    title: 'Custom Ring Studio',
                    desc: 'Choose your setting, metal purity, diamond shape, carat, and engraving.',
                    cta: 'Start designing',
                    href: '/custom-ring-builder',
                    image: CALLIRO_ASSETS.explore['Custom Ring Studio'],
                  },
                  {
                    title: 'Style Guide Quiz',
                    desc: 'Match your occasion and preference against live Calliro catalogue records.',
                    cta: 'Take the quiz',
                    href: '/style-quiz',
                    image: CALLIRO_ASSETS.explore['Style Discovery Quiz'],
                  },
                ];
          return (
            <section
              data-surface="primary"
              data-section-id={srvSec?.id || 'sec-services'}
              data-section-type="services"
              data-section-label={srvSec?.label || 'Personalised Services'}
              style={srvSec?.style?.backgroundColor ? { backgroundColor: srvSec.style.backgroundColor } : undefined}
              className="bg-[var(--color-primary)] py-16"
            >
              <Container>
                <h2
                  style={srvSec?.style?.headingColor ? { color: srvSec.style.headingColor } : undefined}
                  className="mb-10 text-center font-display text-[30px] font-normal tracking-[-0.01em] text-[var(--color-secondary)] sm:text-[36px]"
                >
                  {srvSec?.heading || 'Personalised Services'}
                </h2>
                <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                  {srvItems.map((card, idx) => {
                    const expImg =
                      card.image ||
                      CALLIRO_ASSETS.explore[card.title] ||
                      CALLIRO_ASSETS.explore['Style Discovery Quiz'];
                    return (
                      <Link key={card.id || `${card.title}-${idx}`} href={card.href} className="group flex flex-col">
                        {expImg && (
                          <div className="aspect-[4/3] w-full overflow-hidden rounded-[2px]">
                            <img
                              src={expImg}
                              alt={card.title}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                            />
                          </div>
                        )}
                        <div className="pt-5">
                          <h3 className="font-display text-2xl font-normal text-[var(--color-secondary)] transition-opacity group-hover:opacity-85">
                            {card.title}
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-secondary)]/80">{card.desc}</p>
                          <span className="mt-3 inline-block border-b border-[var(--color-secondary)]/55 pb-0.5 text-[12px] font-medium text-[var(--color-secondary)] transition-colors group-hover:border-[var(--color-secondary)]">
                            {card.cta}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </Container>
            </section>
          );
        })()}

        {/* S10: Lab Grown Diamond FAQs */}
        {(() => {
          const faqSec = themeSections?.find((s) => s.id === 'sec-faq' || s.type === 'faq_accordion') || null;
          if (faqSec && faqSec.visible === false) return null;
          return (
            <ScrollReveal variant="fade-up">
              <div
                data-section-id={faqSec?.id || 'sec-faq'}
                data-section-type="faq_accordion"
                data-section-label={faqSec?.label || 'FAQ Accordion'}
              >
                <FaqAccordion themeSection={faqSec} />
              </div>
            </ScrollReveal>
          );
        })()}

        {/* S11: Join the Calliro Community — Editable Newsletter Band */}
        {(() => {
          const nlSec = themeSections?.find((s) => s.id === 'sec-newsletter' || s.type === 'newsletter') || null;
          if (nlSec && nlSec.visible === false) return null;
          const nlPlaceholder = String(nlSec?.config?.placeholder || 'Enter your email address');
          return (
            <ScrollReveal variant="fade-up">
              <section
                data-surface="primary"
                data-section-id={nlSec?.id || 'sec-newsletter'}
                data-section-type="newsletter"
                data-section-label={nlSec?.label || 'Newsletter Signup'}
                style={nlSec?.style?.backgroundColor ? { backgroundColor: nlSec.style.backgroundColor } : undefined}
                className="bg-[var(--color-primary)] py-14"
              >
                <Container>
                  <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2">
                    <div>
                      <h2
                        style={nlSec?.style?.headingColor ? { color: nlSec.style.headingColor } : undefined}
                        className="font-display text-[30px] font-normal tracking-[-0.01em] text-[var(--color-secondary)] sm:text-[34px]"
                      >
                        {nlSec?.heading || 'Join the Calliro Community'}
                      </h2>
                      <p className="mt-2 max-w-md text-sm text-[var(--color-secondary)]/80">
                        {nlSec?.body ||
                          'Receive updates on new arrivals, bespoke collections, and private consultation openings.'}
                      </p>
                    </div>
                    <form onSubmit={subscribe} className="space-y-2">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder={nlPlaceholder}
                          className="flex-1 rounded-full border border-transparent bg-[var(--color-secondary)] px-5 py-3 text-sm text-[var(--color-primary)] placeholder:text-[var(--color-primary)]/55 focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary)]/40"
                        />
                        <Button
                          type="submit"
                          variant="ivory"
                          size="md"
                          className="hover:!border-[#FFFFFF]"
                        >
                          {nlSec?.ctaLabel || 'Subscribe'}
                        </Button>
                      </div>
                      {nlStatus && <p className="text-xs text-[var(--color-secondary)]/90">{nlStatus}</p>}
                    </form>
                  </div>
                </Container>
              </section>
            </ScrollReveal>
          );
        })()}
      </main>

      <div data-section-id="sec-footer" data-section-type="footer" data-section-label="Footer">
        <Footer />
      </div>
    </div>
  );
}
