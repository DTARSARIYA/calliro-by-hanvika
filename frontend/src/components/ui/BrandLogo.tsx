import Link from '@/compat/link';

interface BrandLogoProps {
  href?: string;
  tone?: 'heritage' | 'ivory';
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Single source of truth for the Calliro by Hanvika brand wordmark.
 * Always displays BOTH "Calliro" and "by Hanvika" across desktop, tablet, and mobile.
 */
export function BrandLogo({
  href = '/',
  tone = 'heritage',
  size = 'md',
  className = '',
}: BrandLogoProps) {
  const mainColor = tone === 'ivory' ? 'text-white' : 'text-heritage';
  const subColor = tone === 'ivory' ? 'text-white/80' : 'text-stone';
  const mainSize =
    size === 'sm'
      ? 'text-[19px] sm:text-[22px]'
      : 'text-[20px] sm:text-[26px]';
  const subSize =
    size === 'sm'
      ? 'text-[8.5px] sm:text-[9.5px]'
      : 'text-[9px] sm:text-[10px]';

  const content = (
    <span className={`inline-flex shrink-0 flex-col leading-none whitespace-nowrap ${className}`}>
      <span className={`font-display font-normal tracking-[0.08em] ${mainSize} ${mainColor}`}>
        Calliro
      </span>
      <span className={`mt-0.5 font-sans font-normal tracking-[0.14em] ${subSize} ${subColor}`}>
        by Hanvika
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex shrink-0 items-center focus-visible:outline-none">
      {content}
    </Link>
  );
}
