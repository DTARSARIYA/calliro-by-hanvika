import { useParams } from 'react-router-dom';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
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
            <Badge tone="amber" className="mb-4">Pending Client Approval</Badge>
            <h1 className="font-display text-4xl font-normal text-ink">{title}</h1>
            <p className="mt-4 text-sm leading-relaxed text-stone">
              Finalized legal policy wording, return window days, buyback percentage, lifetime
              exchange formula, and free-shipping thresholds are awaiting client approval. No
              unapproved guarantees or policy terms are published here.
            </p>
            <Link href="/" className="mt-6 inline-block text-xs font-medium uppercase tracking-[0.14em] text-heritage hover:underline">
              ← Return to Home
            </Link>
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
