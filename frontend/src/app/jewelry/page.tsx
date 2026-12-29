import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { PendantsCollectionView } from '@/components/catalog/PendantsCollectionView';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useSearchParams } from '@/compat/navigation';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { useThemeTemplate } from '@/lib/useThemeTemplate';

export default function AllJewelryPage() {
  const searchParams = useSearchParams();
  const purity = searchParams.get('purity') || '';
  const q = searchParams.get('q') || '';
  const shape = searchParams.get('shape') || '';
  const sort = searchParams.get('sort') || 'featured';
  const { sections: templateSections, seo } = useThemeTemplate('collection', '');
  useDocumentMeta(
    seo?.metaTitle || 'All Lab-Grown Diamond Jewellery',
    seo?.metaDescription || 'Browse all 11 India fine jewellery categories.'
  );
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 py-8">
        <Container data-section-id="col-grid" data-section-type="product_grid" data-section-label="Collection Header & Grid">
          <PendantsCollectionView
            key={`all:${q}:${purity}:${shape}:${sort}`}
            category=""
            categoryName="All Fine Jewellery"
            initialQuery={q}
            initialPurity={purity}
            initialShape={shape}
            initialSort={sort}
            themeSection={templateSections.find((s) => s.type === 'product_grid') || null}
          />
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
