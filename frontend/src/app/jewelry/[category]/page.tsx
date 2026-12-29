import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSearchParams } from '@/compat/navigation';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { PendantsCollectionView } from '@/components/catalog/PendantsCollectionView';
import { CatalogPageSkeleton } from '@/components/ui/Skeletons';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useThemeTemplate } from '@/lib/useThemeTemplate';
import { apiFetch } from '@/lib/api';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import type { Category } from '@/types';

export default function CategoryPage() {
  const { category = '' } = useParams<{ category: string }>();
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';
  const purity = searchParams.get('purity') || '';
  const shape = searchParams.get('shape') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'featured';
  const [cat, setCat] = useState<Category | null>(null);
  const [loaded, setLoaded] = useState(false);
  const { sections: templateSections } = useThemeTemplate('collection', category);
  const heroSection =
    templateSections.find((s) => s.id === 'col-hero' || s.type === 'editorial_banner') || null;
  const gridSection =
    templateSections.find((s) => s.id === 'col-grid' || s.type === 'product_grid') || null;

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
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 py-8">
        <Container data-section-id="col-grid" data-section-type="product_grid" data-section-label="Collection Header & Grid">
          {!loaded ? (
            <CatalogPageSkeleton count={8} />
          ) : (
            <PendantsCollectionView
              key={`${category}:${q}:${purity}:${shape}:${minPrice}:${maxPrice}:${sort}`}
              category={category}
              categoryName={cat?.name || undefined}
              initialQuery={q}
              initialPurity={purity}
              initialShape={shape}
              initialMinPrice={minPrice}
              initialMaxPrice={maxPrice}
              initialSort={sort}
<<<<<<< HEAD
              bannerSection={heroSection}
              gridSection={gridSection}
=======
              themeSection={templateSections.find((s) => s.type === 'product_grid') || null}
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
            />
          )}
        </Container>
        <TemplateRenderer
          sections={templateSections}
          excludeTypes={['product_grid', 'editorial_banner']}
        />
      </main>
      <Footer />
    </div>
  );
}
