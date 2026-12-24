import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { CatalogBrowser } from '@/components/catalog/CatalogBrowser';
import { useSearchParams } from '@/compat/navigation';
import { CALLIRO_ASSETS } from '@/lib/assets';
import { useDocumentMeta } from '@/lib/useDocumentMeta';

export default function AllJewelryPage() {
  const searchParams = useSearchParams();
  const purity = searchParams.get('purity') || '';
  useDocumentMeta('All Lab-Grown Diamond Jewellery', 'Browse all 11 India fine jewellery categories.');
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-10">
        <Container>
          <CatalogBrowser
            key={purity}
            initialPurity={purity}
            introImage={CALLIRO_ASSETS.heroEditorial || undefined}
            heading="All Fine Jewellery"
            subheading="Discover contemporary lab-grown diamond jewellery, with product details and pricing from the live Calliro catalogue."
          />
        </Container>
      </main>
      <Footer />
    </div>
  );
}
