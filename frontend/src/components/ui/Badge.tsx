import type { ReactNode } from 'react';

type Tone = 'neutral' | 'gold' | 'sage' | 'amber' | 'crimson' | 'rose';

const toneStyles: Record<Tone, string> = {
  neutral: 'bg-surface text-stone border-hairline',
  gold: 'bg-[#F5EFE6] text-champagne-dark border-[#DFD1B8]',
  rose: 'bg-[#F7F0F0] text-[#7D5153] border-[#E4D1D2]',
  sage: 'bg-[#EEF4F1] text-sage border-[#C9DBD1]',
  amber: 'bg-[#F9F2E6] text-amber border-[#E6D1AC]',
  crimson: 'bg-[#F9EEEE] text-crimson border-[#E3C6C9]',
};

export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-sm border px-2 py-0.5 text-[10px] font-medium tracking-[0.05em] ${toneStyles[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
