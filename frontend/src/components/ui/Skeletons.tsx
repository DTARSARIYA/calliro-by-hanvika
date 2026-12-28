import { Skeleton } from '@/components/ui/Skeleton';

// Re-export modular storefront & route skeletons so existing imports keep working
export { Skeleton, SkeletonText, SkeletonButton, ContentCrossfade } from '@/components/ui/Skeleton';
export {
  ProductCardSkeleton,
  ProductGridSkeleton,
  AnnouncementBarSkeleton,
  HeaderSkeleton,
  HeroSlideshowSkeleton,
  TrustStripSkeleton,
  SignatureCollectionsSkeleton,
  DiamondShapesCarouselSkeleton,
  DiamondJewelleryScrollerSkeleton,
  CuratedLooksSkeleton,
  EditorialBannerSkeleton,
  FaqSkeleton,
  BlogStripSkeleton,
  HomeSkeleton,
} from '@/components/ui/skeletons/HomeSkeletons';
export {
  CatalogPageSkeleton,
  PdpSkeleton,
  PdpSkeleton as ProductDetailSkeleton,
  StyleGuideSkeleton,
  ArticleDetailSkeleton,
  CartSkeleton,
  CartDrawerItemsSkeleton,
  CheckoutSkeleton,
  AccountPageSkeleton,
  AccountPageSkeleton as AccountSkeleton,
  CmsPageSkeleton,
  AdminMediaGridSkeleton,
  AdminOrderDetailSkeleton,
  AdminEditorSkeleton,
} from '@/components/ui/skeletons/RouteSkeletons';

export function ImageSkeleton({ className = '' }: { className?: string }) {
  return <Skeleton rounded="sm" className={className} />;
}

export function CollectionSkeleton() {
  return (
    <div aria-hidden="true" className="mx-auto max-w-[680px]">
      <Skeleton rounded="md" className="aspect-[16/10] w-full" />
    </div>
  );
}

export function CategorySkeleton({ count = 4 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} rounded="md" className="aspect-[4/3] w-full" />
      ))}
    </div>
  );
}

export function AdminTableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="overflow-hidden rounded-sm border border-[var(--color-primary-subtle)] bg-[var(--color-secondary-soft)]"
    >
      <span className="sr-only">Loading table rows...</span>
      <div className="border-b border-[var(--color-primary-subtle)] bg-[var(--color-secondary)] px-4 py-3">
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="divide-y divide-[var(--color-primary-subtle)]">
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="grid gap-4 px-4 py-3.5"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((__, c) => (
              <Skeleton key={c} className="h-3.5 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-6">
      <span className="sr-only">Loading dashboard...</span>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="space-y-2.5 rounded-sm border border-[var(--color-primary-subtle)] bg-[var(--color-secondary-soft)] p-4"
          >
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-28" />
          </div>
        ))}
      </div>
      <AdminTableSkeleton rows={4} cols={4} />
    </div>
  );
}

export function FormLoadingState({ fields = 4 }: { fields?: number }) {
  return (
    <div role="status" aria-busy="true" className="space-y-4">
      <span className="sr-only">Loading form...</span>
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-1.5">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
    </div>
  );
}
