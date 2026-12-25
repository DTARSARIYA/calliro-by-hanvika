import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { PendantsCollectionView } from '@/components/catalog/PendantsCollectionView';
import { useSearchParams } from '@/compat/navigation';
import { useDocumentMeta } from '@/lib/useDocumentMeta';

export default function AllJewelryPage() {
  const searchParams = useSearchParams();
  const purity = searchParams.get('purity') || '';
  const q = searchParams.get('q') || '';
  const shape = searchParams.get('shape') || '';
  const sort = searchParams.get('sort') || 'featured';
  useDocumentMeta('All Lab-Grown Diamond Jewellery', 'Browse all 11 India fine jewellery categories.');
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 py-8">
        <Container>
          <PendantsCollectionView
            key={`all:${q}:${purity}:${shape}:${sort}`}
            category=""
            categoryName="All Fine Jewellery"
            initialQuery={q}
            initialPurity={purity}
            initialShape={shape}
            initialSort={sort}
          />
        </Container>
      </main>
      <Footer />
    </div>
  );
}
