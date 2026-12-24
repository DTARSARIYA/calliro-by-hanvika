import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-20">
        <Container className="max-w-3xl space-y-8">
          <div>
            <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.26em] text-champagne-dark">
              Concierge
            </p>
            <h1 className="font-display text-5xl font-normal text-ink">Contact Us</h1>
          </div>
          <div className="border border-hairline bg-surface p-8 space-y-4">
            <p className="text-sm leading-relaxed text-stone">
              Official India support email, phone number, WhatsApp Business line, and Experience
              Center addresses are pending client confirmation and are intentionally not listed with
              placeholder details.
            </p>
            <p className="text-sm leading-relaxed text-stone">
              You may submit a consultation request directly through our booking desk.
            </p>
            <Link
              href="/appointments"
              className="inline-flex bg-heritage px-6 py-3 text-[11px] font-medium uppercase tracking-[0.18em] text-ivory hover:bg-ink"
            >
              Book Consultation
            </Link>
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
