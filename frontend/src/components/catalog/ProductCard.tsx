import Link from '@/compat/link';
import { Gem, Heart, ShoppingBag } from 'lucide-react';
import { formatInrFromPaise } from '@/lib/format';
import { SmoothImage } from '@/components/ui/SmoothImage';
import type { ProductListItem } from '@/types';

/**
 * 1:1 square `#F7F7F7` product card matching reference retail proportions.
 * Never fabricates MRP, strikethrough prices, discounts, or star ratings.
 */
export function ProductCard({ product }: { product: ProductListItem }) {
  const isCalculated = product.priceBreakup?.status === 'calculated';
  const imageSrc = product.primaryImage?.url || null;

  return (
    <Link href={`/products/${product.slug}`} className="group flex flex-col">
      <div className="relative aspect-square w-full overflow-hidden rounded-[2px] bg-[#F7F7F7]">
        {imageSrc ? (
          <SmoothImage
            src={imageSrc}
            alt={product.primaryImage?.altText || product.name}
            className="h-full w-full object-cover object-center transition-transform duration-700 ease-out sm:group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-stone/45">
            <Gem className="h-9 w-9 stroke-[1]" />
            <span className="text-[10px] tracking-[0.06em]">Photo pending</span>
          </div>
        )}

        {(product.isReadyToShip || product.isDemo) && (
          <span className="absolute left-2.5 top-2.5 rounded-[2px] bg-white/92 px-2 py-0.5 text-[10px] font-medium tracking-[0.03em] text-heritage">
            {product.isDemo ? 'DEMO' : 'Ready to ship'}
          </span>
        )}

        <span
          aria-hidden="true"
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink transition-colors group-hover:text-heritage"
        >
          <Heart className="h-4 w-4 stroke-[1.35]" />
        </span>

        <span
          aria-hidden="true"
          className="absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/92 text-ink transition-colors group-hover:bg-heritage group-hover:text-white"
        >
          <ShoppingBag className="h-3.5 w-3.5 stroke-[1.4]" />
        </span>
      </div>

      <div className="pt-3">
        <p className="tabular-nums text-[14.5px] font-medium text-ink">
          {isCalculated ? formatInrFromPaise(product.displayPricePaise) : 'Price pending'}
        </p>
        <h3 className="mt-0.5 line-clamp-1 font-sans text-[13px] font-normal text-stone group-hover:text-ink">
          {product.name}
        </h3>
        <p className="mt-1 text-[11px] text-stone/80">
          {product.availablePurities.join(' / ')}
          {product.defaultVariant?.diamondCarat ? ` • ${product.defaultVariant.diamondCarat} ct` : ''}
        </p>
      </div>
    </Link>
  );
}
