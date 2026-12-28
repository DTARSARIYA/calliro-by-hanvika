import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { buttonClasses } from '@/components/ui/Button';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useThemeTemplate } from '@/lib/useThemeTemplate';

export default function ContactPage() {
  const { sections: templateSections } = useThemeTemplate('page', 'contact');
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-20">
        <Container className="max-w-3xl space-y-8">
          <div>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-champagne-dark">
              Concierge
            </p>
            <h1 className="font-display text-3xl font-normal text-ink sm:text-5xl">Contact Us</h1>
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
              className={buttonClasses('primary', 'md')}
            >
              Book Consultation
            </Link>
          </div>
        </Container>
        <TemplateRenderer sections={templateSections} />
      </main>
      <Footer />
    </div>
  );
}
