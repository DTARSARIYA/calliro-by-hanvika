import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Container } from '@/components/ui/Container';

const ITEMS = [
  {
    q: 'How is jewellery priced at Calliro by Harvika?',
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

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="bg-gray-50 py-16">
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne-dark">
              Calliro Guidance
            </p>
            <h2 className="mt-2 font-display text-[31px] font-semibold leading-tight text-ink">
              Lab Grown Diamond FAQs
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-stone">
              Straightforward answers on how Calliro approaches lab-grown diamonds, pricing
              transparency, and consultations.
            </p>
          </div>

          <div className="divide-y divide-neutral-200 border-y border-neutral-200 lg:col-span-7">
            {ITEMS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left"
                  >
                    <span className="text-[16px] font-medium text-ink">{item.q}</span>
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
