import { useEffect, useMemo, useState } from 'react';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { apiFetch } from '@/lib/api';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useThemeTemplate } from '@/lib/useThemeTemplate';

interface PublicPost {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  authorName: string;
  category: string;
  tags: string[];
  publishedAt: string | null;
}

export default function StyleGuideIndexPage() {
  useDocumentMeta('Style Guide | Calliro by Hanvika');
  const [posts, setPosts] = useState<PublicPost[]>([]);
  const [category, setCategory] = useState('All');
  const { sections: templateSections } = useThemeTemplate('blog');

  useEffect(() => {
    apiFetch<PublicPost[]>('/cms/blog')
      .then((res) => setPosts(res.data))
      .catch(() => setPosts([]));
  }, []);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(posts.map((p) => p.category)))],
    [posts]
  );
  const filtered = category === 'All' ? posts : posts.filter((p) => p.category === category);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 py-16">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-champagne-dark">
              Calliro Journal
            </p>
            <h1 className="mt-2 font-display text-4xl font-normal text-ink sm:text-5xl">
              Style Guide &amp; Buying Guides
            </h1>
            <p className="mt-3 text-sm text-stone">
              Honest education on lab-grown diamonds, gold purity, ring sizing, and everyday care.
            </p>
          </div>

          {categories.length > 1 && (
            <div className="mt-10 flex flex-wrap justify-center gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                    category === cat
                      ? 'border-heritage bg-heritage text-ivory'
                      : 'border-[#DBE2E6] bg-white text-ink hover:border-heritage'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {filtered.length === 0 ? (
            <p className="mt-14 text-center text-sm text-stone">
              No published articles yet.
            </p>
          ) : (
            <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((post) => (
                <Link key={post.id} href={`/style-guide/${post.slug}`} className="group flex flex-col">
                  <div className="aspect-[4/3] overflow-hidden rounded-[4px] bg-[#FFFFFF]">
                    {post.coverImageUrl && (
                      <img
                        src={post.coverImageUrl}
                        alt={post.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    )}
                  </div>
                  <p className="mt-3 font-sans text-[10.5px] font-medium uppercase tracking-[0.12em] text-champagne-dark">
                    {post.category}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-normal leading-snug text-ink group-hover:text-heritage">
                    {post.title}
                  </h2>
                  {post.excerpt && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-stone">
                      {post.excerpt}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          )}
        </Container>
        <TemplateRenderer sections={templateSections} excludeTypes={['style_guide']} />
      </main>
      <Footer />
    </div>
  );
}
