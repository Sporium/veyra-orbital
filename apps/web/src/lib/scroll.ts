/**
 * Scroll helpers shared by the Lenis provider and everything that scrolls programmatically.
 * Non-React code uses getLenis() / scrollToTarget() / scrollVelocity(); React uses useLenis().
 */
import { createContext, useContext } from 'react';
import type Lenis from 'lenis';
import type { MotionLevel } from './motion-level';

/** Pure policy, exported for tests. */
export function shouldUseLenis(level: MotionLevel, touch: boolean): boolean {
  return level !== 'reduced' && !touch;
}

/** Expo-out: the same family as --ease-drift, for scrollTo glides. */
export const easeOutExpo = (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t));
export const easeInOutExpo = (t: number) =>
  t === 0
    ? 0
    : t === 1
      ? 1
      : t < 0.5
        ? Math.pow(2, 20 * t - 10) / 2
        : (2 - Math.pow(2, -20 * t + 10)) / 2;

let instance: Lenis | null = null;
export const getLenis = (): Lenis | null => instance;
/** Provider-only: publish or clear the running instance. */
export const setLenisInstance = (l: Lenis | null) => {
  instance = l;
};

/** Scroll velocity in px/frame-ish units as reported by Lenis; 0 when Lenis is off. */
export const scrollVelocity = (): number => instance?.velocity ?? 0;

export interface ScrollToOptions {
  /** Seconds. Default 1.6, the ruler glide. */
  duration?: number;
  offset?: number;
  immediate?: boolean;
}

/** Glide with Lenis when it is running, otherwise jump natively (smooth unless `reduced`). */
export function scrollToTarget(target: number | string | HTMLElement, opts: ScrollToOptions = {}) {
  const { duration = 1.6, offset = 0, immediate = false } = opts;
  if (instance) {
    instance.scrollTo(target, { duration, offset, immediate, easing: easeInOutExpo });
    return;
  }
  const behavior: ScrollBehavior = immediate ? 'auto' : 'smooth';
  if (typeof target === 'number') return window.scrollTo({ top: target + offset, behavior });
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  if (el)
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + offset, behavior });
}

export const LenisCtx = createContext<Lenis | null>(null);

/** The running Lenis instance, or null (touch, reduced motion, not started yet). */
export const useLenis = (): Lenis | null => useContext(LenisCtx);
