import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { ArrowRight, Calendar, Gem, ShieldCheck, Sparkles } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Reveal } from '@/components/ui/Reveal';
import { HeroCarousel, type CmsHeroInput } from '@/components/home/HeroCarousel';
import { DiamondShapesSection } from '@/components/home/DiamondShapesSection';
import { FaqAccordion } from '@/components/home/FaqAccordion';
import { ProductCard } from '@/components/catalog/ProductCard';
import { apiFetch } from '@/lib/api';
import { CALLIRO_ASSETS, getCategoryImage } from '@/lib/assets';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import type { Category, ProductListItem } from '@/types';

const OCCASIONS = [
  { name: 'Everyday Luxury', desc: 'Refined daily lab-grown diamond silhouettes crafted for effortless wear.', image: CALLIRO_ASSETS.categories.earrings },
  { name: 'Bridal', desc: 'Timeless solitaires, engagement rings, and heritage pieces for milestones.', image: CALLIRO_ASSETS.categories.solitaires },
  { name: 'Festive', desc: 'Luminous celebrations rooted in contemporary Indian grace.', image: CALLIRO_ASSETS.categories.necklaces },
  { name: 'Gifting', desc: 'Thoughtful keepsakes for anniversaries, weddings, and treasured moments.', image: CALLIRO_ASSETS.categories.bracelets },
];

export default function HomePage() {
  useDocumentMeta(
    'Contemporary Indian Lab-Grown Diamond Fine Jewellery',
    'Calliro by Harvika — Modern heritage lab-grown diamond fine jewellery with transparent INR pricing.'
  );

  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<ProductListItem[]>([]);
  const [cmsSections, setCmsSections] = useState<CmsHeroInput[]>([]);

  useEffect(() => {
    Promise.all([
      apiFetch<Category[]>('/categories'),
      apiFetch<ProductListItem[]>('/products?limit=4'),
      apiFetch<CmsHeroInput[]>('/cms/home'),
    ])
      .then(([catRes, prodRes, cmsRes]) => {
        setCategories(catRes.data);
        setFeatured(prodRes.data);
        setCmsSections(cmsRes.data);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <Header />
      <main className="flex-1">
        <HeroCarousel cmsHeroes={cmsSections} />

        {cmsSections.length > 0 && (
          <section className="bg-heritage py-10 text-ivory">
            <Container className="space-y-6">
              {cmsSections.map((sec) => (
                <Reveal key={sec.id}>
                  <div className="flex flex-col items-start justify-between gap-4 border-b border-ivory/15 pb-6 last:border-b-0 last:pb-0 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.22em] text-[#E8D6B3]">
                        {sec.sectionType}
                      </p>
                      {sec.title && <h2 className="mt-1 font-display text-3xl">{sec.title}</h2>}
                      {sec.subtitle && <p className="mt-1 text-xs text-ivory/75">{sec.subtitle}</p>}
                    </div>
                    {sec.ctaHref && sec.ctaLabel && (
                      <Link
                        href={sec.ctaHref}
                        className="inline-flex items-center border border-champagne bg-champagne px-6 py-2.5 text-[11px] font-medium uppercase tracking-[0.15em] text-surface hover:bg-champagne-dark"
                      >
                        {sec.ctaLabel}
                      </Link>
                    )}
                  </div>
                </Reveal>
              ))}
            </Container>
          </section>
        )}

        <section className="py-20">
          <Container>
            <Reveal>
              <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <SectionHeading
                  align="left"
                  eyebrow="Signature Categories"
                  title="Curated Fine Jewellery"
                  subtitle="Explore all 11 India collections — from everyday solitaires to heirloom mangalsutras."
                />
                <Link
                  href="/jewelry"
                  className="link-underline inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-ink hover:text-heritage"
                >
                  View All Jewellery <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Reveal>

            {categories.length > 0 && (
              <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
                {categories.map((cat, idx) => (
                  <Reveal key={cat.id} delayMs={Math.min(idx * 50, 320)}>
                    <Link href={`/jewelry/${cat.slug}`} className="group block">
                      <div className="aspect-[4/5] w-full overflow-hidden border border-hairline bg-surface">
                        <img
                          src={cat.imageUrl || getCategoryImage(cat.slug)}
                          alt={`${cat.name} — illustrative preview`}
                          loading="lazy"
                          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-107"
                        />
                      </div>
                      <div className="mt-3 flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-2xl font-normal text-ink transition-colors group-hover:text-heritage">
                          {cat.name}
                        </h3>
                        <span className="text-xs text-stone transition-transform duration-300 group-hover:translate-x-1 group-hover:text-heritage">
                          →
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            )}
          </Container>
        </section>

        <DiamondShapesSection />

        {featured.length > 0 && (
          <section className="py-20">
            <Container>
              <Reveal>
                <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <SectionHeading align="left" eyebrow="From Our Vault" title="Featured Creations" />
                  <Link href="/compare" className="link-underline inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-stone hover:text-ink">
                    Compare Pieces <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Reveal>
              <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                {featured.map((p, idx) => (
                  <Reveal key={p.id} delayMs={idx * 70}>
                    <ProductCard product={p} />
                  </Reveal>
                ))}
              </div>
            </Container>
          </section>
        )}

        <section className="border-t border-hairline bg-surface py-20">
          <Container>
            <Reveal>
              <SectionHeading eyebrow="Dressed for Every Chapter" title="Shop by Occasion" />
            </Reveal>
            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {OCCASIONS.map((occ, idx) => (
                <Reveal key={occ.name} delayMs={idx * 70}>
                  <Link
                    href={`/search?q=${encodeURIComponent(occ.name)}`}
                    className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden bg-ink p-6"
                  >
                    <img
                      src={occ.image}
                      alt={occ.name}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-107"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent" />
                    <div className="relative z-10 transition-transform duration-300 group-hover:-translate-y-1">
                      <h3 className="font-display text-3xl font-normal text-ivory">{occ.name}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-ivory/80">{occ.desc}</p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#E8D6B3]">
                        Discover <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </Container>
        </section>

        <section className="bg-heritage text-ivory">
          <div className="grid grid-cols-1 lg:grid-cols-2">
            <Reveal className="flex flex-col justify-center px-6 py-16 sm:px-14 lg:px-20">
              <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#E8D6B3]">
                Bespoke Studio
              </p>
              <h2 className="mt-4 font-display text-4xl font-normal leading-tight sm:text-5xl">
                Design a Ring Uniquely Yours.
              </h2>
              <p className="mt-5 max-w-md text-sm leading-relaxed text-ivory/80">
                Select your setting style, metal purity, diamond shape, carat weight, and personal
                engraving. Preview proportions with our carat visualizer and submit your design for
                a verified specialist quotation.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/custom-ring-builder"
                  className="inline-flex items-center gap-2 bg-champagne px-7 py-3.5 text-[11px] font-medium uppercase tracking-[0.18em] text-surface hover:bg-champagne-dark"
                >
                  Open Ring Builder <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/appointments"
                  className="inline-flex items-center border border-ivory/40 px-7 py-3.5 text-[11px] font-medium uppercase tracking-[0.18em] text-ivory hover:bg-ivory/10"
                >
                  Book Consultation
                </Link>
              </div>
            </Reveal>
            <div className="aspect-[4/3] w-full overflow-hidden lg:aspect-auto lg:min-h-[480px]">
              <img
                src={CALLIRO_ASSETS.customStudio}
                alt="Calliro bespoke diamond ring atelier tray"
                loading="lazy"
                className="h-full w-full object-cover object-center transition-transform duration-1000 hover:scale-105"
              />
            </div>
          </div>
        </section>

        <section className="border-b border-hairline bg-surface py-16">
          <Container>
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              <Reveal delayMs={0} className="space-y-3">
                <Gem className="h-6 w-6 stroke-[1.3] text-champagne-dark" />
                <h3 className="font-display text-2xl text-ink">Lab-Grown Excellence</h3>
                <p className="text-xs leading-relaxed text-stone">
                  Fine diamonds created with modern precision for enduring brilliance and daily wear.
                </p>
              </Reveal>
              <Reveal delayMs={70} className="space-y-3">
                <ShieldCheck className="h-6 w-6 stroke-[1.3] text-champagne-dark" />
                <h3 className="font-display text-2xl text-ink">Verified Credentials</h3>
                <p className="text-xs leading-relaxed text-stone">
                  Lab certificates and hallmark codes are displayed strictly for verified records.
                </p>
              </Reveal>
              <Reveal delayMs={140} className="space-y-3">
                <Sparkles className="h-6 w-6 stroke-[1.3] text-champagne-dark" />
                <h3 className="font-display text-2xl text-ink">Transparent Breakup</h3>
                <p className="text-xs leading-relaxed text-stone">
                  Clear visibility across metal, diamond, making charges, and GST in INR (₹).
                </p>
              </Reveal>
              <Reveal delayMs={210} className="space-y-3">
                <Calendar className="h-6 w-6 stroke-[1.3] text-champagne-dark" />
                <h3 className="font-display text-2xl text-ink">Personal Concierge</h3>
                <p className="text-xs leading-relaxed text-stone">
                  One-on-one video calls and Experience Center appointments tailored to your timeline.
                </p>
              </Reveal>
            </div>
          </Container>
        </section>

        <FaqAccordion />
      </main>
      <Footer />
    </div>
  );
}
