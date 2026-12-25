import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';

const FAQS = [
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
    a: 'Exact return windows, lifetime exchange formulas, and buyback percentages are currently pending client approval and will be published under our Policies section.',
  },
  {
    q: 'How can I book a private consultation?',
    a: 'Use our Appointments page to request a one-on-one Video Call or Experience Center visit at your preferred date and slot.',
  },
];

export default function FaqsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-20">
        <Container className="max-w-3xl">
          <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-champagne-dark">
            Guidance
          </p>
          <h1 className="font-display text-3xl font-normal text-ink sm:text-5xl">FAQs</h1>
          <div className="mt-12 divide-y divide-hairline border-y border-hairline">
            {FAQS.map((item) => (
              <div key={item.q} className="py-6">
                <h2 className="font-display text-2xl font-normal text-ink">{item.q}</h2>
                <p className="mt-2 text-sm leading-relaxed text-stone">{item.a}</p>
              </div>
            ))}
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
