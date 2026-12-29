import { useEffect, useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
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
  const { sections: templateSections } = useThemeTemplate('page', 'faqs');
  const mainSection =
    templateSections.find((s) => s.id === 'page-content' || s.type === 'rich_text') || null;
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-20">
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
            {FALLBACK_FAQS.map((item) => (
              <div key={item.q} className="py-6">
                <h2 className="font-display text-2xl font-normal text-ink">{item.q}</h2>
                <p className="mt-2 text-sm leading-relaxed text-stone">{item.a}</p>
              </div>
            ))}
          </div>
        </Container>
        <TemplateRenderer
          sections={templateSections}
          excludeTypes={mainSection ? ['rich_text'] : []}
        />
      </main>
      <Footer />
    </div>
  );
}
