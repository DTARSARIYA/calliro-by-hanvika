import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { buttonClasses } from '@/components/ui/Button';
import { useThemeTemplate } from '@/lib/useThemeTemplate';

export default function NotFound() {
  const { sections } = useThemeTemplate('not_found');
  const mainSec = sections.find((s) => s.visible !== false);
  const heading = mainSec?.heading || 'Page Not Found';
  const body = mainSec?.body || 'The page you requested is unavailable or has moved.';
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex flex-1 items-center py-24">
        <Container className="max-w-xl text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-champagne-dark">
            404
          </p>
          <h1 className="mt-3 font-display text-3xl font-normal text-ink sm:text-5xl">{heading}</h1>
          <p className="mt-4 text-sm text-stone">
            {body}
          </p>
          <Link
            href="/"
            className={buttonClasses('primary', 'lg', 'mt-8')}
          >
            Return to Calliro
          </Link>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
