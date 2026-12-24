import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { CatalogBrowser } from '@/components/catalog/CatalogBrowser';
import { apiFetch } from '@/lib/api';
import { getCategoryImage } from '@/lib/assets';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import type { Category } from '@/types';

export default function CategoryPage() {
  const { category = '' } = useParams<{ category: string }>();
  const [cat, setCat] = useState<Category | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
    apiFetch<Category[]>('/categories')
      .then((res) => {
        setCat(res.data.find((c) => c.slug === category) || null);
      })
      .finally(() => setLoaded(true));
  }, [category]);

  useDocumentMeta(cat?.name || category, cat?.description || undefined);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-10">
        <Container>
          {!loaded ? (
            <p className="text-sm text-stone">Loading category…</p>
          ) : (
            <CatalogBrowser
              key={category}
              initialCategory={category}
              introImage={cat?.imageUrl || getCategoryImage(category) || undefined}
              heading={cat?.name || category}
              subheading={cat?.description || undefined}
            />
          )}
        </Container>
      </main>
      <Footer />
    </div>
  );
}
