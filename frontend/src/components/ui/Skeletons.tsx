export function ImageSkeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`anim-shimmer rounded-[2px] bg-[#F1ECE2] ${className}`}
    />
  );
}

export function ProductCardSkeleton({ variant = 'default' }: { variant?: 'default' | 'compact' }) {
  const isCompact = variant === 'compact';
  return (
    <div aria-hidden="true" className="flex flex-col">
      <div className={`anim-shimmer w-full rounded-[2px] bg-[#F7F5F2] ${isCompact ? 'aspect-square' : 'aspect-[4/5]'}`} />
      <div className={isCompact ? 'pt-2.5' : 'pt-3.5'}>
        <div className="anim-shimmer h-2.5 w-1/3 rounded-[2px] bg-[#F1ECE2]" />
        <div className="anim-shimmer mt-2 h-3.5 w-11/12 rounded-[2px] bg-[#F1ECE2]" />
        <div className="anim-shimmer mt-1.5 h-3.5 w-2/3 rounded-[2px] bg-[#F1ECE2]" />
        <div className="anim-shimmer mt-2.5 h-4 w-20 rounded-[2px] bg-[#F1ECE2]" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div aria-hidden="true" className="grid grid-cols-1 gap-10 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="anim-shimmer aspect-square w-full rounded-[2px] bg-[#F1ECE2]" />
        <div className="grid grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="anim-shimmer aspect-square rounded-[2px] bg-[#F1ECE2]" />
          ))}
        </div>
      </div>
      <div className="space-y-4 py-2">
        <div className="anim-shimmer h-9 w-3/4 rounded-[2px] bg-[#F1ECE2]" />
        <div className="anim-shimmer h-6 w-1/3 rounded-[2px] bg-[#F1ECE2]" />
        <div className="anim-shimmer h-20 w-full rounded-[2px] bg-[#F1ECE2]" />
        <div className="anim-shimmer h-11 w-full rounded-full bg-[#F1ECE2]" />
      </div>
    </div>
  );
}

export function CollectionSkeleton() {
  return (
    <div aria-hidden="true" className="mx-auto max-w-[680px]">
      <div className="anim-shimmer aspect-[16/10] w-full rounded-[14px] bg-[#F1ECE2]" />
    </div>
  );
}

export function CategorySkeleton({ count = 4 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="anim-shimmer aspect-[4/3] w-full rounded-[6px] bg-[#F1ECE2]" />
      ))}
    </div>
  );
}

export function AccountSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4">
      <div className="anim-shimmer h-8 w-48 rounded-[2px] bg-[#F1ECE2]" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="anim-shimmer h-28 w-full rounded-[2px] bg-[#F1ECE2]" />
        ))}
      </div>
    </div>
  );
}

export function AdminTableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-sm border border-hairline bg-surface">
      <div className="border-b border-hairline bg-ivory px-4 py-3">
        <div className="anim-shimmer h-4 w-40 rounded-[2px] bg-[#E8E2D6]" />
      </div>
      <div className="divide-y divide-hairline">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="grid gap-4 px-4 py-3.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: cols }).map((__, c) => (
              <div key={c} className="anim-shimmer h-3.5 w-full rounded-[2px] bg-[#F1ECE2]" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="anim-shimmer h-24 w-full rounded-sm bg-[#F1ECE2]" />
        ))}
      </div>
      <AdminTableSkeleton rows={4} cols={4} />
    </div>
  );
}

export function FormLoadingState({ fields = 4 }: { fields?: number }) {
  return (
    <div aria-hidden="true" className="space-y-4">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-1.5">
          <div className="anim-shimmer h-3 w-28 rounded-[2px] bg-[#F1ECE2]" />
          <div className="anim-shimmer h-10 w-full rounded-[2px] bg-[#F1ECE2]" />
        </div>
      ))}
    </div>
  );
}
