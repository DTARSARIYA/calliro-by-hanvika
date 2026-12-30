import { useSearchParams } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { PendantsCollectionView } from '@/components/catalog/PendantsCollectionView';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useThemeTemplate } from '@/lib/useThemeTemplate';

export default function SearchPage() {
  const [params] = useSearchParams();
  const q = params.get('q') || '';
  const { sections: templateSections } = useThemeTemplate('search');
  const headerSection =
    templateSections.find((s) => s.id === 'search-header' || s.type === 'rich_text') || null;
  const gridSection =
    templateSections.find((s) => s.id === 'search-grid' || s.id === 'col-grid' || s.type === 'product_grid') || null;
  useDocumentMeta(q ? `Search: ${q}` : 'Search Jewellery');

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 py-8">
        <Container
          data-section-id="search-grid"
          data-section-type="product_grid"
          data-section-label="Search Results & Grid"
        >
          <PendantsCollectionView
            key={`search:${q}`}
            category=""
            categoryName={q ? `Search Results: “${q}”` : 'Search Jewellery'}
            initialQuery={q}
            bannerSection={headerSection}
            gridSection={gridSection}
          />
        </Container>
        <TemplateRenderer
          sections={templateSections}
          excludeTypes={headerSection ? ['rich_text', 'product_grid'] : ['product_grid']}
        />
      </main>
      <Footer />
    </div>
  );
}
