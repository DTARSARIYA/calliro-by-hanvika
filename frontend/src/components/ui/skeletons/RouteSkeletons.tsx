import { Skeleton, SkeletonButton, SkeletonText } from '@/components/ui/Skeleton';
import { BlogStripSkeleton, ProductGridSkeleton } from './HomeSkeletons';

export function CatalogPageSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div role="status" aria-busy="true" className="space-y-8">
      <span className="sr-only">Loading jewellery collection...</span>
      {/* Warm ivory collection banner */}
      <div className="grid grid-cols-1 items-center gap-6 overflow-hidden rounded-[6px] bg-[var(--color-secondary)] p-6 sm:p-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <Skeleton className="h-10 w-64 sm:h-12" />
          <SkeletonText lines={2} className="max-w-lg" />
          <div className="flex flex-wrap gap-6 pt-2">
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex items-center gap-2">
                <Skeleton rounded="full" className="h-5 w-5" />
                <Skeleton className="h-3 w-28" />
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-5">
          <Skeleton rounded="md" className="aspect-[16/10] w-full" />
        </div>
      </div>

      {/* Filter/sort toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[var(--color-primary-subtle)] py-3">
        <div className="flex gap-2">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} rounded="full" className="h-9 w-24" />
          ))}
        </div>
        <Skeleton rounded="full" className="h-9 w-40" />
      </div>

      <ProductGridSkeleton count={count} />

      {/* Pagination bar */}
      <div className="flex items-center justify-center gap-2 pt-2">
        {[1, 2, 3].map((n) => (
          <Skeleton key={n} rounded="full" className="h-9 w-9" />
        ))}
      </div>
    </div>
  );
}

export function PdpSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-14">
      <span className="sr-only">Loading product details...</span>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2">
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-28" />
      </div>

      {/* 2-Column Gallery (55%) + Buy Box (45%) */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="flex flex-col-reverse gap-3 sm:flex-row lg:col-span-7">
          <div className="flex gap-2.5 sm:w-20 sm:flex-col">
            {[1, 2, 3, 4].map((n) => (
              <Skeleton key={n} rounded="sm" className="aspect-square w-16 shrink-0 sm:w-full" />
            ))}
          </div>
          <Skeleton rounded="md" className="aspect-[4/5] w-full flex-1" />
        </div>

        <div className="space-y-5 lg:col-span-5">
          <Skeleton className="h-9 w-4/5" />
          <Skeleton className="h-3.5 w-2/3" />
          <Skeleton className="h-8 w-36" />

          {/* 6 metal swatches */}
          <div className="space-y-2 pt-1">
            <Skeleton className="h-3 w-28" />
            <div className="flex gap-2.5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <Skeleton key={n} rounded="full" className="h-8 w-8" />
              ))}
            </div>
          </div>

          {/* Size pills */}
          <div className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <Skeleton key={n} rounded="full" className="h-9 w-full" />
              ))}
            </div>
          </div>

          {/* Engraving box */}
          <Skeleton className="h-11 w-full" />

          {/* 2 primary pill CTAs */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SkeletonButton className="h-12 w-full" />
            <SkeletonButton className="h-12 w-full" />
          </div>

          {/* 4-icon trust strip */}
          <div className="grid grid-cols-2 gap-3 border-y border-[var(--color-primary-subtle)] py-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="flex items-center gap-2">
                <Skeleton rounded="full" className="h-4 w-4" />
                <Skeleton className="h-3 w-24" />
              </div>
            ))}
          </div>

          {/* Pincode bar */}
          <Skeleton className="h-11 w-full" />
        </div>
      </div>

      {/* Below-the-fold accordions */}
      <div className="divide-y divide-[var(--color-primary-subtle)] border-y border-[var(--color-primary-subtle)]">
        {[1, 2, 3].map((n) => (
          <div key={n} className="flex items-center justify-between py-5">
            <Skeleton className="h-4 w-48" />
            <Skeleton rounded="full" className="h-4 w-4" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function StyleGuideSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-10">
      <span className="sr-only">Loading style guide...</span>
      <div className="flex flex-col items-center gap-3 text-center">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-10 w-72" />
        <SkeletonText lines={2} className="max-w-lg" />
      </div>
      <BlogStripSkeleton count={6} />
    </div>
  );
}

export function ArticleDetailSkeleton() {
  return (
    <div role="status" aria-busy="true" className="mx-auto max-w-3xl space-y-6 py-8">
      <span className="sr-only">Loading article...</span>
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-10 w-11/12" />
      <Skeleton className="h-4 w-44" />
      <Skeleton rounded="md" className="aspect-[16/9] w-full" />
      <SkeletonText lines={4} />
      <SkeletonText lines={3} />
    </div>
  );
}

export function CartDrawerItemsSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div role="status" aria-busy="true" className="space-y-4">
      <span className="sr-only">Loading shopping bag...</span>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-3 border-b border-[var(--color-primary-subtle)] pb-4">
          <Skeleton className="h-20 w-20 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-4 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CartSkeleton() {
  return (
    <div role="status" aria-busy="true" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <span className="sr-only">Loading cart...</span>
      <div className="space-y-4 lg:col-span-8">
        <CartDrawerItemsSkeleton rows={3} />
      </div>
      <div className="space-y-4 rounded-sm border border-[var(--color-primary-subtle)] bg-[var(--color-secondary-soft)] p-6 lg:col-span-4">
        <Skeleton className="h-6 w-36" />
        <SkeletonText lines={3} />
        <SkeletonButton className="h-11 w-full" />
      </div>
    </div>
  );
}

export function CheckoutSkeleton() {
  return (
    <div role="status" aria-busy="true" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <span className="sr-only">Loading checkout...</span>
      <div className="space-y-5 lg:col-span-7">
        {[1, 2, 3].map((n) => (
          <div key={n} className="space-y-3 rounded-sm border border-[var(--color-primary-subtle)] p-6">
            <Skeleton className="h-6 w-48" />
            <SkeletonText lines={2} />
          </div>
        ))}
      </div>
      <div className="space-y-4 rounded-sm border border-[var(--color-primary-subtle)] bg-[var(--color-secondary-soft)] p-6 lg:col-span-5">
        <Skeleton className="h-6 w-40" />
        <CartDrawerItemsSkeleton rows={2} />
        <SkeletonButton className="h-12 w-full" />
      </div>
    </div>
  );
}

export function AccountPageSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div role="status" aria-busy="true" className="space-y-5">
      <span className="sr-only">Loading account...</span>
      <Skeleton className="h-8 w-52" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="space-y-3 rounded-sm border border-[var(--color-primary-subtle)] bg-[var(--color-secondary-soft)] p-5">
            <Skeleton className="h-5 w-36" />
            <SkeletonText lines={2} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CmsPageSkeleton() {
  return (
    <div role="status" aria-busy="true" className="mx-auto max-w-3xl space-y-6 py-8">
      <span className="sr-only">Loading page...</span>
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-4 w-56" />
      <Skeleton rounded="md" className="aspect-[16/9] w-full" />
      <SkeletonText lines={4} />
      <SkeletonText lines={3} />
    </div>
  );
}

export function AdminMediaGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div role="status" aria-busy="true" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      <span className="sr-only">Loading media files...</span>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} rounded="sm" className="aspect-square w-full" />
      ))}
    </div>
  );
}

export function AdminOrderDetailSkeleton() {
  return (
    <div role="status" aria-busy="true" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <span className="sr-only">Loading order details...</span>
      <div className="space-y-4 lg:col-span-8">
        <div className="rounded-sm border border-[var(--color-primary-subtle)] bg-[var(--color-secondary-soft)] p-5">
          <Skeleton className="mb-4 h-5 w-44" />
          <CartDrawerItemsSkeleton rows={2} />
        </div>
        <div className="rounded-sm border border-[var(--color-primary-subtle)] bg-[var(--color-secondary-soft)] p-5">
          <Skeleton className="mb-3 h-5 w-36" />
          <SkeletonText lines={3} />
        </div>
      </div>
      <div className="space-y-4 lg:col-span-4">
        <div className="rounded-sm border border-[var(--color-primary-subtle)] bg-[var(--color-secondary-soft)] p-5">
          <Skeleton className="mb-3 h-5 w-32" />
          <SkeletonText lines={4} />
        </div>
      </div>
    </div>
  );
}

export function AdminEditorSkeleton() {
  return (
    <div role="status" aria-busy="true" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <span className="sr-only">Loading editor...</span>
      <div className="space-y-4 lg:col-span-8">
        <div className="space-y-3 rounded-sm border border-[var(--color-primary-subtle)] bg-[var(--color-secondary-soft)] p-5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
      <div className="space-y-4 lg:col-span-4">
        <div className="space-y-3 rounded-sm border border-[var(--color-primary-subtle)] bg-[var(--color-secondary-soft)] p-5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    </div>
  );
}
