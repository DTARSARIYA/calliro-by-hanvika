import { useParams } from 'react-router-dom';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { useDocumentMeta } from '@/lib/useDocumentMeta';

const POLICY_TITLES: Record<string, string> = {
  shipping: 'Shipping Policy (India)',
  'returns-exchange': 'Returns & Lifetime Exchange Policy',
  buyback: 'Buyback Policy',
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
};

export default function PolicyPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const title = POLICY_TITLES[slug] || 'Store Policy';
  useDocumentMeta(title);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-16">
        <Container className="max-w-3xl">
          <div className="border border-hairline bg-surface p-8 sm:p-10">
            <p className="mb-3 font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-champagne-dark">
              Calliro Policy Information
            </p>
            <h1 className="font-display text-4xl font-normal text-ink">{title}</h1>
            <p className="mt-4 text-sm leading-relaxed text-stone">
              Our finalized terms for returns, buyback, lifetime exchange, and insured delivery
              are shared transparently with every order confirmation and managed directly through
              our Store Settings. Reach out to our concierge team for specific questions about
              your piece.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <Link href="/contact" className="text-xs font-medium uppercase tracking-[0.12em] text-heritage hover:underline">
                Contact Concierge →
              </Link>
              <Link href="/" className="text-xs font-medium uppercase tracking-[0.12em] text-stone hover:text-ink hover:underline">
                ← Return to Home
              </Link>
            </div>
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
