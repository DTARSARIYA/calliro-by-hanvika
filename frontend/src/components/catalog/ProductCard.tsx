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

function cleanDisplayTitle(name: string): string {
  return name.replace(/\s*\(Sample\)\s*$/i, '').trim();
}

function getSingleBadge(
  product: ProductListItem,
  isOutOfStock: boolean
): { label: string; className: string } | null {
  if (isOutOfStock) {
    return {
      label: 'Sold Out',
      className: 'bg-[#3E2B2A]/80 text-[#FAF7F0]',
    };
  }
  if (product.isFeatured) {
    return {
      label: 'Bestseller',
      className: 'bg-white/90 text-[#5A413F] border border-[#E5DDD6]/80',
    };
  }
  if (product.isReadyToShip) {
    return {
      label: 'Ready to Ship',
      className: 'bg-white/90 text-[#5A413F] border border-[#E5DDD6]/80',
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
}: ProductCardProps) {
  const isCompact = variant === 'compact';
  const navigate = useNavigate();
  const { token } = useAuth();
  const { addItem } = useCart();

  const displayTitle = cleanDisplayTitle(product.name);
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

  const displayPricePaise = activeSwatch?.pricePaise ?? product.displayPricePaise;
  const hasValidPrice = typeof displayPricePaise === 'number' && displayPricePaise > 0;
  const compareAtPaise =
    hasValidPrice &&
    typeof product.compareAtPricePaise === 'number' &&
    product.compareAtPricePaise > displayPricePaise
      ? product.compareAtPricePaise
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
    hasValidPrice &&
    hasTrackedStock &&
    !needsSizeSelection &&
    Boolean(activeSwatch?.variantId || product.defaultVariant?.id);

  const badge = getSingleBadge(product, isOutOfStock);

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
      ? specParts.join(' · ')
      : product.certifications?.hasIgiCert || product.certifications?.hasSglCert
        ? 'Certified Lab-Grown'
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

  return (
    <article
      className="group relative flex h-full flex-col bg-transparent font-sans"
      data-product-slug={product.slug}
    >
      {/* Full-bleed locked 4:5 Editorial Image Frame */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[4px] bg-[#FAF7F0]">
        <Link
          href={targetHref}
          aria-label={`View ${displayTitle}`}
          className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A413F] focus-visible:ring-offset-2"
        >
          {primaryImageSrc ? (
            <>
              <SmoothImage
                src={primaryImageSrc}
                alt={product.primaryImage?.altText || displayTitle}
                className={`h-full w-full object-cover object-center transition-[transform,opacity] duration-500 ease-out motion-reduce:transform-none motion-reduce:transition-none ${
                  isOutOfStock ? 'opacity-70 saturate-[0.75]' : ''
                } ${
                  secondaryImageSrc
                    ? '[@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-0'
                    : '[@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]'
                }`}
              />
              {secondaryImageSrc && (
                <img
                  src={secondaryImageSrc}
                  alt={product.secondaryImage?.altText || `${displayTitle} alternate view`}
                  loading="lazy"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-0 transition-opacity duration-500 ease-out motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#75605D]/50">
              <Gem className="h-8 w-8 stroke-[1]" />
              <span className="font-sans text-[10px] uppercase tracking-[0.14em]">
                Image coming soon
              </span>
            </div>
          )}
        </Link>

        {/* Conditional Single Understated Top-Left Micro-Badge */}
        {badge && (
          <span
            className={`pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-[2px] px-2 py-0.5 font-sans text-[9.5px] font-medium uppercase tracking-[0.12em] ${badge.className}`}
          >
            {badge.label}
          </span>
        )}

        {/* Quiet Top-Right Wishlist Heart */}
        <button
          type="button"
          onClick={handleWishlistClick}
          disabled={wishBusy}
          aria-label={isWishlisted ? `Remove ${displayTitle} from wishlist` : `Save ${displayTitle} to wishlist`}
          aria-pressed={isWishlisted}
          className={`absolute right-2.5 top-2.5 z-10 flex h-8 w-8 min-h-[32px] min-w-[32px] cursor-pointer items-center justify-center rounded-full border transition-[background-color,color,border-color,opacity] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A413F] focus-visible:ring-offset-1 motion-reduce:transition-none ${
            isWishlisted
              ? 'border-[#5A413F]/15 bg-white text-[#5A413F]'
              : 'border-transparent bg-white/80 text-[#3E2B2A]/80 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#E5DDD6] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#5A413F]'
          }`}
        >
          {wishBusy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin stroke-[1.5]" />
          ) : (
            <Heart
              className={`h-3.5 w-3.5 stroke-[1.5] transition-colors ${
                isWishlisted ? 'fill-[#5A413F] text-[#5A413F]' : ''
              }`}
            />
          )}
        </button>

        {/* Subtle Bottom-Edge Hover Action Bar (desktop fine-pointer only, zero CLS) */}
        {!isCompact && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden sm:block">
            <button
              type="button"
              onClick={handleQuickAddClick}
              disabled={isOutOfStock || adding}
              aria-label={
                isOutOfStock
                  ? `${displayTitle} is sold out`
                  : canQuickAdd
                    ? `Quick add ${displayTitle} to bag`
                    : needsSizeSelection
                      ? `Select size for ${displayTitle}`
                      : `View ${displayTitle}`
              }
              className={`pointer-events-auto flex w-full translate-y-full cursor-pointer items-center justify-center gap-1.5 border-t px-3 py-2.5 font-sans text-[10px] font-medium uppercase tracking-[0.16em] opacity-0 backdrop-blur-sm transition-[opacity,transform,background-color,color,border-color] duration-300 ease-out focus-visible:translate-y-0 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A413F] motion-reduce:transform-none motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 ${
                isOutOfStock
                  ? 'cursor-not-allowed border-[#E5DDD6] bg-[#FAF7F0]/95 text-[#75605D]'
                  : added
                    ? 'border-[#5A413F] bg-[#5A413F] text-[#FAF7F0]'
                    : 'border-[#E5DDD6] bg-white/95 text-[#3E2B2A] hover:border-[#5A413F] hover:bg-[#5A413F] hover:text-[#FAF7F0]'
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

      {/* Strict Vertical Content Stack */}
      <div className={`flex flex-1 flex-col ${isCompact ? 'pt-2.5' : 'pt-3.5'}`}>
        {/* Optional Subtle Metal Swatches */}
        {visibleSwatches.length > 0 && (
          <div className="mb-2 flex items-center gap-1.5 overflow-hidden">
            {visibleSwatches.map((swatch, idx) => {
              const isSelected = idx === selectedSwatchIdx;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={(e) => handleSwatchClick(e, idx)}
                  aria-label={`Select ${swatch.label} finish for ${displayTitle}`}
                  aria-pressed={isSelected}
                  title={swatch.label}
                  className={`flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A413F] focus-visible:ring-offset-1 ${
                    isSelected ? 'border-[#5A413F]' : 'border-transparent hover:border-[#75605D]/50'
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
              <span className="font-sans text-[10px] text-[#75605D]">+{overflowSwatches}</span>
            )}
          </div>
        )}

        {/* Product Title — clamped to 2 lines with consistent min-h so rows align razor-straight */}
        <h3
          className={`line-clamp-2 font-sans font-normal leading-[1.35] text-[#3E2B2A] ${
            isCompact
              ? 'min-h-[2.7em] text-[12.5px]'
              : 'min-h-[2.7em] text-[13.5px] sm:text-[14px]'
          }`}
        >
          <Link
            href={targetHref}
            className="transition-colors duration-200 hover:text-[#5A413F] focus-visible:rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A413F] focus-visible:ring-offset-1"
          >
            {displayTitle}
          </Link>
        </h3>

        {/* Short Real Metal / Diamond Micro-line */}
        {microLabel && (
          <p className="mt-1 truncate font-sans text-[11px] font-normal tracking-[0.02em] text-[#75605D]">
            {microLabel}
          </p>
        )}

        {/* Honest INR Price Row (always aligned to card bottom) */}
        <div className="mt-auto pt-2.5">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span
              className={`tabular-nums font-sans font-semibold ${
                isCompact ? 'text-[13px]' : 'text-[14px] sm:text-[14.5px]'
              } ${isOutOfStock || !hasValidPrice ? 'text-[#75605D]' : 'text-[#3E2B2A]'}`}
            >
              {hasValidPrice ? formatInrFromPaise(displayPricePaise) : 'Price on request'}
            </span>
            {compareAtPaise && (
              <span className="tabular-nums font-sans text-[12px] font-normal text-[#75605D] line-through">
                {formatInrFromPaise(compareAtPaise)}
              </span>
            )}
          </div>

          {showRating && (
            <div className="mt-1 flex items-center gap-1 font-sans text-[11px] text-[#75605D]">
              <Star className="h-3 w-3 fill-[#5A413F] text-[#5A413F]" />
              <span className="tabular-nums font-medium text-[#3E2B2A]">
                {product.averageRating!.toFixed(1)}
              </span>
              <span className="tabular-nums">({product.reviewCount})</span>
            </div>
          )}

          {isOutOfStock && (
            <p className="mt-1 font-sans text-[10px] uppercase tracking-[0.1em] text-[#75605D]">
              Currently unavailable
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
