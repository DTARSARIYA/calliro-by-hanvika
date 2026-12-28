import { useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Gem, Heart, Loader2, ShoppingBag } from 'lucide-react';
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
  imageRatio?: 'portrait' | 'square';
  imageFit?: 'cover' | 'contain';
  showCategoryLabel?: boolean;
  showQuickAddBag?: boolean;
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
      className: 'bg-[#003049] text-[#FFFFFF]',
    };
  }
  if (product.isFeatured) {
    return {
      label: 'Bestseller',
      className: 'bg-[#FFFFFF]/95 text-[#003049] border border-[#003049]/15',
    };
  }
  if (product.isReadyToShip) {
    return {
      label: 'Ready to Ship',
      className: 'bg-[#FFFFFF]/95 text-[#003049] border border-[#003049]/15',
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
  imageRatio = 'portrait',
  imageFit = 'cover',
  showCategoryLabel = true,
  showQuickAddBag = true,
}: ProductCardProps) {
  const isCompact = variant === 'compact';
  const navigate = useNavigate();
  const { token } = useAuth();
  const { addItem } = useCart();

  const displayTitle = cleanDisplayTitle(product.name);
  const swatches: ProductMetalSwatch[] = product.metalSwatches ?? [];
  const hasMultipleSwatches = swatches.length > 1;

  const [selectedSwatchIdx] = useState(0);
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
    !activeSwatch?.imageUrl &&
    product.secondaryImage?.url &&
    product.secondaryImage.url !== primaryImageSrc
      ? product.secondaryImage.url
      : null;

  const displayPricePaise = activeSwatch?.pricePaise ?? product.displayPricePaise;
  const hasValidPrice = typeof displayPricePaise === 'number' && displayPricePaise > 0;
  const swatchPrices = swatches
    .map((s) => s.pricePaise)
    .filter((p): p is number => typeof p === 'number' && p > 0);
  const hasPriceRange =
    swatchPrices.length > 1 && Math.min(...swatchPrices) !== Math.max(...swatchPrices);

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
  const categoryLabel = product.category?.name?.replace(/s$/i, (m, off, s) =>
    s.toLowerCase() === 'earrings' || off < s.length - 1 ? m : ''
  ) || '';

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
      window.setTimeout(() => setAdded(false), 1200);
    } catch {
      navigate(targetHref);
    } finally {
      setAdding(false);
    }
  }

  const aspectClass = imageRatio === 'square' ? 'aspect-square' : 'aspect-[4/5]';
  const fitClass =
    imageFit === 'contain'
      ? 'object-contain object-center p-3'
      : 'object-cover object-center';

  return (
    <article
      data-product-slug={product.slug}
      style={{
        borderColor: 'color-mix(in srgb, var(--color-primary) 12%, transparent)',
        boxShadow: '0 6px 20px color-mix(in srgb, var(--color-primary) 6%, transparent)',
      }}
      className={`group relative flex h-full flex-col rounded-[18px] border bg-white font-sans transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transform-none motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-[3px] [@media(hover:hover)_and_(pointer:fine)]:hover:!border-[color-mix(in_srgb,var(--color-primary)_22%,transparent)] ${
        isCompact ? 'p-2' : 'p-2.5 sm:p-3'
      }`}
    >
      {/* Inner Rounded Image Well */}
      <div
        className={`relative w-full overflow-hidden rounded-[14px] bg-[var(--color-surface-soft)] ${aspectClass}`}
      >
        <Link
          href={targetHref}
          aria-label={`View ${displayTitle}`}
          className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003049] focus-visible:ring-offset-2"
        >
          {primaryImageSrc ? (
            <>
              <SmoothImage
                src={primaryImageSrc}
                alt={product.primaryImage?.altText || displayTitle}
                className={`h-full w-full transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transform-none motion-reduce:transition-none ${fitClass} ${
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
                  alt={product.secondaryImage?.altText || `${displayTitle} alternate view`}
                  loading="lazy"
                  className={`pointer-events-none absolute inset-0 h-full w-full opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 ${fitClass}`}
                />
              )}
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#003049]/45">
              <Gem className="h-8 w-8 stroke-[1]" />
              <span className="font-sans text-[10px] uppercase tracking-[0.14em]">
                Image coming soon
              </span>
            </div>
          )}
        </Link>

        {/* Quiet Top-Left Micro Badge */}
        {badge && (
          <span
            className={`pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-full px-2.5 py-1 font-sans text-[10px] font-medium uppercase leading-none tracking-[0.1em] ${badge.className}`}
          >
            {badge.label}
          </span>
        )}

        {/* Top-Right Wishlist Heart Button */}
        <button
          type="button"
          onClick={handleWishlistClick}
          disabled={wishBusy}
          aria-label={
            isWishlisted
              ? `Remove ${displayTitle} from wishlist`
              : `Save ${displayTitle} to wishlist`
          }
          aria-pressed={isWishlisted}
          style={{
            borderColor: 'color-mix(in srgb, var(--color-primary) 14%, transparent)',
          }}
          className="absolute right-2.5 top-2.5 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border bg-white/90 text-[#003049] backdrop-blur-sm transition-[background-color,color,border-color,transform] duration-200 ease-out hover:border-[#003049]/35 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003049] focus-visible:ring-offset-1 md:h-9 md:w-9"
        >
          {wishBusy ? (
            <Loader2 className="h-4 w-4 animate-spin stroke-[1.75]" />
          ) : (
            <Heart
              className={`h-4 w-4 stroke-[1.75] transition-colors ${
                isWishlisted ? 'fill-[#003049] text-[#003049]' : 'text-[#003049]'
              }`}
            />
          )}
        </button>
      </div>

      {/* Content Area */}
      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3">
        <h3
          className={`font-sans font-semibold leading-snug text-[#000000] transition-colors duration-200 group-hover:text-[#003049] ${
            isCompact ? 'line-clamp-1 text-[13px]' : 'line-clamp-2 text-[14px] md:text-[15px]'
          }`}
        >
          <Link
            href={targetHref}
            className="focus-visible:rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003049] focus-visible:ring-offset-1"
          >
            {displayTitle}
          </Link>
        </h3>

        {showCategoryLabel && categoryLabel && (
          <p
            style={{ color: 'color-mix(in srgb, var(--color-primary) 62%, transparent)' }}
            className="mt-0.5 truncate font-sans text-[11.5px] font-normal md:text-[12px]"
          >
            {categoryLabel}
          </p>
        )}

        {/* Bottom Price + Quick-Add Bag Row */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
          <span
            className={`tabular-nums font-sans font-bold leading-none ${
              isCompact ? 'text-[13.5px]' : 'text-[14px] md:text-[15.5px]'
            } ${!hasValidPrice || isOutOfStock ? 'text-[#003049]/70' : 'text-[#000000]'}`}
          >
            {hasValidPrice
              ? `${hasPriceRange ? 'From ' : ''}${formatInrFromPaise(displayPricePaise)}`
              : 'Price on request'}
          </span>

          {showQuickAddBag && !isCompact && (
            <button
              type="button"
              onClick={handleQuickAddClick}
              disabled={isOutOfStock || adding}
              aria-label={
                isOutOfStock
                  ? `${displayTitle} is sold out`
                  : `Add ${displayTitle} to bag`
              }
              title={
                isOutOfStock
                  ? 'Sold Out'
                  : canQuickAdd
                    ? 'Add to bag'
                    : needsSizeSelection
                      ? 'Select size'
                      : 'View piece'
              }
              className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[11px] border transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003049] focus-visible:ring-offset-1 md:h-10 md:w-10 ${
                isOutOfStock
                  ? 'cursor-not-allowed border-[#003049]/15 bg-[#FFFFFF] text-[#003049]/40'
                  : added
                    ? 'border-[#003049] bg-[#FFFFFF] text-[#003049]'
                    : 'border-[#003049] bg-[#003049] text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#003049]'
              }`}
            >
              {adding ? (
                <Loader2 className="h-[17px] w-[17px] animate-spin stroke-[1.75]" />
              ) : added ? (
                <Check className="h-[18px] w-[18px] stroke-[2]" />
              ) : (
                <ShoppingBag className="h-[17px] w-[17px] stroke-[1.75] md:h-[18px] md:w-[18px]" />
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
