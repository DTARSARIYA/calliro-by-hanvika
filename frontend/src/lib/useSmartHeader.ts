import { useEffect, useRef, useState } from 'react';

interface UseSmartHeaderOptions {
  /** Keep header visible whenever menus, drawers, modals, or search focus are active. */
  locked?: boolean;
  /** Always show header when scrollY is at or below this offset (px). */
  topThreshold?: number;
  /** Begin allowing hide after scrolling past this offset (px). */
  hideThreshold?: number;
  /** Minimum downward delta (px) before hiding. */
  downDelta?: number;
  /** Minimum upward delta (px) before showing immediately. */
  upDelta?: number;
}

/**
 * Tracks window scroll direction using rAF-throttled passive scroll events.
 * Returns `isHidden`: true when scrolling down past `hideThreshold`, false
 * immediately on slight scroll up or near the top of the page.
 */
export function useSmartHeader({
  locked = false,
  topThreshold = 80,
  hideThreshold = 120,
  downDelta = 6,
  upDelta = 4,
}: UseSmartHeaderOptions = {}) {
  const [isHidden, setIsHidden] = useState(false);
  const lastYRef = useRef(0);
  const tickingRef = useRef(false);

  useEffect(() => {
    if (locked) {
      setIsHidden(false);
    }
  }, [locked]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const getScrollY = () =>
      window.scrollY ||
      document.documentElement.scrollTop ||
      document.body.scrollTop ||
      0;

    lastYRef.current = Math.max(0, getScrollY());

    const update = () => {
      tickingRef.current = false;
      const currentY = Math.max(0, getScrollY());
      const lastY = lastYRef.current;
      const delta = currentY - lastY;

      if (locked || currentY <= topThreshold) {
        setIsHidden(false);
        lastYRef.current = currentY;
        return;
      }

      if (delta >= downDelta && currentY > hideThreshold) {
        setIsHidden(true);
        lastYRef.current = currentY;
      } else if (delta <= -upDelta) {
        setIsHidden(false);
        lastYRef.current = currentY;
      }
    };

    const onScroll = () => {
      if (!tickingRef.current) {
        tickingRef.current = true;
        window.requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, [locked, topThreshold, hideThreshold, downDelta, upDelta]);

  return { isHidden };
}
