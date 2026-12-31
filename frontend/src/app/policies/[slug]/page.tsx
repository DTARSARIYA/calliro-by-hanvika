import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { sanitizeHtml } from '@/lib/sanitizeHtml';
import { Container } from '@/components/ui/Container';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { apiFetch } from '@/lib/api';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { useThemeTemplate } from '@/lib/useThemeTemplate';

const POLICY_TITLES: Record<string, string> = {
  shipping: 'Shipping & Insured Delivery',
  returns: 'Returns & Exchange',
  'returns-exchange': 'Returns & Lifetime Exchange Policy',
  'buyback-exchange': 'Buyback & Lifetime Exchange',
  buyback: 'Buyback Policy',
  privacy: 'Privacy Policy',
  terms: 'Terms & Conditions',
  'jewellery-care': 'Jewellery Care',
};

interface CmsPolicyData {
  title: string;
  excerpt: string | null;
  bodyHtml: string;
  seoTitle: string | null;
}

export default function PolicyPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [cms, setCms] = useState<CmsPolicyData | null>(null);
  const { sections: templateSections, seo } = useThemeTemplate('page', slug);

  const fallbackTitle = POLICY_TITLES[slug] || 'Store Policy';
  const title = cms?.title || fallbackTitle;
  useDocumentMeta(seo?.metaTitle || cms?.seoTitle || title, seo?.metaDescription || undefined);

  useEffect(() => {
    const lookupSlug = slug === 'returns-exchange' ? 'returns' : slug === 'buyback' ? 'buyback-exchange' : slug;
    apiFetch<CmsPolicyData>(`/cms/pages/${encodeURIComponent(lookupSlug)}`)
      .then((res) => setCms(res.data))
      .catch(() => setCms(null));
  }, [slug]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 py-16">
        <Container
          className="max-w-3xl"
          data-section-id="policy-main"
          data-section-type="rich_text"
          data-section-label="Policy Content"
        >
          <div className="border border-hairline bg-surface p-8 sm:p-10">
            <p className="mb-3 font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-champagne-dark">
              Calliro Policy Information
            </p>
            <h1 className="font-display text-4xl font-normal text-ink">{title}</h1>
            {cms?.bodyHtml ? (
              <div
                className="mt-5 space-y-4 font-sans text-sm leading-relaxed text-[#303030] [&_h2]:mt-5 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-ink [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(cms.bodyHtml) }}
              />
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-stone">
                Our finalized terms for returns, buyback, lifetime exchange, and insured delivery
                are shared transparently with every order confirmation and managed directly through
                our Store Settings. Reach out to our concierge team for specific questions about
                your piece.
              </p>
            )}
            <div className="mt-7 flex flex-wrap gap-4 border-t border-hairline pt-5">
              <Link href="/contact" className="text-xs font-medium uppercase tracking-[0.12em] text-heritage hover:underline">
                Contact Concierge →
              </Link>
              <Link href="/" className="text-xs font-medium uppercase tracking-[0.12em] text-stone hover:text-ink hover:underline">
                ← Return to Home
              </Link>
            </div>
          </div>
        </Container>
        <TemplateRenderer sections={templateSections} />
      </main>
      <Footer />
    </div>
  );
}
