/**
 * GSAP + ScrollTrigger, registered exactly once. Import from here, never from 'gsap' directly,
 * when you need ScrollTrigger. (Plain `import { gsap } from 'gsap'` is fine for tweens only.)
 *
 * `motionScope` wraps gsap.matchMedia so every scroll effect declares what it does per motion
 * level and per input class, and gets torn down and rebuilt when either changes.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ticker } from './fx/ticker';
import { getMotionLevel, subscribeMotionLevel, type MotionLevel } from './motion-level';

let registered = false;
export function registerGsap() {
  if (registered) return;
  registered = true;
  gsap.registerPlugin(ScrollTrigger);
  // From now on the shared frame loop is gsap.ticker (ScrollTrigger runs on it too).
  ticker.adoptGsap(gsap.ticker);
  // iOS URL-bar resizes must not refresh every trigger.
  ScrollTrigger.config({ ignoreMobileResize: true });
}
registerGsap();

/** The media conditions gsap.matchMedia watches. Touch devices keep native scroll. */
export const MEDIA = {
  /** Always true. gsap.matchMedia only runs when at least one condition matches. */
  any: 'all',
  /** Mouse or trackpad on a roomy screen: cursor, magnetic, weight scrub, Lenis. */
  desktop: '(min-width: 1024px) and (hover: hover) and (pointer: fine)',
  /** Finger-first: no cursor effects, no smooth scroll, native scroll. */
  touch: '(hover: none), (pointer: coarse)',
  /** Narrow viewport: 3-layer journey, 280vh pin. */
  mobile: '(max-width: 767px)',
} as const;

export interface MotionScopeContext {
  level: MotionLevel;
  desktop: boolean;
  touch: boolean;
  mobile: boolean;
}

/**
 * Runs `setup` inside a gsap.matchMedia context. Tweens and ScrollTriggers created inside are
 * reverted automatically when the viewport class or the motion level changes, then `setup`
 * runs again with the new context. Return a cleanup function for anything GSAP does not track.
 * Returns a disposer (call it on unmount).
 *
 *   useEffect(() => motionScope(({ level, desktop }) => {
 *     if (level === 'reduced') return;           // frozen version is plain markup
 *     gsap.from(el, { ... });
 *   }, rootRef.current), []);
 */
export function motionScope(
  setup: (ctx: MotionScopeContext) => void | (() => void),
  scope?: Element | null,
): () => void {
  let mm: gsap.MatchMedia | null = null;

  const build = () => {
    mm?.revert();
    mm = gsap.matchMedia(scope ?? undefined);
    mm.add(MEDIA, (ctx) => {
      const c = ctx.conditions as { desktop?: boolean; touch?: boolean; mobile?: boolean };
      return setup({
        level: getMotionLevel(),
        desktop: !!c.desktop,
        touch: !!c.touch,
        mobile: !!c.mobile,
      });
    });
  };

  build();
  const off = subscribeMotionLevel(build);
  return () => {
    off();
    mm?.revert();
    mm = null;
  };
}

export { gsap, ScrollTrigger };
