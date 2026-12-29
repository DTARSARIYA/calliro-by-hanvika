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
<<<<<<< HEAD
  const { sections: templateSections } = useThemeTemplate('page', 'contact');
  const mainSection =
    templateSections.find((s) => s.id === 'page-content' || s.type === 'rich_text') || null;
=======
  const { sections: templateSections, seo } = useThemeTemplate('page', 'contact');
  const { publicSettings } = useCmsBootstrap();
  const [cmsPage, setCmsPage] = useState<CmsPagePayload | null>(null);

  useEffect(() => {
    apiFetch<CmsPagePayload>('/cms/pages/contact')
      .then((res) => setCmsPage(res.data || null))
      .catch(() => setCmsPage(null));
  }, []);

  useDocumentMeta(
    seo?.metaTitle || cmsPage?.seoTitle || cmsPage?.title || 'Contact Us | Calliro by Hanvika',
    seo?.metaDescription || cmsPage?.seoDescription || undefined
  );

  const contactEmail = typeof publicSettings.contact_email === 'string' ? publicSettings.contact_email.trim() : '';
  const contactPhone = typeof publicSettings.contact_phone === 'string' ? publicSettings.contact_phone.trim() : '';
  const whatsapp = typeof publicSettings.whatsapp_number === 'string' ? publicSettings.whatsapp_number.trim() : '';
  const addresses = Array.isArray(publicSettings.experience_center_addresses)
    ? publicSettings.experience_center_addresses.filter((a) => typeof a === 'string' && a.trim())
    : typeof publicSettings.experience_center_addresses === 'string' &&
        publicSettings.experience_center_addresses.trim()
      ? [publicSettings.experience_center_addresses.trim()]
      : [];
  const hasContactDetails = Boolean(contactEmail || contactPhone || whatsapp || addresses.length > 0);

>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-20">
<<<<<<< HEAD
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
=======
        <Container
          className="max-w-3xl space-y-8"
          data-section-id="page-contact"
          data-section-type="rich_text"
          data-section-label="Contact Content"
        >
          <div>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-champagne-dark">
              Concierge
            </p>
            <h1 className="font-display text-3xl font-normal text-ink sm:text-5xl">
              {cmsPage?.title || 'Contact Us'}
            </h1>
            {cmsPage?.excerpt && (
              <p className="mt-3 text-base leading-relaxed text-stone">{cmsPage.excerpt}</p>
            )}
          </div>

          <div className="space-y-5 border border-hairline bg-surface p-8">
            {cmsPage?.bodyHtml ? (
              <div
                className="space-y-4 font-sans text-sm leading-relaxed text-[#303030] [&_h2]:mt-5 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-ink [&_ul]:list-disc [&_ul]:pl-5"
                dangerouslySetInnerHTML={{ __html: cmsPage.bodyHtml }}
              />
            ) : (
              <p className="text-sm leading-relaxed text-stone">
                You may submit a consultation request directly through our booking desk or update
                concierge details from Admin → Settings.
              </p>
            )}

            {hasContactDetails && (
              <div className="grid gap-3 border-t border-hairline pt-5 text-sm text-[#003049] sm:grid-cols-2">
                {contactEmail && (
                  <a href={`mailto:${contactEmail}`} className="flex items-center gap-2 hover:underline">
                    <Mail className="h-4 w-4 shrink-0" />
                    <span>{contactEmail}</span>
                  </a>
                )}
                {contactPhone && (
                  <a href={`tel:${contactPhone}`} className="flex items-center gap-2 hover:underline">
                    <Phone className="h-4 w-4 shrink-0" />
                    <span>{contactPhone}</span>
                  </a>
                )}
                {whatsapp && (
                  <a
                    href={`https://wa.me/${whatsapp.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 hover:underline"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    <span>WhatsApp: {whatsapp}</span>
                  </a>
                )}
                {addresses.map((addr, idx) => (
                  <div key={idx} className="flex items-start gap-2 sm:col-span-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{addr}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2">
              <Link href="/appointments" className={buttonClasses('primary', 'md')}>
                Book Consultation
              </Link>
            </div>
          </div>
        </Container>
        <TemplateRenderer sections={templateSections} />
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
      </main>
      <Footer />
    </div>
  );
}
