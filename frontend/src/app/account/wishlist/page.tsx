import { useCallback, useEffect, useState } from 'react';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { ProductGridSkeleton } from '@/components/ui/Skeletons';
import { ProductCard } from '@/components/catalog/ProductCard';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { useThemeTemplate } from '@/lib/useThemeTemplate';
import type { ProductListItem } from '@/types';

interface WishlistItem {
  id: number;
  productId: number;
  name: string;
  slug: string;
  isDemo: boolean;
  categoryName: string;
  categorySlug?: string;
  imageUrl?: string | null;
}

export default function WishlistPage() {
  const { token, customer, loading } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const { sections: templateSections, seo } = useThemeTemplate('account', 'wishlist');
  useDocumentMeta(
    seo?.metaTitle || 'Saved Wishlist | Calliro by Hanvika',
    seo?.metaDescription || 'View your saved lab-grown diamond jewellery pieces.'
  );

  const loadWishlist = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<WishlistItem[]>('/account/wishlist', {
      headers: { Authorization: `Bearer ${token}` },
    });
    setItems(res.data);
  }, [token]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  async function remove(productId: number) {
    if (!token) return;
    setRemovingId(productId);
    try {
      await apiFetch(`/account/wishlist/${productId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      await loadWishlist();
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <Container
          className="max-w-5xl"
          data-section-id="account-wishlist"
          data-section-type="product_grid"
          data-section-label="Saved Wishlist"
        >
          <h1 className="mb-8 font-display text-4xl font-normal text-ink">Saved Wishlist</h1>
          {loading ? (
            <ProductGridSkeleton count={4} />
          ) : !customer ? (
            <div className="rounded-sm border border-hairline bg-surface p-10 text-center">
              <p className="font-display text-2xl text-ink">Sign in to access your persistent wishlist.</p>
              <Link href="/login" className="mt-4 inline-block"><Button>Sign In</Button></Link>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-sm border border-dashed border-hairline bg-surface p-10 text-center text-sm text-stone">
              Your wishlist is empty.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
              {items.map((item) => {
                const cardItem: ProductListItem = {
                  id: item.productId,
                  name: item.name,
                  slug: item.slug,
                  shortDescription: null,
                  category: { name: item.categoryName, slug: item.categorySlug || '' },
                  collection: null,
                  occasion: null,
                  gender: null,
                  isReadyToShip: false,
                  isFeatured: false,
                  isDemo: item.isDemo,
                  status: 'active',
                  certifications: { hasIgiCert: false, hasSglCert: false, bisHallmarkCode: null },
                  primaryImage: item.imageUrl ? { url: item.imageUrl, altText: item.name } : null,
                  defaultVariant: null,
                  availablePurities: [],
                  availableShapes: [],
                  caratRange: null,
                  priceBreakup: null,
                  displayPricePaise: null,
                };
                return (
                  <ProductCard
                    key={item.id}
                    product={cardItem}
                    isWishlisted
                    wishlistLoading={removingId === item.productId}
                    onWishlistToggle={remove}
                  />
                );
              })}
            </div>
          )}
        </Container>
        <TemplateRenderer sections={templateSections} excludeTypes={['product_grid']} />
      </main>
      <Footer />
    </div>
  );
}
