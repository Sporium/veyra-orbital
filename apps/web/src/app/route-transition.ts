/**
 * Page transition between the landing and /reserve. Wraps `router.navigate`, so every trigger
 * (static hero CTAs, nav, tier links, Back to site) gets it without passing `viewTransition`.
 *
 *  - Supported browsers: React Router starts `document.startViewTransition`; the CSS in
 *    route-transition.css draws the horizon wipe. The clicked "/reserve" link gets the
 *    `reserve-cta` view-transition-name, so it morphs into the step header pill.
 *  - Elsewhere: a WAAPI overlay plays the same wipe (700 ms), navigating at the midpoint.
 *  - Motion level `reduced`: no transition, navigation is instant.
 */
import type { createBrowserRouter } from 'react-router';
import { ROUTES } from '../content/site';
import { cssEase } from '../lib/motion';
import { getMotionLevel } from '../lib/motion-level';
import './route-transition.css';

type Router = ReturnType<typeof createBrowserRouter>;
export type Direction = 'forward' | 'back';

const pathOf = (to: string) => (to.split(/[?#]/)[0] ?? '').replace(/(.)\/$/, '$1') || '/';

/** Landing <-> reserve only; everything else navigates without ceremony. */
export function transitionDirection(from: string, to: string): Direction | null {
  const a = pathOf(from);
  const b = pathOf(to);
  if (a === ROUTES.landing && b === ROUTES.reserve) return 'forward';
  if (a === ROUTES.reserve && b === ROUTES.landing) return 'back';
  return null;
}

const supportsViewTransitions = () =>
  typeof document !== 'undefined' && 'startViewTransition' in document;

function ensureHorizon() {
  if (document.getElementById('vt-horizon')) return;
  const el = document.createElement('div');
  el.id = 'vt-horizon';
  el.setAttribute('aria-hidden', 'true');
  document.body.appendChild(el);
}

/** Overlay wipe for browsers without View Transitions. Resolves after the navigation ran. */
async function fallbackWipe(run: () => Promise<void>, dir: Direction) {
  const overlay = document.createElement('div');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:100;background:#050608;pointer-events:none;border-top:1px solid #e8a65e';
  document.body.appendChild(overlay);
  const easing = cssEase('aperture');
  const from = dir === 'forward' ? 'inset(100% 0 0 0)' : 'inset(0 0 100% 0)';
  await overlay.animate(
    { clipPath: [from, 'inset(0)'] },
    { duration: 350, easing, fill: 'forwards' },
  ).finished;
  await run();
  await overlay.animate({ opacity: [1, 0] }, { duration: 350, easing: 'linear', fill: 'forwards' })
    .finished;
  overlay.remove();
}

export function withRouteTransition(router: Router): Router {
  const original = router.navigate.bind(router) as (to: unknown, opts?: unknown) => Promise<void>;

  if (typeof document !== 'undefined') {
    // Name the clicked "/reserve" link before the old snapshot is taken (capture phase).
    document.addEventListener(
      'click',
      (e) => {
        const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="/reserve"]');
        if (a && getMotionLevel() === 'full')
          a.style.setProperty('view-transition-name', 'reserve-cta');
      },
      true,
    );
  }

  router.navigate = ((to: unknown, opts?: Record<string, unknown>) => {
    const dir =
      typeof to === 'string' ? transitionDirection(router.state.location.pathname, to) : null;
    if (!dir || getMotionLevel() === 'reduced' || opts?.viewTransition === false) {
      return original(to, opts);
    }
    if (supportsViewTransitions()) {
      ensureHorizon();
      const root = document.documentElement;
      root.dataset.vt = dir;
      const done = () => {
        delete root.dataset.vt;
        document
          .querySelectorAll<HTMLElement>('a[href^="/reserve"]')
          .forEach((el) => el.style.removeProperty('view-transition-name'));
      };
      window.setTimeout(done, 1200);
      return original(to, { ...opts, viewTransition: true });
    }
    return fallbackWipe(() => original(to, opts), dir);
  }) as Router['navigate'];
  return router;
}
