import { useEffect, useState, type ReactNode } from 'react';

export type SkeletonRadius = 'none' | 'sm' | 'md' | 'full';

const RADIUS_CLASS: Record<SkeletonRadius, string> = {
  none: 'rounded-none',
  sm: 'rounded-[3px]',
  md: 'rounded-[8px]',
  full: 'rounded-full',
};

export function Skeleton({
  className = '',
  rounded = 'sm',
}: {
  className?: string;
  rounded?: SkeletonRadius;
}) {
  return (
    <div
      aria-hidden="true"
      className={`anim-shimmer ${RADIUS_CLASS[rounded]} ${className}`}
    />
  );
}

export function SkeletonText({
  lines = 3,
  className = '',
  lineClassName = 'h-3.5',
}: {
  lines?: number;
  className?: string;
  lineClassName?: string;
}) {
  const widths = ['w-full', 'w-11/12', 'w-3/4', 'w-5/6', 'w-2/3'];
  return (
    <div aria-hidden="true" className={`space-y-2.5 ${className}`}>
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton
          key={idx}
          className={`${lineClassName} ${idx === lines - 1 && lines > 1 ? 'w-2/3' : widths[idx % widths.length]}`}
        />
      ))}
    </div>
  );
}

export function SkeletonButton({
  pill = true,
  className = 'h-11 w-40',
}: {
  pill?: boolean;
  className?: string;
}) {
  return <Skeleton rounded={pill ? 'full' : 'sm'} className={className} />;
}

/**
 * Smooth 440ms opacity cross-fade with anti-flicker minimum dwell (~280ms)
 * when switching from skeleton to real content.
 * IMPORTANT: When settled, children render without any persistent transform,
 * filter, or overflow:hidden wrapper so `position: sticky` and `position: fixed`
 * descendants continue working seamlessly.
 */
export function ContentCrossfade({
  loading,
  skeleton,
  children,
  className = '',
  label = 'Loading content...',
}: {
  loading: boolean;
  skeleton: ReactNode;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  const [showSkeleton, setShowSkeleton] = useState(loading);
  const [shownAt, setShownAt] = useState<number | null>(loading ? Date.now() : null);

  useEffect(() => {
    if (loading) {
      setShowSkeleton(true);
      setShownAt((prev) => prev ?? Date.now());
      return;
    }
    if (!showSkeleton) return;
    const elapsed = shownAt ? Date.now() - shownAt : 300;
    const remaining = Math.max(0, 280 - elapsed);
    const t = window.setTimeout(() => {
      setShowSkeleton(false);
      setShownAt(null);
    }, remaining);
    return () => window.clearTimeout(t);
  }, [loading, showSkeleton, shownAt]);

  if (showSkeleton) {
    return (
      <div
        role="status"
        aria-busy="true"
        className={`anim-fade-in ${className}`}
      >
        <span className="sr-only">{label}</span>
        {skeleton}
      </div>
    );
  }

  return (
    <div
      className={`anim-fade-in ${className}`}
      style={{ animationDuration: '440ms', animationTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
    >
      {children}
    </div>
  );
}
