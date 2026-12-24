import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { Heart, Maximize2, ShieldCheck, ShoppingBag, Truck, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProductCard } from '@/components/catalog/ProductCard';
import { RecentlyViewed, recordRecentlyViewed } from '@/components/catalog/RecentlyViewed';
import { apiFetch } from '@/lib/api';
import { formatBpsAsPercent, formatInrFromPaise, formatMetalType } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import type { PincodeResult, ProductDetail, ProductListItem } from '@/types';

export function PdpView({ product }: { product: ProductDetail }) {
  const { token } = useAuth();
  const { addItem } = useCart();
  const defaultVariant = product.variants.find((v) => v.isDefault) || product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState<number>(defaultVariant?.id ?? 0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [pincode, setPincode] = useState('');
  const [pincodeResult, setPincodeResult] = useState<PincodeResult | null>(null);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeError, setPincodeError] = useState<string | null>(null);

  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || defaultVariant;
  const priceBreakup = selectedVariant?.priceBreakup;
  const hasAnyVerifiedCert =
    product.certifications.hasIgiCert ||
    product.certifications.hasSglCert ||
    Boolean(product.certifications.bisHallmarkCode);

  const ringSizes = [...new Set(product.variants.map((v) => v.ringSize).filter(Boolean))] as string[];
  const activeImage = product.images[activeImageIdx] || null;
  const galleryImages = product.images.slice(activeImageIdx, activeImageIdx + 2);

  useEffect(() => {
    if (product.isDemo) return;
    recordRecentlyViewed({
      slug: product.slug,
      name: product.name,
      categorySlug: product.category.slug,
      categoryName: product.category.name,
      imageUrl: product.images[0]?.url || null,
    });
  }, [product.slug, product.name, product.category.slug, product.category.name, product.images, product.isDemo]);

  async function handleCheckPincode(e: React.FormEvent) {
    e.preventDefault();
    setPincodeError(null);
    setPincodeResult(null);
    const trimmed = pincode.trim();
    if (!/^[1-9][0-9]{5}$/.test(trimmed)) {
      setPincodeError('Please enter a valid 6-digit Indian pincode.');
      return;
    }

    setPincodeLoading(true);
    try {
      const res = await apiFetch<PincodeResult>(`/pincode/${encodeURIComponent(trimmed)}`);
      setPincodeResult(res.data);
    } catch (err) {
      setPincodeError(err instanceof Error ? err.message : 'Unable to check pincode.');
    } finally {
      setPincodeLoading(false);
    }
  }

  return (
    <div className="space-y-16">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-stone">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>
        <span>/</span>
        <Link href="/jewelry" className="hover:text-ink">
          Jewelry
        </Link>
        <span>/</span>
        <Link href={`/jewelry/${product.category.slug}`} className="hover:text-ink">
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="text-ink">{product.name}</span>
      </nav>

      {/* Main Split */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.75fr)] lg:gap-12">
        {/* Gallery */}
        <div className="space-y-3">
          {galleryImages.length > 0 ? (
            <div className={`grid gap-3 ${galleryImages.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {galleryImages.map((image, offset) => {
              const imageIndex = activeImageIdx + offset;
              return (
                <div key={image.id ?? imageIndex} className="group relative aspect-square overflow-hidden bg-[#f7f6f4]">
                  <button
                    type="button"
                    onClick={() => setActiveImageIdx(imageIndex)}
                    onDoubleClick={() => setLightboxOpen(true)}
                    aria-label={`View ${product.name}, image ${imageIndex + 1}`}
                    className="h-full w-full"
                  >
                    <img
                      src={image.url}
                      alt={image.altText || `${product.name} view ${imageIndex + 1}`}
                      className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  </button>
                  {offset === 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        aria-label="Zoom product image"
                        className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-white/95 px-3 py-2 text-[9px] font-medium uppercase tracking-[0.1em] text-ink"
                      >
                        <Maximize2 className="h-3.5 w-3.5" /> Zoom
                      </button>
                      <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                        {product.isDemo && <Badge tone="amber">Demo record</Badge>}
                        {product.isReadyToShip && <Badge tone="sage">Ready to ship</Badge>}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
            </div>
          ) : (
            <div className="flex aspect-square items-center justify-center bg-[#f7f6f4] px-5 text-center text-sm text-stone">
              Product photography is not available yet.
            </div>
          )}

          {lightboxOpen && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-ink/85 p-4"
              onClick={() => setLightboxOpen(false)}
            >
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close zoom view"
                className="absolute right-6 top-6 text-ivory hover:text-champagne"
              >
                <X className="h-7 w-7" />
              </button>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeImage?.url || ''}
                alt={activeImage?.altText || product.name}
                className="max-h-[90vh] max-w-[90vw] object-contain"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          )}

          {product.images.length > 1 && (
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              {product.images.map((img, idx) => (
                <button
                  key={img.id ?? idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`Show product image ${idx + 1}`}
                  className={`h-[68px] w-[68px] shrink-0 overflow-hidden border ${
                    idx === activeImageIdx ? 'border-ink' : 'border-hairline'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.altText || `${product.name} view ${idx + 1}`}
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Panel */}
        <div className="space-y-5 lg:sticky lg:top-36 lg:self-start">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-champagne-dark">
              {product.category.name}
              {product.occasion ? ` • ${product.occasion}` : ''}
            </p>
            <h1 className="mt-2 font-display text-3xl font-medium leading-tight text-ink sm:text-[34px]">
              {product.name}
            </h1>
            {selectedVariant && (
              <p className="mt-1.5 text-xs text-stone">SKU: {selectedVariant.sku}</p>
            )}
          </div>

          {/* Conditional Verified Certification Badges ONLY */}
          {hasAnyVerifiedCert && (
            <div className="flex flex-wrap gap-2">
              {product.certifications.hasIgiCert && (
                <Badge tone="sage">
                  <ShieldCheck className="mr-1 h-3.5 w-3.5" /> IGI Certified
                </Badge>
              )}
              {product.certifications.hasSglCert && (
                <Badge tone="sage">
                  <ShieldCheck className="mr-1 h-3.5 w-3.5" /> SGL Certified
                </Badge>
              )}
              {product.certifications.bisHallmarkCode && (
                <Badge tone="gold">
                  BIS Hallmark: {product.certifications.bisHallmarkCode}
                </Badge>
              )}
            </div>
          )}

          {/* Price Headline */}
          <div className="border-y border-hairline py-4">
            {priceBreakup?.status === 'calculated' ? (
              <>
                <p className="tabular-nums font-display text-3xl font-semibold text-ink">
                  {formatInrFromPaise(priceBreakup.finalTotalPaise)}
                </p>
                <p className="mt-1 text-xs text-stone">Inclusive of GST (INR ₹)</p>
              </>
            ) : (
              <div>
                <p className="text-sm font-semibold text-amber">
                  {priceBreakup?.status === 'demo_placeholder'
                    ? 'Demo Placeholder — Price Not Active'
                    : 'Final Price Awaiting Client Confirmation'}
                </p>
                {priceBreakup?.message && (
                  <p className="mt-1 text-xs leading-relaxed text-stone">{priceBreakup.message}</p>
                )}
              </div>
            )}
          </div>

          {/* Variant / Metal Selection */}
          {product.variants.length > 0 && (
            <div>
              <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
                Metal &amp; Purity
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {product.variants.map((v) => {
                  const active = v.id === selectedVariant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`rounded-sm border px-3 py-2.5 text-left text-xs transition-colors ${
                        active
                          ? 'border-heritage bg-heritage text-ivory'
                          : 'border-hairline bg-surface text-ink hover:border-champagne'
                      }`}
                    >
                      <span className="font-semibold">
                        {v.metalPurity} {formatMetalType(v.metalType)}
                      </span>
                      {v.ringSize && (
                        <span className={`ml-1.5 text-[11px] ${active ? 'text-ivory/80' : 'text-stone'}`}>
                          • Size {v.ringSize}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {ringSizes.length > 0 && (
            <p className="text-xs text-stone">
              Available sizes in this record: <span className="font-medium text-ink">{ringSizes.join(', ')}</span>
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="primary"
              className="flex-1 gap-2"
              disabled={!selectedVariant}
              onClick={async () => {
                if (!selectedVariant) return;
                setActionNotice(null);
                try {
                  await addItem(product.id, selectedVariant.id, 1);
                  setActionNotice(
                    product.isDemo
                      ? 'Added demo draft to bag for QA testing (blocked from checkout).'
                      : 'Added to your shopping bag.'
                  );
                } catch (err) {
                  setActionNotice(err instanceof Error ? err.message : 'Unable to add item to bag.');
                }
              }}
            >
              <ShoppingBag className="h-4 w-4" />
              {product.isDemo ? 'Add Demo to Bag (QA)' : 'Add to Bag'}
            </Button>

            <Button
              variant="outline"
              aria-label="Add to wishlist"
              onClick={async () => {
                setActionNotice(null);
                if (!token) {
                  setActionNotice('Please sign in via /login to save items to your persistent wishlist.');
                  return;
                }
                try {
                  await apiFetch('/account/wishlist', {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${token}` },
                    body: JSON.stringify({
                      productId: product.id,
                      variantId: selectedVariant?.id ?? null,
                    }),
                  });
                  setActionNotice('Saved to your wishlist.');
                } catch (err) {
                  setActionNotice(err instanceof Error ? err.message : 'Unable to save to wishlist.');
                }
              }}
            >
              <Heart className="h-4 w-4" />
            </Button>
          </div>

          {actionNotice && (
            <p className="rounded-sm border border-hairline bg-ivory px-3.5 py-2.5 text-xs text-stone">
              {actionNotice}
            </p>
          )}

          {/* Pincode Delivery Check */}
          <div className="border-y border-hairline py-4">
            <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
              <Truck className="h-4 w-4 text-champagne-dark" />
              Check Delivery Pincode (India)
            </p>
            <form onSubmit={handleCheckPincode} className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit pincode"
                className="flex-1 rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs text-ink focus:border-champagne focus:outline-none"
              />
              <Button type="submit" variant="outline" className="px-4 py-2" disabled={pincodeLoading}>
                {pincodeLoading ? 'Checking…' : 'Check'}
              </Button>
            </form>
            {pincodeError && <p className="mt-2 text-xs text-crimson">{pincodeError}</p>}
            {pincodeResult && (
              <p className="mt-2 text-xs text-stone">{pincodeResult.message}</p>
            )}
          </div>

          {/* Transparent INR Price Breakup */}
          <div className="border-y border-hairline py-4">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
              Transparent Price Breakup (INR ₹)
            </p>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-stone">Metal Price</dt>
                <dd className="tabular-nums font-medium text-ink">
                  {formatInrFromPaise(priceBreakup?.metalPricePaise)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone">Diamond Price</dt>
                <dd className="tabular-nums font-medium text-ink">
                  {formatInrFromPaise(priceBreakup?.diamondPricePaise)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone">Making Charges</dt>
                <dd className="tabular-nums font-medium text-ink">
                  {formatInrFromPaise(priceBreakup?.makingChargePaise)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone">
                  GST {priceBreakup?.gstRateBps ? `(${formatBpsAsPercent(priceBreakup.gstRateBps)})` : ''}
                </dt>
                <dd className="tabular-nums font-medium text-ink">
                  {formatInrFromPaise(priceBreakup?.gstPaise)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-hairline pt-2 text-sm font-semibold">
                <dt className="text-ink">Final Payable Amount</dt>
                <dd className="tabular-nums text-ink">
                  {formatInrFromPaise(priceBreakup?.finalTotalPaise)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Description & Specs */}
          <div className="border-y border-hairline py-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
              Specifications &amp; Diamond Details
            </p>
            {product.shortDescription && (
              <p className="mb-3 text-xs leading-relaxed text-stone">{product.shortDescription}</p>
            )}
            <dl className="grid grid-cols-2 gap-y-2 text-xs">
              <dt className="text-stone">Metal</dt>
              <dd className="font-medium text-ink">
                {selectedVariant
                  ? `${selectedVariant.metalPurity} ${formatMetalType(selectedVariant.metalType)}`
                  : '—'}
              </dd>
              <dt className="text-stone">Diamond Shape</dt>
              <dd className="font-medium text-ink">{selectedVariant?.diamondShape || '—'}</dd>
              <dt className="text-stone">Diamond Carat</dt>
              <dd className="font-medium text-ink">
                {selectedVariant?.diamondCarat ? `${selectedVariant.diamondCarat} ct` : '—'}
              </dd>
              <dt className="text-stone">Color / Clarity</dt>
              <dd className="font-medium text-ink">
                {selectedVariant?.diamondColor || selectedVariant?.diamondClarity
                  ? `${selectedVariant?.diamondColor || '—'} / ${selectedVariant?.diamondClarity || '—'}`
                  : 'Pending spec sheet'}
              </dd>
              <dt className="text-stone">Availability</dt>
              <dd className="font-medium text-ink">
                {selectedVariant?.isReadyToShip ? 'Ready to Ship' : 'Made to Order / Pending Stock'}
              </dd>
            </dl>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {product.relatedProducts.length > 0 && (
        <section className="border-t border-hairline pt-12">
          <h2 className="mb-6 font-display text-3xl font-medium text-ink">You May Also Like</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {product.relatedProducts.map((rp) => {
              const cardItem: ProductListItem = {
                id: rp.id,
                name: rp.name,
                slug: rp.slug,
                shortDescription: null,
                category: rp.category,
                collection: null,
                occasion: rp.occasion,
                gender: null,
                isReadyToShip: rp.isReadyToShip,
                isFeatured: false,
                isDemo: rp.isDemo,
                status: 'draft',
                certifications: { hasIgiCert: false, hasSglCert: false, bisHallmarkCode: null },
                primaryImage: rp.primaryImage,
                defaultVariant: rp.defaultVariant
                  ? {
                      id: 0,
                      sku: '',
                      metalType: '',
                      metalPurity: rp.defaultVariant.metalPurity,
                      diamondCarat: rp.defaultVariant.diamondCarat,
                      diamondShape: rp.defaultVariant.diamondShape,
                      stockQty: 0,
                    }
                  : null,
                availablePurities: rp.defaultVariant ? [rp.defaultVariant.metalPurity] : [],
                availableShapes: rp.defaultVariant?.diamondShape
                  ? [rp.defaultVariant.diamondShape]
                  : [],
                caratRange: null,
                priceBreakup: rp.priceBreakup,
                displayPricePaise: rp.priceBreakup?.finalTotalPaise ?? null,
              };
              return <ProductCard key={rp.id} product={cardItem} />;
            })}
          </div>
        </section>
      )}
      <RecentlyViewed currentSlug={product.slug} />
    </div>
  );
}
