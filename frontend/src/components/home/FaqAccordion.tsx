import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import type { ThemeSection } from '@/types/theme';

const ITEMS = [
  {
    q: 'How is jewellery priced at Calliro by Hanvika?',
    a: 'Every eligible product displays a transparent INR (₹) breakup covering metal value, diamond value, making charges, and applicable GST. Live prices appear only once approved rates are configured.',
  },
  {
    q: 'When are IGI, SGL, and BIS hallmark badges shown?',
    a: 'Certification and hallmark badges are displayed strictly on pieces linked to verified laboratory or hallmark records in our database.',
  },
  {
    q: 'Can I request a custom engagement ring?',
    a: 'Yes. Use our Custom Ring Builder to choose setting style, metal purity, diamond shape, carat weight, and ring size, then submit your design for a specialist quote.',
  },
  {
    q: 'What are the return, exchange, and buyback terms?',
    a: 'Exact return windows, lifetime exchange formulas, and buyback percentages are pending final client approval and will be published inside our Policies section.',
  },
];

export function FaqAccordion({ themeSection = null }: { themeSection?: ThemeSection | null }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const customItems = Array.isArray(themeSection?.config?.items) && themeSection.config.items.length > 0
    ? (themeSection.config.items as Array<{ q: string; a: string }>)
    : ITEMS;

  return (
    <section
      style={themeSection?.style?.backgroundColor ? { backgroundColor: themeSection.style.backgroundColor } : undefined}
      className="bg-white py-16"
    >
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <h2
              style={themeSection?.style?.headingColor ? { color: themeSection.style.headingColor } : undefined}
              className="font-display text-[30px] font-normal leading-tight tracking-[-0.01em] text-ink sm:text-[34px]"
            >
              {themeSection?.heading || 'Frequently Asked Questions'}
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-stone">
              {themeSection?.body ||
                'Common questions about lab-grown diamonds, pricing, certifications, and appointments.'}
            </p>
          </div>

          <div className="divide-y divide-[var(--color-primary-subtle)] border-y border-[var(--color-primary-subtle)] lg:col-span-7">
            {customItems.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="group flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left transition-colors"
                  >
                    <span className="text-[16px] font-medium text-ink transition-colors group-hover:text-heritage">{item.q}</span>
                    {isOpen ? (
                      <Minus className="h-4 w-4 shrink-0 text-heritage" />
                    ) : (
                      <Plus className="h-4 w-4 shrink-0 text-stone" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="pb-5 text-sm leading-relaxed text-stone">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Container>
    </section>
  );
}
