import { Container } from '@/components/ui/Container';

function PromiseIcon({ kind }: { kind: 'returns' | 'certified' | 'diamond' | 'bis' | 'exchange' | 'shipping' }) {
  const gold = '#B9975B';
  switch (kind) {
    case 'returns':
      // Hand holding two ₹ coins
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden="true">
          <circle cx="21" cy="14" r="5.5" stroke={gold} strokeWidth="1.7" />
          <text x="21" y="16.5" textAnchor="middle" fill={gold} fontSize="7" fontWeight="600">₹</text>
          <circle cx="31" cy="18.5" r="5.5" fill="#fff" stroke={gold} strokeWidth="1.7" />
          <text x="31" y="21" textAnchor="middle" fill={gold} fontSize="7" fontWeight="600">₹</text>
          <path d="M10 31.5h7.5l6.5 3.2c1.4.7 3 .7 4.4 0l7.4-3.7c1.2-.6 2.5.3 2.2 1.6-.2.9-.8 1.6-1.6 2l-9.4 4.2c-1.8.8-3.8.8-5.6 0L14 35.5H10" stroke={gold} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 27.5h4.2v10H10z" stroke={gold} strokeWidth="1.7" strokeLinejoin="round" />
        </svg>
      );
    case 'certified':
      // Scalloped certification seal with check
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden="true">
          <path
            d="M24 7.5l3.1 2.4 3.9-.6 1.9 3.5 3.7 1.3.2 3.9 2.9 2.7-1.5 3.6 1.5 3.6-2.9 2.7-.2 3.9-3.7 1.3-1.9 3.5-3.9-.6-3.1 2.4-3.1-2.4-3.9.6-1.9-3.5-3.7-1.3-.2-3.9-2.9-2.7 1.5-3.6-1.5-3.6 2.9-2.7.2-3.9 3.7-1.3 1.9-3.5 3.9.6L24 7.5z"
            stroke={gold}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M18.2 24.4l4.1 4.1 7.8-8.2" stroke={gold} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'diamond':
      // Sparkling faceted diamond
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden="true">
          <path d="M15 16h18l6.5 7.5L24 40 8.5 23.5 15 16z" stroke={gold} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M8.5 23.5h31" stroke={gold} strokeWidth="1.6" />
          <path d="M15 16l4 7.5L24 40l5-16.5 4-7.5" stroke={gold} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M19 23.5L24 16l5 7.5" stroke={gold} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M24 8v3M14 10l1.6 2.3M34 10l-1.6 2.3" stroke={gold} strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'bis':
      return (
        <img
          src="/images/calliro/bis-hallmark.png"
          alt="BIS Hallmark"
          loading="lazy"
          className="h-16 w-16 object-contain sm:h-[72px] sm:w-[72px]"
        />
      );
    case 'exchange':
      // Circular frame with opposite exchange arrows
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="14.5" stroke={gold} strokeWidth="1.7" />
          <path d="M17.5 20.5h13m0 0l-3.5-3.5m3.5 3.5l-3.5 3.5" stroke={gold} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M30.5 27.5h-13m0 0l3.5-3.5m-3.5 3.5l3.5 3.5" stroke={gold} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'shipping':
      // Delivery truck with subtle motion lines
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden="true">
          <path d="M13 17h16v14H13z" stroke={gold} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M29 21h6.5l4.5 5v5H29V21z" stroke={gold} strokeWidth="1.7" strokeLinejoin="round" />
          <circle cx="18.5" cy="31.5" r="3" fill="#fff" stroke={gold} strokeWidth="1.7" />
          <circle cx="34.5" cy="31.5" r="3" fill="#fff" stroke={gold} strokeWidth="1.7" />
          <path d="M7.5 21h3.5M6 25h5M8.5 29h2.5" stroke={gold} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
}

const PROMISES = [
  { kind: 'returns' as const, label: 'Easy Returns*' },
  { kind: 'certified' as const, label: 'Certified Records' },
  { kind: 'diamond' as const, label: 'Lab-Grown Diamonds' },
  { kind: 'bis' as const, label: 'BIS Hallmark Info' },
  { kind: 'exchange' as const, label: 'Exchange & Buyback*' },
  { kind: 'shipping' as const, label: 'Insured Delivery' },
];

export function BrandPromisesSection() {
  return (
    <section className="border-y border-hairline bg-[#F6F1E5] py-14 sm:py-16">
      <Container>
        <h2 className="mb-10 text-center font-display text-[28px] font-normal leading-tight tracking-[-0.01em] text-ink sm:mb-12 sm:text-[34px]">
          Calliro Promises — Trust in Every Detail
        </h2>

        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
          {PROMISES.map((item) => (
            <div key={item.label} className="group flex flex-col items-center text-center">
              <div className="flex h-[84px] w-[84px] items-center justify-center rounded-full border border-champagne/65 bg-white transition-transform duration-300 group-hover:-translate-y-1 sm:h-[96px] sm:w-[96px]">
                <PromiseIcon kind={item.kind} />
              </div>
              <p className="mt-4 font-sans text-[12px] font-medium leading-snug text-ink sm:text-[13px]">
                {item.label}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-8 text-center font-sans text-[11px] text-stone">
          *Return, exchange, and buyback terms are subject to approved Calliro India policies.
        </p>
      </Container>
    </section>
  );
}
