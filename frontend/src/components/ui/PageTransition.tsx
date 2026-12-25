import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Lightweight global page-enter transition keyed by React Router pathname.
 * Zero delay, zero blank flash, preserves browser back/forward history.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className="anim-page-enter min-h-screen">
      {children}
    </div>
  );
}
