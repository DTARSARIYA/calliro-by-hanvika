import { Skeleton, SkeletonButton, SkeletonText } from '@/components/ui/Skeleton';

export function ProductCardSkeleton({ variant = 'default' }: { variant?: 'default' | 'compact' }) {
  const isCompact = variant === 'compact';
  return (
    <div
      aria-hidden="true"
      style={{
        borderColor: 'color-mix(in srgb, var(--color-primary) 10%, transparent)',
        boxShadow: '0 6px 20px color-mix(in srgb, var(--color-primary) 6%, transparent)',
      }}
      className={`flex h-full flex-col rounded-[18px] border bg-white ${
        isCompact ? 'p-2' : 'p-2.5 sm:p-3'
      }`}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[14px] bg-[var(--skeleton-surface)]">
        <Skeleton rounded="none" className="h-full w-full" />
        <Skeleton
          rounded="full"
          className="absolute right-2.5 top-2.5 h-8 w-8 md:h-9 md:w-9"
        />
      </div>
      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3">
        <Skeleton className="h-3.5 w-11/12" />
        {!isCompact && <Skeleton className="mt-1.5 h-3.5 w-2/3" />}
        <Skeleton className="mt-1.5 h-2.5 w-1/3" />
        <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
          <Skeleton className="h-4 w-20" />
          {!isCompact && <Skeleton rounded="md" className="h-9 w-9 rounded-[11px] md:h-10 md:w-10" />}
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({
  count = 4,
  columns = 'default',
}: {
  count?: number;
  columns?: 'default' | 'three' | 'two';
}) {
  const colsClass =
    columns === 'two'
      ? 'grid-cols-2'
      : columns === 'three'
        ? 'grid-cols-2 md:grid-cols-3'
        : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4';
  return (
    <div
      role="status"
      aria-busy="true"
      className={`grid gap-x-4 gap-y-8 lg:gap-x-6 ${colsClass}`}
    >
      <span className="sr-only">Loading products...</span>
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function AnnouncementBarSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-9 w-full items-center justify-center bg-[var(--color-primary)] px-4"
    >
      <div className="h-2.5 w-52 rounded-full bg-[var(--color-secondary)]/25" />
    </div>
  );
}

export function HeaderSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-[68px] w-full items-center justify-between border-b border-[var(--color-primary-subtle)] bg-[var(--color-secondary)] px-4 sm:px-6 lg:px-10"
    >
      <Skeleton className="h-6 w-32" />
      <div className="hidden items-center gap-6 lg:flex">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <Skeleton key={n} className="h-3 w-16" />
        ))}
      </div>
      <div className="flex items-center gap-3">
        <Skeleton rounded="full" className="h-8 w-8" />
        <Skeleton rounded="full" className="h-8 w-8" />
        <Skeleton rounded="full" className="h-8 w-8" />
      </div>
    </div>
  );
}

export function HeroSlideshowSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="relative h-[72vh] min-h-[480px] max-h-[760px] w-full overflow-hidden bg-[var(--skeleton-surface)]"
    >
      <span className="sr-only">Loading hero showcase...</span>
      <Skeleton rounded="none" className="h-full w-full" />
      <div className="absolute inset-0 flex items-center">
        <div className="mx-auto w-full max-w-[1440px] px-6 sm:px-10 lg:px-14">
          <div className="max-w-lg space-y-4">
            <Skeleton className="h-3 w-36" />
            <Skeleton className="h-10 w-11/12 sm:h-12" />
            <Skeleton className="h-10 w-3/4 sm:h-12" />
            <SkeletonText lines={2} className="max-w-md pt-1" />
            <div className="flex flex-wrap gap-3 pt-2">
              <SkeletonButton className="h-11 w-48" />
              <SkeletonButton className="h-11 w-36" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TrustStripSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="border-y border-[var(--color-primary-subtle)] bg-[var(--color-secondary)] py-7"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-6 px-6 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="flex items-center justify-center gap-3">
            <Skeleton rounded="full" className="h-6 w-6 shrink-0" />
            <Skeleton className="h-3.5 w-32 sm:w-36" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SignatureCollectionsSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="grid min-h-[620px] grid-cols-1 overflow-x-clip bg-[var(--color-secondary)] lg:grid-cols-2"
    >
      <span className="sr-only">Loading signature collections...</span>
      {/* Left 50%: Heading + 5 accordion rows (1 expanded) */}
      <div className="flex flex-col justify-center px-8 py-14 md:px-14 lg:px-20 lg:py-20">
        <Skeleton className="mb-8 h-9 w-64 sm:h-10" />
        <div className="divide-y divide-[var(--color-primary-subtle)] border-y border-[var(--color-primary-subtle)]">
          <div className="py-5">
            <div className="flex items-center gap-3">
              <Skeleton className="h-3 w-3" />
              <Skeleton className="h-5 w-40" />
            </div>
            <SkeletonText lines={2} className="mt-3 max-w-md pl-6" />
            <Skeleton className="ml-6 mt-3 h-3 w-24" />
          </div>
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="flex items-center gap-3 py-5">
              <Skeleton className="h-3 w-3" />
              <Skeleton className="h-5 w-36" />
            </div>
          ))}
        </div>
      </div>

      {/* Right 50%: Tall spotlight showcase with inner frame */}
      <div className="relative min-h-[420px] bg-[var(--skeleton-surface)] lg:min-h-[620px]">
        <Skeleton rounded="none" className="h-full w-full" />
        <div className="absolute inset-0 flex items-center justify-center p-10">
          <Skeleton rounded="sm" className="aspect-[4/5] w-full max-w-[300px] opacity-80" />
        </div>
      </div>
    </div>
  );
}

export function DiamondShapesCarouselSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="overflow-x-clip bg-[var(--color-secondary)] py-14 sm:py-16"
    >
      <span className="sr-only">Loading diamond shapes...</span>
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 md:px-10">
        <div className="mb-9 flex flex-col items-center gap-2.5 sm:mb-11">
          <Skeleton className="h-9 w-72" />
          <Skeleton className="h-3.5 w-80 max-w-full" />
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-2 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-4">
          <Skeleton rounded="full" className="mb-7 hidden h-11 w-11 md:block" />
          <div className="grid grid-cols-3 gap-3 md:grid-cols-4 md:gap-4 lg:grid-cols-5 lg:gap-5 xl:grid-cols-6 xl:gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className={`flex flex-col items-center gap-3 ${
                  i >= 5 ? 'hidden xl:flex' : i >= 4 ? 'hidden lg:flex' : i >= 3 ? 'hidden md:flex' : 'flex'
                }`}
              >
                <Skeleton rounded="sm" className="aspect-square w-full" />
                <Skeleton className="h-2.5 w-16" />
              </div>
            ))}
          </div>
          <Skeleton rounded="full" className="mb-7 hidden h-11 w-11 md:block" />
        </div>

        <div className="mt-8 flex items-center justify-center gap-2">
          <Skeleton rounded="full" className="h-2 w-7" />
          <Skeleton rounded="full" className="h-2 w-2" />
          <Skeleton rounded="full" className="h-2 w-2" />
        </div>
      </div>
    </div>
  );
}

export function DiamondJewelleryScrollerSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="overflow-x-clip bg-[var(--color-secondary-soft)] py-14 sm:py-16"
    >
      <span className="sr-only">Loading diamond jewellery...</span>
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-2">
            <Skeleton className="h-9 w-60" />
            <Skeleton className="h-3.5 w-72 max-w-full" />
          </div>
          <div className="flex flex-wrap gap-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <Skeleton key={n} rounded="full" className="h-7 w-20" />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {[1, 2, 3, 4].map((n) => (
            <ProductCardSkeleton key={n} />
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center gap-6">
          <Skeleton rounded="full" className="h-[2px] w-full max-w-xs" />
          <SkeletonButton className="h-11 w-52" />
        </div>
      </div>
    </div>
  );
}

export function CuratedLooksSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="overflow-x-clip bg-[var(--color-secondary)] py-16 sm:py-20"
    >
      <span className="sr-only">Loading curated looks...</span>
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="mb-10 flex flex-col items-center gap-2.5">
          <Skeleton className="h-9 w-80 max-w-full" />
          <Skeleton className="h-3.5 w-64 max-w-full" />
        </div>

        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_minmax(320px,420px)_1fr]">
          {/* Left 2 mini-cards */}
          <div className="hidden flex-col gap-10 lg:flex">
            {[1, 2].map((n) => (
              <div key={n} className="flex items-center gap-3 rounded-lg bg-[var(--skeleton-surface)] p-3">
                <Skeleton className="h-16 w-16 shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>

          {/* Center portrait */}
          <Skeleton rounded="md" className="mx-auto aspect-[4/5] w-full max-w-[420px]" />

          {/* Right 2 mini-cards */}
          <div className="hidden flex-col gap-10 lg:flex">
            {[1, 2].map((n) => (
              <div key={n} className="flex items-center gap-3 rounded-lg bg-[var(--skeleton-surface)] p-3">
                <Skeleton className="h-16 w-16 shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mobile mini-card strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 lg:hidden">
          {[1, 2].map((n) => (
            <div key={n} className="flex items-center gap-2.5 rounded-lg bg-[var(--skeleton-surface)] p-2.5">
              <Skeleton className="h-12 w-12 shrink-0" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-2.5 w-3/4" />
                <Skeleton className="h-2.5 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function EditorialBannerSkeleton() {
  return (
    <div aria-hidden="true" className="bg-[var(--color-secondary-soft)] py-14">
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-8 px-6 lg:grid-cols-2">
        <Skeleton rounded="md" className="aspect-[16/10] w-full" />
        <div className="space-y-4">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-9 w-4/5" />
          <SkeletonText lines={3} />
          <SkeletonButton className="h-11 w-44" />
        </div>
      </div>
    </div>
  );
}

export function FaqSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="bg-white py-16">
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-10 px-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          <Skeleton className="h-9 w-64" />
          <SkeletonText lines={2} className="max-w-sm" />
        </div>
        <div className="divide-y divide-[var(--color-primary-subtle)] border-y border-[var(--color-primary-subtle)] lg:col-span-7">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="flex items-center justify-between py-5">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton rounded="full" className="h-4 w-4" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BlogStripSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton rounded="md" className="aspect-[16/10] w-full" />
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-5 w-11/12" />
          <SkeletonText lines={2} />
        </div>
      ))}
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-0">
      <span className="sr-only">Loading homepage...</span>
      <HeroSlideshowSkeleton />
      <TrustStripSkeleton />
      <SignatureCollectionsSkeleton />
      <DiamondShapesCarouselSkeleton />
      <DiamondJewelleryScrollerSkeleton />
      <CuratedLooksSkeleton />
    </div>
  );
}
