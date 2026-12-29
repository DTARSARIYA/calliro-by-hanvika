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
  useDocumentMeta(q ? `Search: ${q}` : 'Search Jewellery');

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 py-8">
        <Container>
          <PendantsCollectionView
            key={`search:${q}`}
            category=""
            categoryName={q ? `Search Results: “${q}”` : 'Search Jewellery'}
            initialQuery={q}
          />
        </Container>
        <TemplateRenderer sections={templateSections} excludeTypes={['rich_text']} />
      </main>
      <Footer />
    </div>
  );
}
