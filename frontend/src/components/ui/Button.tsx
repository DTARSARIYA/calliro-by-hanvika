import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'outline';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const variantStyles: Record<Variant, string> = {
  primary: 'bg-heritage text-ivory hover:bg-ink border border-heritage',
  secondary: 'bg-champagne text-surface hover:bg-champagne-dark border border-champagne',
  outline: 'bg-transparent text-ink hover:bg-heritage hover:text-ivory hover:border-heritage border border-ink/70',
};

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-none px-6 py-3 text-[11px] font-medium uppercase tracking-[0.18em] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${variantStyles[variant]} ${className}`}
      {...props}
    />
  );
}
