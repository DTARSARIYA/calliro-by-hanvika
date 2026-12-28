import type { ReactNode } from 'react';
import { ScrollReveal, type RevealVariant } from '@/components/ui/ScrollReveal';

interface RevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  variant?: RevealVariant;
}

/**
 * Backwards-compatible wrapper around the unified ScrollReveal engine.
 */
export function Reveal({
  children,
  className = '',
  delayMs = 0,
  variant = 'fade-up',
}: RevealProps) {
  return (
    <ScrollReveal variant={variant} delay={delayMs} className={className}>
      {children}
    </ScrollReveal>
  );
}
