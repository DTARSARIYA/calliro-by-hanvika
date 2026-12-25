import { useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Gem, Heart, Loader2, Star } from 'lucide-react';
import Link from '@/compat/link';
import { formatInrFromPaise } from '@/lib/format';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { SmoothImage } from '@/components/ui/SmoothImage';
import type { ProductListItem, ProductMetalSwatch } from '@/types';

export interface ProductCardProps {
  product: ProductListItem;
  variant?: 'default' | 'compact';
  isWishlisted?: boolean;
  onWishlistToggle?: (productId: number) => void;
  wishlistLoading?: boolean;
  imageFit?: 'cover' | 'contain';
}

const SIZE_SENSITIVE_CATEGORIES = new Set([
  'solitaires',
  'engagement-rings',
  'cocktail-rings',
  'mens-bands',
  'womens-bands',
  'rings',
  'bangles',
]);

function getSingleBadge(
  product: ProductListItem,
  isOutOfStock: boolean,
  discountPercent: number | null
): { label: string; className: string } | null {
  if (isOutOfStock) {
    return {
      label: 'Sold Out',
      className: 'bg-[#24211F]/80 text-white',
    };
  }
  if (product.isDemo) {
    return {
      label: 'DEMO',
      className: 'bg-amber-50/95 text-amber-900 border border-amber-200/80',
    };
  }
  if (discountPercent && discountPercent > 0) {
    return {
      label: `-${discountPercent}%`,
      className: 'bg-heritage text-ivory',
    };
  }
  if (product.certifications?.hasIgiCert || product.certifications?.hasSglCert) {
    return {
      label: 'Verified',
      className: 'bg-white/92 text-ink border border-[#ECE7DF]',
    };
  }
  if (product.isReadyToShip) {
    return {
      label: 'Ready to Ship',
      className: 'bg-white/92 text-heritage border border-[#ECE7DF]',
    };
  }
  return null;
}

export function ProductCard({
  product,
  variant = 'default',
  isWishlisted: controlledWishlisted,
  onWishlistToggle,
  wishlistLoading: controlledWishlistLoading = false,
  imageFit = 'cover',
}: ProductCardProps) {
  const isCompact = variant === 'compact';
  const navigate = useNavigate();
  const { token } = useAuth();
  const { addItem } = useCart();

  const swatches: ProductMetalSwatch[] = product.metalSwatches ?? [];
  const hasMultipleSwatches = swatches.length > 1;
  const visibleSwatches = hasMultipleSwatches ? swatches.slice(0, 4) : [];
  const overflowSwatches = hasMultipleSwatches ? Math.max(0, swatches.length - 4) : 0;

  const [selectedSwatchIdx, setSelectedSwatchIdx] = useState(0);
  const [localWishlisted, setLocalWishlisted] = useState(false);
  const [localWishBusy, setLocalWishBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const activeSwatch = hasMultipleSwatches ? swatches[selectedSwatchIdx] ?? null : null;
  const isWishlisted = controlledWishlisted !== undefined ? controlledWishlisted : localWishlisted;
  const wishBusy = controlledWishlistLoading || localWishBusy;

  const targetHref = activeSwatch?.href || `/products/${product.slug}`;
  const primaryImageSrc = activeSwatch?.imageUrl ?? product.primaryImage?.url ?? null;
  const secondaryImageSrc =
    !activeSwatch?.imageUrl && product.secondaryImage?.url && product.secondaryImage.url !== primaryImageSrc
      ? product.secondaryImage.url
      : null;

  const isCalculated =
    activeSwatch?.pricePaise != null || product.priceBreakup?.status === 'calculated';
  const displayPricePaise = activeSwatch?.pricePaise ?? product.displayPricePaise;
  const compareAtPaise =
    product.compareAtPricePaise && displayPricePaise && product.compareAtPricePaise > displayPricePaise
      ? product.compareAtPricePaise
      : null;
  const discountPercent = compareAtPaise
    ? Math.round(((compareAtPaise - displayPricePaise!) / compareAtPaise) * 100)
    : null;

  const hasTrackedStock = Boolean(product.defaultVariant && product.defaultVariant.id > 0);
  const isOutOfStock =
    hasTrackedStock &&
    !product.isReadyToShip &&
    (product.defaultVariant?.stockQty ?? 0) <= 0;

  const needsSizeSelection =
    Boolean(product.requiresSizeSelection) ||
    SIZE_SENSITIVE_CATEGORIES.has(product.category?.slug?.toLowerCase() || '');

  const canQuickAdd =
    !isOutOfStock &&
    isCalculated &&
    hasTrackedStock &&
    !needsSizeSelection &&
    Boolean(activeSwatch?.variantId || product.defaultVariant?.id);

  const badge = getSingleBadge(product, isOutOfStock, discountPercent);

  const specParts: string[] = [];
  if (product.availablePurities?.length > 0) {
    specParts.push(`${product.availablePurities.slice(0, 2).join(' / ')} Gold`);
  }
  if (product.defaultVariant?.diamondCarat) {
    specParts.push(`${product.defaultVariant.diamondCarat} ct`);
  } else if (product.defaultVariant?.diamondShape) {
    specParts.push(product.defaultVariant.diamondShape);
  }
  const microLabel =
    specParts.length > 0
      ? specParts.join(' • ')
      : product.certifications?.hasIgiCert || product.certifications?.hasSglCert
        ? 'Verified Certificate'
        : product.category?.name || '';

  const showRating =
    typeof product.reviewCount === 'number' &&
    product.reviewCount > 0 &&
    typeof product.averageRating === 'number' &&
    product.averageRating > 0;

  async function handleWishlistClick(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (wishBusy) return;

    if (onWishlistToggle) {
      onWishlistToggle(product.id);
      return;
    }

    if (!token) {
      navigate('/login');
      return;
    }

    setLocalWishBusy(true);
    try {
      if (isWishlisted) {
        await apiFetch(`/account/wishlist/${product.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        setLocalWishlisted(false);
      } else {
        await apiFetch(`/account/wishlist/${product.id}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        setLocalWishlisted(true);
      }
    } catch {
      // Keep UI calm if backend rejects or is unreachable
    } finally {
      setLocalWishBusy(false);
    }
  }

  async function handleQuickAddClick(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (adding || added || isOutOfStock) return;

    if (!canQuickAdd) {
      navigate(targetHref);
      return;
    }

    const variantId = activeSwatch?.variantId ?? product.defaultVariant?.id;
    if (!variantId) {
      navigate(targetHref);
      return;
    }

    setAdding(true);
    try {
      await addItem(product.id, variantId, 1);
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1800);
    } catch {
      navigate(targetHref);
    } finally {
      setAdding(false);
    }
  }

  function handleSwatchClick(e: MouseEvent<HTMLButtonElement>, idx: number) {
    e.preventDefault();
    e.stopPropagation();
    setSelectedSwatchIdx(idx);
  }

  const imageFitClasses =
    imageFit === 'contain' ? 'object-contain p-4' : 'object-cover object-center';

  return (
    <article
      className="group relative flex h-full flex-col bg-transparent"
      data-product-slug={product.slug}
    >
      {/* Media Container */}
      <div
        className={`relative w-full overflow-hidden rounded-[2px] border border-[#ECE7DF]/70 bg-[#F7F5F2] transition-colors duration-250 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:border-[#D9D0C3] ${
          isCompact ? 'aspect-square' : 'aspect-[4/5]'
        }`}
      >
        <Link
          href={targetHref}
          aria-label={`View ${product.name}`}
          className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-heritage focus-visible:ring-offset-2"
        >
          {primaryImageSrc ? (
            <>
              <SmoothImage
                src={primaryImageSrc}
                alt={product.primaryImage?.altText || product.name}
                className={`h-full w-full ${imageFitClasses} transition-[transform,opacity] duration-500 ease-out motion-reduce:transform-none motion-reduce:transition-none ${
                  isOutOfStock ? 'opacity-70 saturate-[0.75]' : ''
                } ${
                  secondaryImageSrc
                    ? '[@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-0'
                    : '[@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]'
                }`}
              />
              {secondaryImageSrc && (
                <img
                  src={secondaryImageSrc}
                  alt={product.secondaryImage?.altText || `${product.name} alternate view`}
                  loading="lazy"
                  className={`pointer-events-none absolute inset-0 h-full w-full ${imageFitClasses} opacity-0 transition-opacity duration-500 ease-out motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100`}
                />
              )}
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-stone/45">
              <Gem className="h-8 w-8 stroke-[1]" />
              <span className="font-sans text-[10px] uppercase tracking-[0.12em]">
                Photo pending
              </span>
            </div>
          )}
        </Link>

        {/* Single Minimal Top-Left Badge */}
        {badge && (
          <span
            className={`pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-[2px] px-2 py-0.5 font-sans text-[9.5px] font-medium uppercase tracking-[0.1em] ${badge.className}`}
          >
            {badge.label}
          </span>
        )}

        {/* Top-Right Wishlist Heart (sibling button, never nested inside Link) */}
        <button
          type="button"
          onClick={handleWishlistClick}
          disabled={wishBusy}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={isWishlisted}
          className={`absolute right-2 top-2 z-10 flex h-8 w-8 min-h-[32px] min-w-[32px] cursor-pointer items-center justify-center rounded-full border transition-[background-color,color,border-color,opacity,transform] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-heritage focus-visible:ring-offset-1 motion-reduce:transition-none sm:right-2.5 sm:top-2.5 ${
            isWishlisted
              ? 'border-heritage/20 bg-white text-heritage opacity-100 shadow-sm'
              : 'border-transparent bg-white/85 text-ink/80 opacity-100 [@media(hover:hover)_and_(pointer:fine)]:opacity-85 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E4DCD0] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white [@media(hover:hover)_and_(pointer:fine)]:hover:text-heritage'
          }`}
        >
          {wishBusy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin stroke-[1.6]" />
          ) : (
            <Heart
              className={`h-3.5 w-3.5 stroke-[1.5] transition-colors ${
                isWishlisted ? 'fill-heritage text-heritage' : ''
              }`}
            />
          )}
        </button>

        {/* Desktop Hover Bottom Action Strip (hidden on touch/compact cards to keep imagery clean) */}
        {!isCompact && (
          <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-10 hidden sm:block">
            <button
              type="button"
              onClick={handleQuickAddClick}
              disabled={isOutOfStock || adding}
              aria-label={
                isOutOfStock
                  ? `${product.name} is sold out`
                  : canQuickAdd
                    ? `Quick add ${product.name} to bag`
                    : needsSizeSelection
                      ? `Select size for ${product.name}`
                      : `View ${product.name}`
              }
              className={`pointer-events-auto flex w-full translate-y-2 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 py-2 font-sans text-[10px] font-medium uppercase tracking-[0.14em] opacity-0 backdrop-blur-sm transition-[opacity,transform,background-color,color,border-color] duration-250 ease-out focus-visible:translate-y-0 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-heritage motion-reduce:transform-none motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 ${
                isOutOfStock
                  ? 'cursor-not-allowed border-[#DCD5CA] bg-white/90 text-stone'
                  : added
                    ? 'border-heritage bg-heritage text-ivory'
                    : 'border-[#E7E2DA] bg-white/92 text-ink hover:border-heritage hover:bg-heritage hover:text-ivory'
              }`}
            >
              {adding ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Adding…
                </>
              ) : added ? (
                <>
                  <Check className="h-3 w-3" />
                  Added to Bag
                </>
              ) : isOutOfStock ? (
                'Sold Out'
              ) : canQuickAdd ? (
                'Quick Add'
              ) : needsSizeSelection ? (
                'Select Size'
              ) : (
                'View Piece'
              )}
            </button>
          </div>
        )}
      </div>

      {/* Content Stack Below Image */}
      <div className={`flex flex-1 flex-col ${isCompact ? 'pt-2.5' : 'pt-3.5'}`}>
        {/* Metal Tone Swatches (only if > 1 variant swatch exists) */}
        {visibleSwatches.length > 0 && (
          <div className="mb-2 flex items-center gap-1.5 overflow-hidden">
            {visibleSwatches.map((swatch, idx) => {
              const isSelected = idx === selectedSwatchIdx;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={(e) => handleSwatchClick(e, idx)}
                  aria-label={`Select ${swatch.label} finish for ${product.name}`}
                  aria-pressed={isSelected}
                  title={swatch.label}
                  className={`flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-[border-color,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-heritage focus-visible:ring-offset-1 ${
                    isSelected ? 'border-ink' : 'border-transparent hover:border-stone/50'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-black/10"
                    style={{ backgroundColor: swatch.hex }}
                  />
                </button>
              );
            })}
            {overflowSwatches > 0 && (
              <span className="font-sans text-[10px] text-stone">+{overflowSwatches}</span>
            )}
          </div>
        )}

        {/* Micro-label (short real spec or category) */}
        {microLabel && (
          <p className="truncate font-sans text-[10px] uppercase tracking-[0.12em] text-stone">
            {microLabel}
          </p>
        )}

        {/* Product Title — clamped to 2 lines with consistent min-height so price rows align */}
        <h3
          className={`mt-1 line-clamp-2 font-sans font-normal leading-[1.35] text-ink transition-colors duration-200 ${
            isCompact
              ? 'min-h-[2.7em] text-[12.5px]'
              : 'min-h-[2.7em] text-[13px] sm:text-[13.5px]'
          }`}
        >
          <Link
            href={targetHref}
            className="hover:text-heritage focus-visible:rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-heritage focus-visible:ring-offset-1"
          >
            {product.name}
          </Link>
        </h3>

        {/* Price Row + Optional Real Rating */}
        <div className="mt-auto pt-2">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span
              className={`tabular-nums font-sans font-semibold text-ink ${
                isCompact ? 'text-[13px]' : 'text-[13.5px] sm:text-[14.5px]'
              } ${isOutOfStock ? 'text-stone' : ''}`}
            >
              {isCalculated && displayPricePaise != null
                ? formatInrFromPaise(displayPricePaise)
                : 'Price pending'}
            </span>
            {compareAtPaise && (
              <span className="tabular-nums font-sans text-[11.5px] font-normal text-stone line-through">
                {formatInrFromPaise(compareAtPaise)}
              </span>
            )}
          </div>

          {showRating && (
            <div className="mt-1 flex items-center gap-1 font-sans text-[11px] text-stone">
              <Star className="h-3 w-3 fill-champagne text-champagne" />
              <span className="tabular-nums font-medium text-ink">
                {product.averageRating!.toFixed(1)}
              </span>
              <span className="tabular-nums">({product.reviewCount})</span>
            </div>
          )}

          {isOutOfStock && (
            <p className="mt-1 font-sans text-[10.5px] uppercase tracking-[0.08em] text-stone/80">
              Currently unavailable
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
