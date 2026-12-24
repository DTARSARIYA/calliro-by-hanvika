import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { Calendar, Gem, ShieldCheck, Sparkles } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { HeroCarousel, type CmsHeroInput } from '@/components/home/HeroCarousel';
import { DiamondShapesSection } from '@/components/home/DiamondShapesSection';
import { FaqAccordion } from '@/components/home/FaqAccordion';
import { ProductCard } from '@/components/catalog/ProductCard';
import { apiFetch } from '@/lib/api';
import { CALLIRO_ASSETS, getCategoryImage } from '@/lib/assets';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import type { Category, ProductListItem } from '@/types';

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
  'Lab-Grown Diamond Fine Jewellery',
  'Transparent INR Price Breakup',
  'Dedicated Video Consultation',
  'Certified Records Verified Only',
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

  useEffect(() => {
    Promise.all([apiFetch<Category[]>('/categories'), apiFetch<CmsHeroInput[]>('/cms/home')])
      .then(([catRes, cmsRes]) => {
        setCategories(catRes.data);
        setCmsSections(cmsRes.data);
      })
      .catch(() => {});
  }, []);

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
        <HeroCarousel cmsHeroes={cmsSections} />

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
              <Sparkles className="h-5 w-5 shrink-0 stroke-[1.4] text-heritage" />
              <span>Transparent INR Breakup</span>
            </div>
            <div className="flex items-center justify-center gap-2.5 text-xs font-medium text-ink">
              <Calendar className="h-5 w-5 shrink-0 stroke-[1.4] text-heritage" />
              <span>Private Specialist Guidance</span>
            </div>
          </Container>
        </section>

        {/* S3: Shop Diamond Jewellery Online — 4x2 Portrait Grid */}
        <section className="bg-white py-14">
          <Container>
            <h2 className="mb-8 text-center font-display text-[28px] font-semibold text-ink sm:text-[31.5px]">
              Shop Diamond Jewellery Online
            </h2>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {categories.map((cat) => {
                const imgSrc = cat.imageUrl || getCategoryImage(cat.slug);
                return (
                  <Link
                    key={cat.id}
                    href={`/jewelry/${cat.slug}`}
                    className="group flex flex-col overflow-hidden rounded-lg border border-hairline bg-[#F6F1E7] transition-colors hover:border-heritage"
                  >
                    <div className="relative flex aspect-[6/7] w-full flex-col items-center justify-end overflow-hidden p-5 text-center">
                      {imgSrc ? (
                        <>
                          <img
                            src={imgSrc}
                            alt={cat.name}
                            loading="lazy"
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                          <h3 className="relative z-10 font-display text-2xl font-medium text-white">
                            {cat.name}
                          </h3>
                          <span className="relative z-10 mt-1 text-[10px] uppercase tracking-[0.14em] text-white/90">
                            Explore →
                          </span>
                        </>
                      ) : (
                        <>
                          <Gem className="mb-auto mt-auto h-10 w-10 stroke-[1] text-heritage/35 transition-transform duration-300 group-hover:scale-110" />
                          <h3 className="font-display text-2xl font-medium text-ink group-hover:text-heritage">
                            {cat.name}
                          </h3>
                          <span className="mt-1 text-[10px] uppercase tracking-[0.14em] text-stone">
                            Explore →
                          </span>
                        </>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </Container>
        </section>

        {/* S4: Signature Collections — 2-Col Asymmetric Bento */}
        <section className="bg-white py-10">
          <Container>
            <h2 className="mb-8 text-center font-display text-[28px] font-semibold text-ink sm:text-[31.5px]">
              Signature Collections
            </h2>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Link
                href="/jewelry/solitaires"
                className="group relative flex min-h-[340px] flex-col justify-end overflow-hidden rounded-lg bg-heritage p-8 text-white lg:aspect-square"
              >
                <img
                  src={CALLIRO_ASSETS.signature.solitaires}
                  alt="Solitaires"
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
                <p className="relative z-10 text-[10px] uppercase tracking-[0.22em] text-[#E8D6B3]">Signature Edit</p>
                <h3 className="relative z-10 mt-2 font-display text-4xl font-medium">Solitaires</h3>
                <p className="relative z-10 mt-2 max-w-xs text-xs text-white/85">
                  Timeless single-diamond silhouettes crafted for everyday brilliance.
                </p>
                <span className="relative z-10 mt-4 text-[11px] uppercase tracking-[0.14em] underline underline-offset-4">
                  Explore Solitaires
                </span>
              </Link>

              <div className="grid grid-cols-1 gap-4">
                <Link
                  href="/jewelry/engagement-rings"
                  className="group relative flex min-h-[200px] flex-col justify-end overflow-hidden rounded-lg border border-hairline bg-[#F6F1E7] p-8 transition-colors hover:border-heritage lg:aspect-[2.04/1]"
                >
                  <img
                    src={CALLIRO_ASSETS.signature.engagement}
                    alt="Engagement Rings"
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />
                  <p className="relative z-10 text-[10px] uppercase tracking-[0.22em] text-[#E8D6B3]">Bridal</p>
                  <h3 className="relative z-10 mt-1 font-display text-3xl font-medium text-white">Engagement Rings</h3>
                  <span className="relative z-10 mt-3 text-[11px] uppercase tracking-[0.14em] text-white underline underline-offset-4">
                    Explore Rings
                  </span>
                </Link>
                <Link
                  href="/jewelry/mangalsutras"
                  className="group relative flex min-h-[200px] flex-col justify-end overflow-hidden rounded-lg border border-hairline bg-[#FEF5F1] p-8 transition-colors hover:border-heritage lg:aspect-[2.04/1]"
                >
                  <img
                    src={CALLIRO_ASSETS.signature.mangalsutras}
                    alt="Modern Mangalsutras"
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />
                  <p className="relative z-10 text-[10px] uppercase tracking-[0.22em] text-[#E8D6B3]">Heritage</p>
                  <h3 className="relative z-10 mt-1 font-display text-3xl font-medium text-white">Modern Mangalsutras</h3>
                  <span className="relative z-10 mt-3 text-[11px] uppercase tracking-[0.14em] text-white underline underline-offset-4">
                    Explore Mangalsutras
                  </span>
                </Link>
              </div>
            </div>
          </Container>
        </section>

        {/* S5: Featured Product Tabs + 1:1 Square Product Cards */}
        <section className="bg-white py-14">
          <Container>
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <h2 className="font-display text-[28px] font-semibold text-ink sm:text-[31.5px]">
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
              <div className="rounded-lg border border-dashed border-hairline bg-[#F7F7F7] px-6 py-14 text-center">
                <p className="font-display text-2xl text-ink">No Published Products Yet</p>
                <p className="mt-1.5 text-xs text-stone">
                  Genuine products published via the Calliro Admin Panel will automatically populate here.
                </p>
              </div>
            )}

            <div className="mt-8 text-center">
              <Link
                href="/jewelry"
                className="inline-flex rounded bg-heritage px-8 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-ink"
              >
                Shop All Jewellery
              </Link>
            </div>
          </Container>
        </section>

        {/* S6: Diamond by Shapes and Cuts — 8-Col Warm Blush */}
        <DiamondShapesSection />

        {/* S7: 46px Primary Marquee Strip */}
        <div className="overflow-hidden border-y border-hairline bg-[#F6F1E5] py-3 text-[11px] font-medium uppercase tracking-[0.18em] text-heritage">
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
            <h2 className="mb-8 text-center font-display text-[28px] font-semibold text-ink sm:text-[31.5px]">
              Diamond Jewellery by Occasion
            </h2>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {OCCASIONS.map((o) => {
                const occImg = CALLIRO_ASSETS.occasions[o.name];
                return (
                  <Link
                    key={o.name}
                    href={`/search?q=${encodeURIComponent(o.q)}`}
                    className="group relative flex aspect-[5/7] flex-col justify-end overflow-hidden rounded-lg border border-hairline bg-[#F6F1E7] p-6 transition-colors hover:border-heritage"
                  >
                    {occImg && (
                      <>
                        <img
                          src={occImg}
                          alt={o.name}
                          loading="lazy"
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                      </>
                    )}
                    <h3 className={`relative z-10 font-display text-3xl font-medium ${occImg ? 'text-white' : 'text-ink group-hover:text-heritage'}`}>
                      {o.name}
                    </h3>
                    <p className={`relative z-10 mt-1 text-xs ${occImg ? 'text-white/85' : 'text-stone'}`}>{o.note}</p>
                  </Link>
                );
              })}
            </div>
          </Container>
        </section>

        {/* S9: More Ways To Explore Calliro — 3-Col Primary Band */}
        <section className="bg-[#F6F1E5] py-14">
          <Container>
            <h2 className="mb-8 text-center font-display text-[28px] font-semibold text-ink sm:text-[31.5px]">
              More Ways To Explore Calliro
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                {
                  title: 'Virtual Consultation',
                  desc: 'Connect with a Calliro specialist via video call before selecting your piece.',
                  cta: 'Schedule Video Call',
                  href: '/appointments',
                },
                {
                  title: 'Custom Ring Studio',
                  desc: 'Choose your setting, metal purity, diamond shape, carat, and engraving.',
                  cta: 'Build Your Ring',
                  href: '/custom-ring-builder',
                },
                {
                  title: 'Style Discovery Quiz',
                  desc: 'Match your occasion and preference against live Calliro catalogue records.',
                  cta: 'Take Style Quiz',
                  href: '/style-quiz',
                },
              ].map((card) => {
                const expImg = CALLIRO_ASSETS.explore[card.title];
                return (
                  <div key={card.title} className="flex flex-col justify-between overflow-hidden rounded-lg border border-hairline bg-white">
                    {expImg && (
                      <div className="aspect-[4/3] w-full overflow-hidden">
                        <img
                          src={expImg}
                          alt={card.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                        />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col justify-between p-7">
                      <div>
                        <h3 className="font-display text-2xl font-medium text-ink">{card.title}</h3>
                        <p className="mt-2 text-xs leading-relaxed text-stone">{card.desc}</p>
                      </div>
                      <Link
                        href={card.href}
                        className="mt-6 inline-flex w-fit rounded border border-heritage px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-heritage transition-colors hover:bg-heritage hover:text-white"
                      >
                        {card.cta}
                      </Link>
                    </div>
                  </div>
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
                <h2 className="font-display text-[31px] font-semibold text-ink">
                  Join the Calliro Community
                </h2>
                <p className="mt-2 max-w-md text-sm text-stone">
                  Receive updates on new arrivals, bespoke collections, and private consultation
                  openings.
                </p>
              </div>
              <form onSubmit={subscribe} className="space-y-2">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="flex-1 rounded border border-hairline bg-white px-4 py-3 text-sm text-ink focus:border-heritage focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded bg-heritage px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-white hover:bg-ink"
                  >
                    Subscribe
                  </button>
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
