import { useSearchParams } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { CatalogBrowser } from '@/components/catalog/CatalogBrowser';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useThemeTemplate } from '@/lib/useThemeTemplate';

export default function SearchPage() {
  const [params] = useSearchParams();
  const q = params.get('q') || '';
  const { sections: templateSections } = useThemeTemplate('search');
  useDocumentMeta(q ? `Search: ${q}` : 'Search Jewellery');

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-10">
        <Container>
          <CatalogBrowser
            key={q}
            initialQuery={q}
            heading={q ? `Search Results: “${q}”` : 'Search Jewellery'}
            subheading="Backed by live database filtering across product names, SKUs, metal purity, diamond shape, and occasions."
          />
        </Container>
        <TemplateRenderer sections={templateSections} excludeTypes={['rich_text']} />
      </main>
      <Footer />
    </div>
  );
}
