import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex flex-1 items-center py-24">
        <Container className="max-w-xl text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-champagne-dark">
            404
          </p>
          <h1 className="mt-3 font-display text-5xl font-normal text-ink">Page Not Found</h1>
          <p className="mt-4 text-sm text-stone">
            The page you requested is unavailable or has moved.
          </p>
          <Link
            href="/"
            className="mt-8 inline-flex bg-heritage px-7 py-3 text-[11px] font-medium uppercase tracking-[0.18em] text-ivory hover:bg-ink"
          >
            Return to Calliro
          </Link>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
