/**
 * Lenis smooth scroll, driven by the shared ticker and synced to ScrollTrigger.
 *
 *  - Starts after first paint (and after `load`), never during the hero boot.
 *  - Off on touch devices (native scroll) and at motion level `reduced`.
 *  - Lenis and ScrollTrigger load as their own chunks, so they stay out of the critical bundle.
 */
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type Lenis from 'lenis';
import { useMotionLevel } from './motion-context';
import { LenisCtx, easeOutExpo, getLenis, setLenisInstance, shouldUseLenis } from './scroll';
import { ticker } from './fx/ticker';

const TOUCH_QUERY = '(hover: none), (pointer: coarse)';

const afterFirstPaint = (fn: () => void): (() => void) => {
  let cancelled = false;
  const run = () => !cancelled && fn();
  const schedule = () => {
    // Two frames: the first paint has happened, then yield to idle so LCP work is done.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 1500 });
        else setTimeout(run, 0);
      }),
    );
  };
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener('load', schedule);
  };
};

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const { level } = useMotionLevel();
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    const touch = window.matchMedia(TOUCH_QUERY).matches;
    if (!shouldUseLenis(level, touch)) return;

    let disposed = false;
    let teardown: (() => void) | null = null;

    const cancelStart = afterFirstPaint(() => {
      void Promise.all([import('lenis'), import('./gsap')]).then(([{ default: LenisCtor }, gs]) => {
        if (disposed) return;
        const l = new LenisCtor({
          autoRaf: false,
          duration: 1.2,
          easing: easeOutExpo,
          smoothWheel: true,
        });
        l.on('scroll', gs.ScrollTrigger.update);
        const off = ticker.add((t) => l.raf(t), -1);
        setLenisInstance(l);
        setLenis(l);
        gs.ScrollTrigger.refresh();
        teardown = () => {
          off();
          l.destroy();
          if (getLenis() === l) setLenisInstance(null);
        };
      });
    });

    return () => {
      disposed = true;
      cancelStart();
      teardown?.();
      setLenis(null);
    };
  }, [level]);

  return <LenisCtx.Provider value={lenis}>{children}</LenisCtx.Provider>;
}
