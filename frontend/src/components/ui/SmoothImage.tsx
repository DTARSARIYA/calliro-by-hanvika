import { useState, type ImgHTMLAttributes } from 'react';
import { Gem } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/api';

interface SmoothImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  wrapperClassName?: string;
  priority?: boolean;
}

/**
 * Reusable image loader with reserved dimensions, warm shimmer placeholder,
 * smooth fade-in on load, and graceful fallback on error.
 */
export function SmoothImage({
  src,
  alt = '',
  className = '',
  wrapperClassName = '',
  priority = false,
  ...props
}: SmoothImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveMediaUrl(src);

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`flex h-full w-full items-center justify-center bg-[#FFFFFF] text-stone/40 ${wrapperClassName}`}
      >
        <Gem className="h-8 w-8 stroke-[1]" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className={`relative h-full w-full overflow-hidden ${wrapperClassName}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="anim-shimmer absolute inset-0 h-full w-full bg-[#FFFFFF]"
        />
      )}
      <img
        src={resolvedSrc}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`${className} transition-opacity duration-500 ease-out ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
        {...props}
      />
    </div>
  );
}
