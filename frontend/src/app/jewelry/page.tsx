import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { CatalogBrowser } from '@/components/catalog/CatalogBrowser';
import { useDocumentMeta } from '@/lib/useDocumentMeta';

export default function AllJewelryPage() {
  useDocumentMeta('All Lab-Grown Diamond Jewellery', 'Browse all 11 India fine jewellery categories.');
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-10">
        <Container>
          <CatalogBrowser
            heading="All Fine Jewellery"
            subheading="Explore our 11 India categories. Filter by metal purity (14K/18K/22K), diamond shape, carat weight, occasion, and Ready-to-Ship status."
          />
        </Container>
      </main>
      <Footer />
    </div>
  );
}
