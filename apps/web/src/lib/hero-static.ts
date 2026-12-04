/**
 * The hero is static HTML in index.html (#hero-static), rendered at build time from content/copy.ts.
 * React never re-renders it; this module only adopts it:
 *   - CTA clicks inside it go through the router (or Lenis for in-page anchors) instead of a reload.
 *   - It is hidden on every route but "/".
 * WEB-1 extends this with the GSAP scroll-out hand-off (the nodes are queryable by data-hero-*).
 */
import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { scrollToTarget } from './scroll';

export const HERO_STATIC_ID = 'hero-static';

export const getHeroStatic = (): HTMLElement | null => document.getElementById(HERO_STATIC_ID);

export function setHeroStaticVisible(visible: boolean) {
  const el = getHeroStatic();
  if (!el) return;
  el.hidden = !visible;
  // Off the landing the hero (and its h1) must leave the accessibility tree and the tab order.
  el.toggleAttribute('inert', !visible);
  if (visible) el.removeAttribute('aria-hidden');
  else el.setAttribute('aria-hidden', 'true');
}

/** Delegated click handling for the static CTAs. Returns the cleanup. */
export function adoptHeroStatic(navigate: (to: string) => void): () => void {
  const root = getHeroStatic();
  if (!root) return () => {};
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
      return;
    const a = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href]');
    if (!a || a.target === '_blank') return;
    const href = a.getAttribute('href') ?? '';
    if (href.startsWith('#') && href.length > 1) {
      const target = document.getElementById(href.slice(1));
      if (!target) return;
      e.preventDefault();
      scrollToTarget(target);
    } else if (href.startsWith('/') && !href.startsWith('//')) {
      e.preventDefault();
      navigate(href);
    }
  };
  root.addEventListener('click', onClick);
  // Once the boot has played, repeat visits in this session get the 700 ms version (head script).
  const seen = window.setTimeout(() => {
    try {
      window.sessionStorage.setItem('veyraIntro', '1');
    } catch {
      /* storage unavailable: every visit plays the full boot */
    }
  }, 2600);
  return () => {
    window.clearTimeout(seen);
    root.removeEventListener('click', onClick);
  };
}

/** Mount once in the app shell. */
export function useHeroStatic() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => adoptHeroStatic((to) => void navigate(to)), [navigate]);
  useEffect(() => {
    setHeroStaticVisible(pathname === '/');
  }, [pathname]);
}
