import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { Calendar, Gem, IndianRupee, ShieldCheck } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { HeroCarousel, type CmsHeroInput } from '@/components/home/HeroCarousel';
import { CollectionsCoverflow } from '@/components/home/CollectionsCoverflow';
import { DiamondShapesSection } from '@/components/home/DiamondShapesSection';
import { CuratedLooksSection } from '@/components/home/CuratedLooksSection';
import { BrandPromisesSection } from '@/components/home/BrandPromisesSection';
import { FaqAccordion } from '@/components/home/FaqAccordion';
import { ProductCard } from '@/components/catalog/ProductCard';
import { apiFetch } from '@/lib/api';
import { CALLIRO_ASSETS, getCategoryImage } from '@/lib/assets';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import type { Category, ProductListItem } from '@/types';
import { applyThemeTokensToDocument, type ThemeSection, type ThemeSettings } from '@/types/theme';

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
    'Calliro by Harvika — Contemporary Indian lab-grown diamond fine jewellery with transparent INR pricing.'
  );

  const [categories, setCategories] = useState<Category[]>([]);
  const [cmsSections, setCmsSections] = useState<CmsHeroInput[]>([]);
  const [activeTab, setActiveTab] = useState('all');
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [email, setEmail] = useState('');
  const [nlStatus, setNlStatus] = useState<string | null>(null);
  const [themeSections, setThemeSections] = useState<ThemeSection[] | null>(null);
  const [previewHeroSlideIdx, setPreviewHeroSlideIdx] = useState<number | undefined>(undefined);

  useEffect(() => {
    Promise.all([
      apiFetch<Category[]>('/categories'),
      apiFetch<CmsHeroInput[]>('/cms/home'),
      apiFetch<{ sections: ThemeSection[]; settings?: Partial<ThemeSettings> | null }>('/cms/theme/home').catch(() => ({ data: { sections: [], settings: null } })),
    ])
      .then(([catRes, cmsRes, themeRes]) => {
        setCategories(catRes.data);
        setCmsSections(cmsRes.data);
        if (themeRes.data?.sections && themeRes.data.sections.length > 0) {
          setThemeSections(themeRes.data.sections);
        }
        if (themeRes.data?.settings) {
          applyThemeTokensToDocument(themeRes.data.settings);
        }
      })
      .catch(() => {});
  }, []);

  // Real-time live preview sync from /admin/theme iframe parent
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
        if (Array.isArray(event.data.sections)) {
          setThemeSections(event.data.sections);
        }
        if (event.data.settings) {
          applyThemeTokensToDocument(event.data.settings);
        }
        if (typeof event.data.activeHeroSlideIndex === 'number') {
          setPreviewHeroSlideIdx(event.data.activeHeroSlideIndex);
        }
      }
    };
    window.addEventListener('message', onMessage);
    // Tell parent customizer we are ready to receive live draft state
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'CALLIRO_PREVIEW_READY' }, window.location.origin);
    }
    return () => {
      window.removeEventListener('message', onMessage);
      document.documentElement.classList.remove('no-scrollbar');
      document.body.classList.remove('no-scrollbar');
    };
  }, []);

  const heroSection = themeSections?.find((s) => s.type === 'hero');
  const heroVisible = heroSection ? heroSection.visible !== false : true;

  useEffect(() => {
    const query = activeTab === 'all' ? '?limit=4' : `?category=${encodeURIComponent(activeTab)}&limit=4`;
    apiFetch<ProductListItem[]>(`/products${query}`)
      .then((res) => setProducts(res.data))
      .catch(() => setProducts([]));
  }, [activeTab]);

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
      <Header />

      <main className="flex-1">
        {/* S1: Full-width Hero Banner Carousel */}
        {heroVisible && (
          <HeroCarousel
            cmsHeroes={cmsSections}
            themeSlides={heroSection?.slides}
            autoplay={heroSection?.autoplay ?? true}
            intervalSeconds={heroSection?.intervalSeconds ?? 6}
            activeSlideIndex={previewHeroSlideIdx}
            sectionStyle={heroSection?.style}
            sectionAdvanced={heroSection?.advanced}
          />
        )}

        {/* S2: 96px 4-Col Trust Strip */}
        <section className="border-b border-hairline bg-white">
          <Container className="grid min-h-[96px] grid-cols-2 items-center gap-4 py-5 md:grid-cols-4">
            <div className="flex items-center justify-center gap-2.5 text-xs font-medium text-ink">
              <Gem className="h-5 w-5 shrink-0 stroke-[1.4] text-heritage" />
              <span>Lab-Grown Diamond Jewellery</span>
            </div>
            <div className="flex items-center justify-center gap-2.5 text-xs font-medium text-ink">
              <ShieldCheck className="h-5 w-5 shrink-0 stroke-[1.4] text-heritage" />
              <span>Verified Certificates Only</span>
            </div>
            <div className="flex items-center justify-center gap-2.5 text-xs font-medium text-ink">
              <IndianRupee className="h-5 w-5 shrink-0 stroke-[1.4] text-heritage" />
              <span>Clear INR Price Breakup</span>
            </div>
            <div className="flex items-center justify-center gap-2.5 text-xs font-medium text-ink">
              <Calendar className="h-5 w-5 shrink-0 stroke-[1.4] text-heritage" />
              <span>Private Video Appointments</span>
            </div>
          </Container>
        </section>

        {/* S3: Shop Diamond Jewellery Online — Original Editorial 12-Col Grid */}
        <section className="bg-white py-16">
          <Container>
            <div className="mb-10 flex flex-col items-center text-center">
              <h2 className="font-display text-[32px] font-normal leading-tight tracking-[-0.01em] text-ink sm:text-[40px]">
                Shop Diamond Jewellery Online
              </h2>
              <p className="mt-2 max-w-md font-sans text-xs text-stone sm:text-sm">
                Explore every Calliro silhouette crafted for everyday wear and lasting milestones.
              </p>
            </div>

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
                        className={`group relative block overflow-hidden rounded-[6px] bg-[#F6F1E5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-heritage focus-visible:ring-offset-2 ${item.mobileSpan} ${item.mdSpan} ${item.lgSpan} ${item.height}`}
                      >
                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt={item.cat.name}
                            loading="lazy"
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

        {/* S4: Signature Collections — Layered Coverflow Carousel */}
        <Reveal>
          <CollectionsCoverflow
            categories={SIGNATURE_COLLECTIONS}
            title="Signature Collections"
            subtitle="Discover signature silhouettes crafted for everyday wear and lasting milestones."
          />
        </Reveal>

        {/* S5: Featured Product Tabs + 1:1 Square Product Cards */}
        <section className="bg-white py-14">
          <Container>
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <h2 className="font-display text-[30px] font-normal tracking-[-0.01em] text-ink sm:text-[36px]">
                Diamond Jewellery
              </h2>
              <div className="flex flex-wrap gap-5 border-b border-hairline">
                {PRODUCT_TABS.map((t) => (
                  <button
                    key={t.slug}
                    type="button"
                    onClick={() => setActiveTab(t.slug)}
                    className={`border-b-2 pb-2 text-xs font-medium transition-colors ${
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

            {products.length > 0 ? (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            ) : (
              <div className="border-y border-hairline px-6 py-16 text-center">
                <p className="font-display text-2xl font-normal text-ink">No Published Products Yet</p>
                <p className="mt-1.5 text-xs text-stone">
                  Genuine products published via the Calliro Admin Panel will automatically appear here.
                </p>
              </div>
            )}

            <div className="mt-8 text-center">
              <Link
                href="/jewelry"
                className={buttonClasses('primary', 'lg')}
              >
                View All Jewellery
              </Link>
            </div>
          </Container>
        </section>

        {/* S6: Diamond by Shapes and Cuts — 8-Col Warm Blush */}
        <Reveal>
          <DiamondShapesSection />
        </Reveal>

        {/* S6.5: Curated Diamond Looks For You — Interactive Shop-the-Look Hotspots */}
        <Reveal>
          <CuratedLooksSection />
        </Reveal>

        {/* S7: 44px Primary Marquee Strip */}
        <div className="overflow-hidden border-y border-hairline bg-[#F6F1E5] py-3 text-[11px] font-medium tracking-[0.06em] text-heritage">
          <div className="animate-marquee">
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((txt, i) => (
              <span key={i} className="mx-8 whitespace-nowrap">
                {txt} <span className="ml-8 text-champagne">•</span>
              </span>
            ))}
          </div>
        </div>

        {/* S8: Diamond Jewellery by Occasion — 4-Col Tall Portrait */}
        <section className="bg-white py-14">
          <Container>
            <h2 className="mb-8 text-center font-display text-[30px] font-normal tracking-[-0.01em] text-ink sm:text-[36px]">
              Diamond Jewellery by Occasion
            </h2>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
              {OCCASIONS.map((o) => {
                const occImg = CALLIRO_ASSETS.occasions[o.name];
                return (
                  <Link
                    key={o.name}
                    href={`/search?q=${encodeURIComponent(o.q)}`}
                    className="group relative flex aspect-[5/7] flex-col justify-end overflow-hidden rounded-[2px] bg-[#F6F1E5] p-4 sm:p-6"
                  >
                    {occImg && (
                      <>
                        <img
                          src={occImg}
                          alt={o.name}
                          loading="lazy"
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                      </>
                    )}
                    <h3 className={`relative z-10 break-words font-display text-lg font-normal leading-tight sm:text-2xl lg:text-3xl ${occImg ? 'text-white' : 'text-ink group-hover:text-heritage'}`}>
                      {o.name}
                    </h3>
                    <p className={`relative z-10 mt-1 text-[11px] leading-snug sm:text-xs ${occImg ? 'text-white/85' : 'text-stone'}`}>{o.note}</p>
                  </Link>
                );
              })}
            </div>
          </Container>
        </section>

        {/* S8.5: Calliro Promises — 6-Col Trust Medallion Strip */}
        <Reveal>
          <BrandPromisesSection />
        </Reveal>

        {/* S9: Personalised Services — Open Editorial 3-Column Layout */}
        <section className="bg-[#F6F1E5] py-16">
          <Container>
            <h2 className="mb-10 text-center font-display text-[30px] font-normal tracking-[-0.01em] text-ink sm:text-[36px]">
              Personalised Services
            </h2>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
              {[
                {
                  title: 'Virtual Consultation',
                  desc: 'Connect with a Calliro specialist via video call before selecting your piece.',
                  cta: 'Schedule a call',
                  href: '/appointments',
                },
                {
                  title: 'Custom Ring Studio',
                  desc: 'Choose your setting, metal purity, diamond shape, carat, and engraving.',
                  cta: 'Start designing',
                  href: '/custom-ring-builder',
                },
                {
                  title: 'Style Guide Quiz',
                  desc: 'Match your occasion and preference against live Calliro catalogue records.',
                  cta: 'Take the quiz',
                  href: '/style-quiz',
                },
              ].map((card) => {
                const expImg = CALLIRO_ASSETS.explore[card.title] || CALLIRO_ASSETS.explore['Style Discovery Quiz'];
                return (
                  <Link key={card.title} href={card.href} className="group flex flex-col">
                    {expImg && (
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-[2px]">
                        <img
                          src={expImg}
                          alt={card.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                        />
                      </div>
                    )}
                    <div className="pt-5">
                      <h3 className="font-display text-2xl font-normal text-ink group-hover:text-heritage">
                        {card.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-stone">{card.desc}</p>
                      <span className="mt-3 inline-block border-b border-heritage/60 pb-0.5 text-[12px] font-medium text-heritage transition-colors group-hover:border-ink group-hover:text-ink">
                        {card.cta}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Container>
        </section>

        {/* S10: Lab Grown Diamond FAQs */}
        <FaqAccordion />

        {/* S11: Join the Calliro Community — Primary Newsletter Band */}
        <section className="bg-[#F6F1E5] py-14">
          <Container>
            <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2">
              <div>
                <h2 className="font-display text-[30px] font-normal tracking-[-0.01em] text-ink sm:text-[34px]">
                  Join the Calliro Community
                </h2>
                <p className="mt-2 max-w-md text-sm text-stone">
                  Receive updates on new arrivals, bespoke collections, and private consultation
                  openings.
                </p>
              </div>
              <form onSubmit={subscribe} className="space-y-2">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="flex-1 rounded-full border border-hairline bg-white px-5 py-3 text-sm text-ink focus:border-heritage focus:outline-none"
                  />
                  <Button type="submit" variant="primary" size="md">
                    Subscribe
                  </Button>
                </div>
                {nlStatus && <p className="text-xs text-heritage">{nlStatus}</p>}
              </form>
            </div>
          </Container>
        </section>
      </main>

      <Footer />
    </div>
  );
}
