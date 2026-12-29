import { useEffect, useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
<<<<<<< HEAD
=======
import { apiFetch } from '@/lib/api';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
import { useThemeTemplate } from '@/lib/useThemeTemplate';

interface CmsFaqItem {
  id: number;
  question: string;
  answer: string;
  category: string;
}

const FALLBACK_FAQS = [
  {
    q: 'How is pricing structured at Calliro?',
    a: 'Every eligible piece displays an itemized INR breakup covering metal value, diamond value, making charges, and applicable GST. Pricing is shown only once approved rates are configured.',
  },
  {
    q: 'When are certification badges displayed?',
    a: 'IGI, SGL, and BIS hallmark details appear strictly on products backed by verified laboratory or hallmark records in our database.',
  },
  {
    q: 'What are the return, exchange, and buyback terms?',
    a: 'Return windows, lifetime exchange formulas, and buyback policies are published under our Policies section. Contact our concierge for guidance on any piece.',
  },
  {
    q: 'How can I book a private consultation?',
    a: 'Use our Appointments page to request a one-on-one Video Call or Experience Center visit at your preferred date and slot.',
  },
];

export default function FaqsPage() {
<<<<<<< HEAD
  const { sections: templateSections } = useThemeTemplate('page', 'faqs');
  const mainSection =
    templateSections.find((s) => s.id === 'page-content' || s.type === 'rich_text') || null;
=======
  const { sections: templateSections, seo } = useThemeTemplate('page', 'faqs');
  const [cmsFaqs, setCmsFaqs] = useState<CmsFaqItem[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('All');

  useDocumentMeta(
    seo?.metaTitle || 'FAQs | Calliro by Hanvika',
    seo?.metaDescription ||
      'Frequently asked questions about Calliro lab-grown diamond jewellery, pricing, certification, and appointments.'
  );

  useEffect(() => {
    apiFetch<CmsFaqItem[]>('/cms/faqs')
      .then((res) => {
        if (Array.isArray(res.data)) setCmsFaqs(res.data);
      })
      .catch(() => setCmsFaqs([]));
  }, []);

  const hasLiveFaqs = cmsFaqs.length > 0;
  const categories = hasLiveFaqs
    ? ['All', ...Array.from(new Set(cmsFaqs.map((f) => f.category || 'General')))]
    : [];

  const visibleFaqs = hasLiveFaqs
    ? cmsFaqs
        .filter((f) => activeCategory === 'All' || (f.category || 'General') === activeCategory)
        .map((f) => ({ q: f.question, a: f.answer }))
    : FALLBACK_FAQS;

>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-20">
<<<<<<< HEAD
        <Container className="max-w-3xl">
          <div
            data-section-id={mainSection?.id || 'page-content'}
            data-section-type={mainSection?.type || 'rich_text'}
            data-section-label={mainSection?.label || 'Page Content'}
          >
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-champagne-dark">
              {mainSection?.eyebrow || 'Guidance'}
            </p>
            <h1 className="font-display text-3xl font-normal text-ink sm:text-5xl">
              {mainSection?.heading || 'FAQs'}
            </h1>
            {mainSection?.body && (
              <p className="mt-3 text-sm leading-relaxed text-stone">{mainSection.body}</p>
            )}
          </div>
          <div className="mt-12 divide-y divide-hairline border-y border-hairline">
            {FAQS.map((item) => (
=======
        <Container
          className="max-w-3xl"
          data-section-id="page-faqs"
          data-section-type="faq_accordion"
          data-section-label="FAQs Content"
        >
          <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-champagne-dark">
            Guidance
          </p>
          <h1 className="font-display text-3xl font-normal text-ink sm:text-5xl">FAQs</h1>

          {categories.length > 2 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`cursor-pointer rounded-full border px-4 py-1.5 text-[12px] font-medium transition-colors ${
                    activeCategory === cat
                      ? 'border-[#003049] bg-[#003049] text-white'
                      : 'border-[color:var(--color-hairline)] bg-white text-[#003049] hover:border-[#003049]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          <div className="mt-10 divide-y divide-hairline border-y border-hairline">
            {visibleFaqs.map((item) => (
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
              <div key={item.q} className="py-6">
                <h2 className="font-display text-2xl font-normal text-ink">{item.q}</h2>
                <p className="mt-2 text-sm leading-relaxed text-stone">{item.a}</p>
              </div>
            ))}
          </div>
        </Container>
<<<<<<< HEAD
        <TemplateRenderer
          sections={templateSections}
          excludeTypes={mainSection ? ['rich_text'] : []}
        />
=======
        <TemplateRenderer sections={templateSections} />
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
      </main>
      <Footer />
    </div>
  );
}
