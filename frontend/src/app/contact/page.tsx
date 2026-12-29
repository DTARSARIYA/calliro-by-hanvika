import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { buttonClasses } from '@/components/ui/Button';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useCmsBootstrap } from '@/context/CmsBootstrapContext';
import { apiFetch } from '@/lib/api';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { useThemeTemplate } from '@/lib/useThemeTemplate';

interface CmsPagePayload {
  title: string;
  excerpt: string | null;
  bodyHtml: string;
  seoTitle: string | null;
  seoDescription: string | null;
}

export default function ContactPage() {
  const { sections: templateSections } = useThemeTemplate('page', 'contact');
  const mainSection =
    templateSections.find((s) => s.id === 'page-content' || s.type === 'rich_text') || null;
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-20">
        {mainSection?.visible !== false && (
          <Container className="max-w-3xl space-y-8">
            <div
              data-section-id={mainSection?.id || 'page-content'}
              data-section-type={mainSection?.type || 'rich_text'}
              data-section-label={mainSection?.label || 'Page Content'}
              style={
                mainSection?.style?.backgroundColor
                  ? { backgroundColor: mainSection.style.backgroundColor }
                  : undefined
              }
              className="space-y-8"
            >
              <div>
                <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-champagne-dark">
                  {mainSection?.eyebrow || 'Concierge'}
                </p>
                <h1
                  style={
                    mainSection?.style?.headingColor
                      ? { color: mainSection.style.headingColor }
                      : undefined
                  }
                  className="font-display text-3xl font-normal text-ink sm:text-5xl"
                >
                  {mainSection?.heading || 'Contact Us'}
                </h1>
              </div>
              <div className="border border-hairline bg-surface p-8 space-y-4">
                <p className="text-sm leading-relaxed text-stone">
                  {mainSection?.body ||
                    'Official India support email, phone number, WhatsApp Business line, and Experience Center addresses are pending client confirmation and are intentionally not listed with placeholder details.'}
                </p>
                <p className="text-sm leading-relaxed text-stone">
                  You may submit a consultation request directly through our booking desk.
                </p>
                <Link
                  href={mainSection?.ctaHref || '/appointments'}
                  className={buttonClasses('primary', 'md')}
                >
                  {mainSection?.ctaLabel || 'Book Consultation'}
                </Link>
              </div>
            </div>
          </Container>
        )}
        <TemplateRenderer
          sections={templateSections}
          excludeTypes={mainSection ? ['rich_text'] : []}
        />
      </main>
      <Footer />
    </div>
  );
}
