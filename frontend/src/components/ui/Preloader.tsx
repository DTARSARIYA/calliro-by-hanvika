import { useEffect, useState } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';

/**
 * Minimal luxury initial page loader using the official BrandLogo (Calliro by Harvika).
 * Hides immediately when the document & fonts are ready (with a short safety cap).
 */
export function Preloader() {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'done'>('visible');

  useEffect(() => {
    let cancelled = false;
    let fadeTimer: number | undefined;
    let doneTimer: number | undefined;

    const dismiss = () => {
      if (cancelled) return;
      setPhase('fading');
      doneTimer = window.setTimeout(() => {
        if (!cancelled) setPhase('done');
      }, 360);
    };

    const waitReady = () => {
      const fontsReady =
        typeof document !== 'undefined' && document.fonts?.ready
          ? document.fonts.ready.catch(() => undefined)
          : Promise.resolve();

      Promise.race([fontsReady, new Promise((r) => setTimeout(r, 650))]).then(() => {
        fadeTimer = window.setTimeout(dismiss, 140);
      });
    };

    if (document.readyState === 'complete') {
      waitReady();
    } else {
      window.addEventListener('load', waitReady, { once: true });
      fadeTimer = window.setTimeout(dismiss, 950);
    }

    return () => {
      cancelled = true;
      window.removeEventListener('load', waitReady);
      if (fadeTimer) window.clearTimeout(fadeTimer);
      if (doneTimer) window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === 'done') return null;

  return (
    <div
      role="status"
      aria-label="Loading Calliro by Harvika"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#F6F1E5] transition-opacity duration-350 ease-out ${
        phase === 'fading' ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="anim-fade-up flex flex-col items-center">
        <BrandLogo href="" tone="heritage" size="md" />
        <div className="mt-6 h-[1.5px] w-36 overflow-hidden bg-heritage/15">
          <div className="calliro-preloader-bar h-full w-full bg-heritage" />
        </div>
      </div>
    </div>
  );
}
