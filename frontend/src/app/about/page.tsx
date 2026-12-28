import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useThemeTemplate } from '@/lib/useThemeTemplate';

export default function AboutPage() {
  const { sections: templateSections } = useThemeTemplate('page', 'about');
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-20">
        <Container className="max-w-3xl space-y-8">
          <div>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-champagne-dark">
              The Maison
            </p>
            <h1 className="font-display text-3xl font-normal text-ink sm:text-5xl">Calliro by Hanvika</h1>
          </div>
          <p className="text-base leading-relaxed text-stone">
            Calliro by Hanvika is an independent, India-focused lab-grown diamond fine jewellery
            house built on quiet craftsmanship, contemporary silhouettes, and complete pricing
            transparency.
          </p>
          <p className="text-sm leading-relaxed text-stone">
            Detailed brand story copy, founder notes, and Experience Center locations will be
            published here once finalized and approved by the Calliro team.
          </p>
          <div className="border-t border-hairline pt-8">
            <Link
              href="/appointments"
              className="inline-flex border-b border-heritage pb-1 text-[13px] font-medium text-heritage hover:border-champagne hover:text-champagne-dark"
            >
              Request a Private Consultation →
            </Link>
          </div>
        </Container>
        <TemplateRenderer sections={templateSections} />
      </main>
      <Footer />
    </div>
  );
}
