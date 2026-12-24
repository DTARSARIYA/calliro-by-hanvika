import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';

const ITEMS = [
  {
    q: 'How is jewellery priced at Calliro by Harvika?',
    a: 'Every eligible product displays a transparent INR (₹) breakup across metal value, diamond value, making charges, and applicable GST. Live prices appear only once approved rates are configured.',
  },
  {
    q: 'When are IGI, SGL, and BIS badges shown?',
    a: 'Certification and hallmark badges are displayed strictly on pieces linked to verified laboratory or hallmark records in our database.',
  },
  {
    q: 'Can I request a custom engagement ring?',
    a: 'Yes. Use our Custom Ring Builder to choose setting style, metal purity, diamond shape, carat weight, and ring size, then submit your design for a specialist quote.',
  },
  {
    q: 'How do returns, exchange, and buyback work?',
    a: 'Exact return windows, lifetime exchange formulas, and buyback percentages are pending final client approval and will be published inside our Policies pages.',
  },
];

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="py-20">
      <Container className="max-w-3xl">
        <SectionHeading eyebrow="Good to Know" title="Frequently Asked Questions" />
        <div className="mt-10 divide-y divide-hairline border-y border-hairline">
          {ITEMS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left"
                >
                  <span className="font-display text-2xl font-normal text-ink">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-stone transition-transform duration-300 ${
                      isOpen ? 'rotate-180 text-heritage' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="animate-fade-down pb-5 text-sm leading-relaxed text-stone">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
