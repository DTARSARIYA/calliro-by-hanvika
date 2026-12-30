import Link from '@/compat/link';
import { Heart } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { ProductGridSkeleton } from '@/components/ui/Skeletons';
import { ProductCard } from '@/components/catalog/ProductCard';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useAuth } from '@/context/AuthContext';
import { useWishlist } from '@/context/WishlistContext';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { useThemeTemplate } from '@/lib/useThemeTemplate';
import type { ProductListItem } from '@/types';

export default function WishlistPage() {
  const { customer, loading: authLoading } = useAuth();
  const { items, loading: wishlistLoading, isPending, removeFromWishlist } = useWishlist();
  const { sections: templateSections, seo } = useThemeTemplate('account', 'wishlist');
  const mainSection =
    templateSections.find((s) => s.id === 'account-wishlist' || s.type === 'product_grid') || null;

  useDocumentMeta(
    seo?.metaTitle || 'Saved Wishlist | Calliro by Hanvika',
    seo?.metaDescription || 'View your saved lab-grown diamond jewellery pieces.'
  );

  const isLoading = authLoading || (Boolean(customer) && wishlistLoading && items.length === 0);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <Container
          className="max-w-6xl"
          data-section-id={mainSection?.id || 'account-wishlist'}
          data-section-type={mainSection?.type || 'product_grid'}
          data-section-label={mainSection?.label || 'Saved Wishlist'}
          style={
            mainSection?.style?.backgroundColor
              ? { backgroundColor: mainSection.style.backgroundColor }
              : undefined
          }
        >
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1
                style={
                  mainSection?.style?.headingColor
                    ? { color: mainSection.style.headingColor }
                    : undefined
                }
                className="font-display text-4xl font-normal text-ink"
              >
                {mainSection?.heading || 'Saved Wishlist'}
              </h1>
              {customer && items.length > 0 && (
                <p className="mt-1 text-xs text-stone">
                  {items.length} {items.length === 1 ? 'piece' : 'pieces'} saved
                </p>
              )}
            </div>
            {customer && items.length > 0 && (
              <Link
                href="/jewelry"
                className="text-xs font-medium text-heritage underline underline-offset-4 hover:opacity-75"
              >
                Continue Shopping
              </Link>
            )}
          </div>

          {isLoading ? (
            <ProductGridSkeleton count={4} />
          ) : !customer ? (
            <div className="rounded-sm border border-hairline bg-surface p-10 text-center">
              <Heart className="mx-auto mb-4 h-10 w-10 stroke-[1.4] text-heritage/70" />
              <p className="font-display text-2xl text-ink">
                Sign in to access your persistent wishlist.
              </p>
              <p className="mt-2 text-xs text-stone">
                Save your favourite pieces across devices and add them to your bag anytime.
              </p>
              <Link href="/login?next=/account/wishlist" className="mt-5 inline-block">
                <Button>Sign In</Button>
              </Link>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-sm border border-dashed border-hairline bg-surface px-6 py-16 text-center">
              <Heart className="mx-auto mb-4 h-10 w-10 stroke-[1.3] text-heritage/60" />
              <h2 className="font-display text-2xl text-ink">Your wishlist is empty</h2>
              <p className="mx-auto mt-2 max-w-sm text-xs text-stone">
                Tap the heart icon on any piece you love to save it here for later.
              </p>
              <Link href="/jewelry" className="mt-6 inline-block">
                <Button>Continue Shopping</Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
              {items
                .filter((item) => item.id > 0 && item.slug)
                .map((item) => {
                const variantId = item.variantId ?? item.defaultVariantId ?? 0;
                const cardItem: ProductListItem = {
                  id: item.productId,
                  name: item.name,
                  slug: item.slug,
                  shortDescription: null,
                  category: { name: item.categoryName, slug: item.categorySlug || '' },
                  collection: null,
                  occasion: item.occasion || null,
                  gender: null,
                  isReadyToShip: Boolean(item.isReadyToShip),
                  requiresSizeSelection: Boolean(item.requiresSizeSelection),
                  isFeatured: false,
                  isDemo: item.isDemo,
                  status: 'active',
                  certifications: { hasIgiCert: false, hasSglCert: false, bisHallmarkCode: null },
                  primaryImage: item.imageUrl ? { url: item.imageUrl, altText: item.name } : null,
                  defaultVariant:
                    variantId > 0
                      ? {
                          id: variantId,
                          sku: item.sku || '',
                          metalType: item.metalType || '',
                          metalPurity: item.metalPurity || '',
                          diamondCarat: item.diamondCarat ?? null,
                          diamondShape: item.diamondShape || null,
                          stockQty: item.stockQty ?? 0,
                        }
                      : null,
                  availablePurities: item.metalPurity ? [item.metalPurity] : [],
                  availableShapes: item.diamondShape ? [item.diamondShape] : [],
                  caratRange: null,
                  priceBreakup: null,
                  displayPricePaise: item.displayPricePaise ?? null,
                };
                return (
                  <ProductCard
                    key={item.id}
                    product={cardItem}
                    isWishlisted
                    wishlistLoading={isPending(item.productId)}
                    onWishlistToggle={(pid) => {
                      void removeFromWishlist(pid);
                    }}
                  />
                );
              })}
            </div>
          )}
        </Container>
        <TemplateRenderer
          sections={templateSections.filter((s) => s.id !== 'account-banner')}
          excludeTypes={['product_grid']}
        />
      </main>
      <Footer />
    </div>
  );
}
