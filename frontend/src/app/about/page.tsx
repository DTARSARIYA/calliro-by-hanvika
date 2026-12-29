import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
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

export default function AboutPage() {
  const { sections: templateSections, seo } = useThemeTemplate('page', 'about');
  const [cmsPage, setCmsPage] = useState<CmsPagePayload | null>(null);

  useEffect(() => {
    apiFetch<CmsPagePayload>('/cms/pages/about')
      .then((res) => setCmsPage(res.data || null))
      .catch(() => setCmsPage(null));
  }, []);

  useDocumentMeta(
    seo?.metaTitle || cmsPage?.seoTitle || cmsPage?.title || 'About Calliro by Hanvika',
    seo?.metaDescription || cmsPage?.seoDescription || undefined
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-20">
        <Container
          className="max-w-3xl space-y-8"
          data-section-id="page-about"
          data-section-type="rich_text"
          data-section-label="About Content"
        >
          <div>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-champagne-dark">
              The Maison
            </p>
            <h1 className="font-display text-3xl font-normal text-ink sm:text-5xl">
              {cmsPage?.title || 'Calliro by Hanvika'}
            </h1>
            {cmsPage?.excerpt && (
              <p className="mt-3 text-base leading-relaxed text-stone">{cmsPage.excerpt}</p>
            )}
          </div>

          {cmsPage?.bodyHtml ? (
            <div
              className="space-y-4 font-sans text-sm leading-relaxed text-[#303030] [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-ink [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5"
              dangerouslySetInnerHTML={{ __html: cmsPage.bodyHtml }}
            />
          ) : (
            <>
              <p className="text-base leading-relaxed text-stone">
                Calliro by Hanvika is an independent, India-focused lab-grown diamond fine jewellery
                house built on quiet craftsmanship, contemporary silhouettes, and complete pricing
                transparency.
              </p>
              <p className="text-sm leading-relaxed text-stone">
                Detailed brand story copy, founder notes, and Experience Center locations can be
                edited directly in Admin → Pages (`about`).
              </p>
            </>
          )}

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
