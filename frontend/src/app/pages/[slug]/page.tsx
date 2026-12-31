import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { sanitizeHtml } from '@/lib/sanitizeHtml';
import { Container } from '@/components/ui/Container';
import { CmsPageSkeleton } from '@/components/ui/Skeletons';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { apiFetch } from '@/lib/api';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { useThemeTemplate } from '@/lib/useThemeTemplate';

interface PublicCmsPage {
  slug: string;
  title: string;
  excerpt: string | null;
  bodyHtml: string;
  template: string;
  seoTitle: string | null;
  seoDescription: string | null;
}

export default function CmsPublicPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [page, setPage] = useState<PublicCmsPage | null>(null);
  const [notFound, setNotFound] = useState(false);
  const { sections: templateSections, seo } = useThemeTemplate('page', slug);

  useDocumentMeta(
    seo?.metaTitle || page?.seoTitle || page?.title || 'Calliro by Hanvika',
    seo?.metaDescription || page?.seoDescription || undefined
  );

  useEffect(() => {
    setNotFound(false);
    apiFetch<PublicCmsPage>(`/cms/pages/${encodeURIComponent(slug)}`)
      .then((res) => setPage(res.data))
      .catch(() => setNotFound(true));
  }, [slug]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 py-16">
        <Container
          className="max-w-3xl"
          data-section-id="cms-page-main"
          data-section-type="rich_text"
          data-section-label="Page Content"
        >
          {notFound ? (
            <div className="border border-[#DBE2E6] bg-[#FFFFFF] p-10 text-center">
              <h1 className="font-display text-3xl text-ink">Page not found</h1>
              <p className="mt-2 text-sm text-stone">
                This page may be unpublished or moved.
              </p>
              <Link href="/" className="mt-5 inline-block text-xs font-medium uppercase tracking-[0.12em] text-heritage hover:underline">
                ← Return to Home
              </Link>
            </div>
          ) : !page ? (
            <CmsPageSkeleton />
          ) : (
            <article className="space-y-6">
              <div className="border-b border-[#DBE2E6] pb-6">
                <p className="mb-2 font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-champagne-dark">
                  Calliro by Hanvika
                </p>
                <h1 className="font-display text-4xl font-normal text-ink sm:text-5xl">
                  {page.title}
                </h1>
                {page.excerpt && (
                  <p className="mt-3 text-base leading-relaxed text-stone">{page.excerpt}</p>
                )}
              </div>
              <div
                className="space-y-4 font-sans text-sm leading-relaxed text-[#303030] [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-ink [&_h3]:mt-4 [&_h3]:font-display [&_h3]:text-xl [&_h3]:text-ink [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_a]:text-heritage [&_a]:underline"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(page.bodyHtml) }}
              />
            </article>
          )}
        </Container>
        <TemplateRenderer sections={templateSections} />
      </main>
      <Footer />
    </div>
  );
}
