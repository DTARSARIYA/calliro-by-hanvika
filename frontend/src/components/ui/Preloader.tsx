import { useEffect } from 'react';

/**
 * Coordinates the smooth dismissal of the inline `#calliro-boot-loader` from index.html.
 * Clears immediately once React mounts and fonts settle (with a short safety cap).
 * Never blocks or re-appears during SPA client-side route navigation.
 */
export function Preloader() {
  useEffect(() => {
    let cancelled = false;
    let removeTimer: number | undefined;
    let capTimer: number | undefined;

    const dismiss = () => {
      if (cancelled) return;
      const win = window as Window & { __calliroBootTimer?: number };
      if (win.__calliroBootTimer) {
        window.clearTimeout(win.__calliroBootTimer);
        win.__calliroBootTimer = undefined;
      }
      const el = document.getElementById('calliro-boot-loader');
      if (!el || el.classList.contains('is-fading')) return;
      el.classList.add('is-fading');
      removeTimer = window.setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 360);
    };

    const fontsReady =
      typeof document !== 'undefined' && document.fonts?.ready
        ? document.fonts.ready.catch(() => undefined)
        : Promise.resolve();

    Promise.race([fontsReady, new Promise((r) => window.setTimeout(r, 450))]).then(() => {
      window.requestAnimationFrame(dismiss);
    });

    // Hard fail-safe cap in case fonts promise never resolves
    capTimer = window.setTimeout(dismiss, 1800);

    return () => {
      cancelled = true;
      if (removeTimer) window.clearTimeout(removeTimer);
      if (capTimer) window.clearTimeout(capTimer);
    };
  }, []);

  return null;
}
