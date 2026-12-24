import Link from '@/compat/link';
import { Badge } from '@/components/ui/Badge';
import { getCategoryImage } from '@/lib/assets';
import { formatInrFromPaise } from '@/lib/format';
import type { ProductListItem } from '@/types';

export function ProductCard({ product }: { product: ProductListItem }) {
  const isCalculated = product.priceBreakup?.status === 'calculated';
  const imageSrc = product.primaryImage?.url || getCategoryImage(product.category.slug);
  const imageAlt = product.primaryImage?.altText || `${product.name} — illustrative preview`;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col bg-surface transition-all duration-300"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden border border-hairline bg-ivory">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt={imageAlt}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink/25 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.isDemo && <Badge tone="amber">DEMO DATA</Badge>}
          {product.isReadyToShip && <Badge tone="sage">Ready to Ship</Badge>}
        </div>

        <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap bg-surface/95 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink opacity-0 shadow-sm transition-all duration-300 group-hover:opacity-100">
          View Details
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between pt-4 pb-2">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-stone">
            {product.category.name}
            {product.occasion ? ` • ${product.occasion}` : ''}
          </p>
          <h3 className="mt-1 font-display text-[22px] font-medium leading-snug text-ink transition-colors group-hover:text-champagne-dark">
            {product.name}
          </h3>
          <p className="mt-1 text-xs text-stone">
            {product.availablePurities.join(' / ')}
            {product.defaultVariant?.diamondShape ? ` • ${product.defaultVariant.diamondShape}` : ''}
            {product.defaultVariant?.diamondCarat ? ` • ${product.defaultVariant.diamondCarat} ct` : ''}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-hairline pt-2.5">
          <span
            className={`tabular-nums text-xs font-semibold ${
              isCalculated ? 'text-ink' : 'text-champagne-dark'
            }`}
          >
            {isCalculated
              ? formatInrFromPaise(product.displayPricePaise)
              : product.isDemo
              ? 'Demo • Not for sale'
              : 'Price on confirmation'}
          </span>
          <span className="text-[10px] uppercase tracking-[0.14em] text-stone group-hover:text-ink">
            Explore →
          </span>
        </div>
      </div>
    </Link>
  );
}
