import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { PendantsCollectionView } from '@/components/catalog/PendantsCollectionView';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
<<<<<<< HEAD
import { useThemeTemplate } from '@/lib/useThemeTemplate';
=======
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
import { useSearchParams } from '@/compat/navigation';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { useThemeTemplate } from '@/lib/useThemeTemplate';

export default function AllJewelryPage() {
  const searchParams = useSearchParams();
  const purity = searchParams.get('purity') || '';
  const q = searchParams.get('q') || '';
  const shape = searchParams.get('shape') || '';
  const sort = searchParams.get('sort') || 'featured';
<<<<<<< HEAD
  const { sections: templateSections } = useThemeTemplate('collection');
  const heroSection =
    templateSections.find((s) => s.id === 'col-hero' || s.type === 'editorial_banner') || null;
  const gridSection =
    templateSections.find((s) => s.id === 'col-grid' || s.type === 'product_grid') || null;
  useDocumentMeta('All Lab-Grown Diamond Jewellery', 'Browse all 11 India fine jewellery categories.');
=======
  const { sections: templateSections, seo } = useThemeTemplate('collection', '');
  useDocumentMeta(
    seo?.metaTitle || 'All Lab-Grown Diamond Jewellery',
    seo?.metaDescription || 'Browse all 11 India fine jewellery categories.'
  );
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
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
<<<<<<< HEAD
            bannerSection={heroSection}
            gridSection={gridSection}
=======
            themeSection={templateSections.find((s) => s.type === 'product_grid') || null}
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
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
