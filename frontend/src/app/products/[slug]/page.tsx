import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { ProductDetailSkeleton } from '@/components/ui/Skeletons';
import { PdpView } from '@/components/catalog/PdpView';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useThemeTemplate } from '@/lib/useThemeTemplate';
import { apiFetch } from '@/lib/api';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import NotFound from '@/app/not-found';
import type { ProductDetail } from '@/types';

export default function ProductDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const { sections: templateSections, seo } = useThemeTemplate('product', slug);

  useEffect(() => {
    setLoading(true);
    setMissing(false);
    apiFetch<ProductDetail>(`/products/${encodeURIComponent(slug)}`)
      .then((res) => setProduct(res.data))
      .catch(() => setMissing(true))
      .finally(() => setLoading(false));
  }, [slug]);

  useDocumentMeta(
    seo?.metaTitle || product?.seo.title || product?.name || 'Product Details',
    seo?.metaDescription || product?.seo.description || undefined
  );

  if (missing) return <NotFound />;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 py-6 sm:py-10">
        <Container
          className="max-w-[1280px]"
          data-section-id="pdp-main"
          data-section-type="product_information"
          data-section-label="Main Product Info"
        >
          {loading || !product ? (
            <ProductDetailSkeleton />
          ) : (
            <PdpView
              product={product}
              themeSection={templateSections.find((s) => s.type === 'product_information') || null}
              storySection={templateSections.find((s) => s.id === 'pdp-story') || null}
              faqSection={templateSections.find((s) => s.id === 'pdp-faq' || s.type === 'faq_accordion') || null}
            />
          )}
        </Container>
        <TemplateRenderer
          sections={templateSections.filter((s) => s.id !== 'pdp-story' && s.id !== 'pdp-faq')}
          excludeTypes={['product_information', 'faq_accordion']}
        />
      </main>
      <div className="bg-[var(--color-primary)] pb-[76px]">
        <Footer />
      </div>
    </div>
  );
}
