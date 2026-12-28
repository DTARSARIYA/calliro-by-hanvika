import {
  Children,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';

/** Global Quiet Luxury motion tokens — tweak timing & easing here */
export const MOTION_TOKENS = {
  ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
  sectionDurationMs: 750,
  cardDurationMs: 580,
  imageDurationMs: 950,
  staggerMs: 75,
  maxDelayMs: 450,
} as const;

export type RevealVariant =
  | 'fade-up'
  | 'fade-in'
  | 'image-unveil'
  | 'scale-soft'
  | 'line-draw';

export interface ScrollRevealProps {
  children: ReactNode;
  variant?: RevealVariant;
  delay?: number;
  durationMs?: number;
  className?: string;
}

function shouldReduceMotion(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  if (document.documentElement.dataset.animations === 'off') return true;
  return false;
}

/**
 * Unified zero-bloat IntersectionObserver scroll reveal.
 * - Triggers once as elements enter viewport (`once: true`).
 * - Adaptive threshold (`0.05` on tall/mobile sections) so nothing stays stuck hidden.
 * - Releases CSS `transform` once settled so sticky/fixed children are never trapped.
 */
export function ScrollReveal({
  children,
  variant = 'fade-up',
  delay = 0,
  durationMs,
  className = '',
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [settled, setSettled] = useState(false);

  const effectiveDuration =
    durationMs ??
    (variant === 'image-unveil' ? MOTION_TOKENS.imageDurationMs : MOTION_TOKENS.sectionDurationMs);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (shouldReduceMotion()) {
      setVisible(true);
      setSettled(true);
      return;
    }

    // If element is already above or inside the viewport on mount, reveal cleanly
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      setVisible(true);
      return;
    }

    const isTallOrMobile = rect.height > 420 || window.innerWidth < 640;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      {
        threshold: isTallOrMobile ? 0.05 : 0.12,
        rootMargin: isTallOrMobile ? '0px 0px -20px 0px' : '0px 0px -50px 0px',
      }
    );

    observer.observe(el);

    // Safety check for instant scroll-to-bottom or hash navigation
    const onScrollSafety = () => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight + 60) {
        setVisible(true);
        observer.disconnect();
      }
    };
    window.addEventListener('scroll', onScrollSafety, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScrollSafety);
    };
  }, []);

  useEffect(() => {
    if (!visible || settled) return;
    const timer = window.setTimeout(() => setSettled(true), effectiveDuration + delay + 80);
    return () => window.clearTimeout(timer);
  }, [visible, settled, effectiveDuration, delay]);

  const hiddenStyle: CSSProperties = (() => {
    if (variant === 'fade-in') return { opacity: 0 };
    if (variant === 'scale-soft') return { opacity: 0, transform: 'scale(0.97)' };
    if (variant === 'image-unveil')
      return { opacity: 0, transform: 'scale(1.045)', clipPath: 'inset(4% 0 0 0)' };
    if (variant === 'line-draw')
      return { opacity: 0, transform: 'scaleX(0)', transformOrigin: 'left center' };
    return { opacity: 0, transform: 'translate3d(0, 22px, 0)' };
  })();

  const visibleStyle: CSSProperties = settled
    ? { opacity: 1 } // Release transform & clip-path once done so sticky/fixed children stay free
    : {
        opacity: 1,
        transform: variant === 'line-draw' ? 'scaleX(1)' : variant === 'scale-soft' ? 'scale(1)' : 'translate3d(0, 0, 0)',
        clipPath: variant === 'image-unveil' ? 'inset(0 0 0 0)' : undefined,
        transformOrigin: variant === 'line-draw' ? 'left center' : undefined,
        transition: `opacity ${effectiveDuration}ms ${MOTION_TOKENS.ease} ${delay}ms, transform ${effectiveDuration}ms ${MOTION_TOKENS.ease} ${delay}ms, clip-path ${effectiveDuration}ms ${MOTION_TOKENS.ease} ${delay}ms`,
      };

  return (
    <div
      ref={ref}
      style={visible ? visibleStyle : hiddenStyle}
      className={className}
    >
      {children}
    </div>
  );
}

/**
 * Staggers direct children cleanly with capped delay so long grids never stall.
 */
export function StaggerGroup({
  children,
  staggerMs = MOTION_TOKENS.staggerMs,
  maxDelayMs = MOTION_TOKENS.maxDelayMs,
  variant = 'fade-up',
  className = '',
}: {
  children: ReactNode;
  staggerMs?: number;
  maxDelayMs?: number;
  variant?: RevealVariant;
  className?: string;
}) {
  return (
    <div className={className}>
      {Children.map(children, (child, idx) => {
        if (!isValidElement(child)) return child;
        const delay = Math.min(idx * staggerMs, maxDelayMs);
        return (
          <ScrollReveal key={(child as ReactElement).key ?? idx} variant={variant} delay={delay}>
            {child}
          </ScrollReveal>
        );
      })}
    </div>
  );
}

/**
 * Delicate 2px top scroll-progress hairline for storefront editorial pages.
 */
export function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (shouldReduceMotion()) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 right-0 top-0 z-[60] h-[2px] bg-transparent"
    >
      <div
        style={{
          transform: `scaleX(${progress})`,
          transformOrigin: 'left center',
        }}
        className="h-full w-full bg-[#003049]"
      />
    </div>
  );
}
