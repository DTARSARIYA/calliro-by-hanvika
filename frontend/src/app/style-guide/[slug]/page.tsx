import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Check, Share2 } from 'lucide-react';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { sanitizeHtml } from '@/lib/sanitizeHtml';
import { Container } from '@/components/ui/Container';
import { buttonClasses } from '@/components/ui/Button';
import { ArticleDetailSkeleton } from '@/components/ui/Skeletons';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { apiFetch } from '@/lib/api';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { useThemeTemplate } from '@/lib/useThemeTemplate';

interface PublicPostDetail {
  slug: string;
  title: string;
  excerpt: string | null;
  bodyHtml: string;
  coverImageUrl: string | null;
  authorName: string;
  category: string;
  tags: string[];
  seoTitle: string | null;
  publishedAt: string | null;
}

export default function StyleGuideArticlePage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [post, setPost] = useState<PublicPostDetail | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);
  const { sections: templateSections, seo } = useThemeTemplate('article', slug);

  useDocumentMeta(
    seo?.metaTitle || post?.seoTitle || post?.title || 'Style Guide | Calliro by Hanvika',
    seo?.metaDescription || post?.excerpt || undefined
  );

  useEffect(() => {
    setNotFound(false);
    apiFetch<PublicPostDetail>(`/cms/blog/${encodeURIComponent(slug)}`)
      .then((res) => setPost(res.data))
      .catch(() => setNotFound(true));
  }, [slug]);

  function copyLink() {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 py-14">
        <Container
          className="max-w-3xl"
          data-section-id="article-main"
          data-section-type="rich_text"
          data-section-label="Article Content"
        >
          <Link href="/style-guide" className="text-xs font-medium text-stone hover:text-ink">
            ← Back to Style Guide
          </Link>

          {notFound ? (
            <div className="mt-8 border border-[#DBE2E6] bg-[#FFFFFF] p-10 text-center">
              <h1 className="font-display text-3xl text-ink">Article not found</h1>
              <Link href="/style-guide" className="mt-4 inline-block text-xs text-heritage hover:underline">
                Browse all guides
              </Link>
            </div>
          ) : !post ? (
            <ArticleDetailSkeleton />
          ) : (
            <article className="mt-6 space-y-6">
              <div>
                <p className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-champagne-dark">
                  {post.category} • {post.authorName}
                </p>
                <h1 className="mt-2 font-display text-4xl font-normal leading-tight text-ink sm:text-5xl">
                  {post.title}
                </h1>
                {post.excerpt && <p className="mt-3 text-base text-stone">{post.excerpt}</p>}
                <div className="mt-4 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={copyLink}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#DBE2E6] px-3 py-1 text-xs text-ink hover:border-heritage"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-sage" /> : <Share2 className="h-3.5 w-3.5" />}
                    {copied ? 'Link Copied' : 'Share Article'}
                  </button>
                </div>
              </div>

              {post.coverImageUrl && (
                <div className="aspect-[16/9] overflow-hidden rounded-[6px] bg-[#FFFFFF]">
                  <img src={post.coverImageUrl} alt={post.title} className="h-full w-full object-cover" />
                </div>
              )}

              <div
                className="space-y-4 font-sans text-sm leading-relaxed text-[#303030] [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-ink [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-1.5"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.bodyHtml) }}
              />

              <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#DBE2E6] pt-6">
                <div>
                  <p className="font-display text-2xl text-ink">Need personal styling guidance?</p>
                  <p className="text-xs text-stone">Explore our collections or speak with a specialist.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href="/appointments" className={buttonClasses('primary', 'sm')}>
                    Book Video Viewing
                  </Link>
                  <Link href="/custom-ring-builder" className={buttonClasses('outline', 'sm')}>
                    Custom Studio
                  </Link>
                </div>
              </div>
            </article>
          )}
        </Container>
        <TemplateRenderer sections={templateSections} />
      </main>
      <Footer />
    </div>
  );
}
