/**
 * The hero is static HTML in index.html (#hero-static), rendered at build time from content/copy.ts.
 * React never re-renders it; this module only adopts it:
 *   - CTA clicks inside it go through the router (or Lenis for in-page anchors) instead of a reload.
 *   - It is detached from the document on every route but "/" and restored on return.
 * WEB-1 extends this with the GSAP scroll-out hand-off (the nodes are queryable by data-hero-*).
 */
import { useEffect, useLayoutEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { scrollToTarget } from './scroll';

export const HERO_STATIC_ID = 'hero-static';

/** The prerendered hero while it is detached from the document (off the landing route). */
let stashed: HTMLElement | null = null;
let marker: Comment | null = null;

export const getHeroStatic = (): HTMLElement | null =>
  document.getElementById(HERO_STATIC_ID) ?? stashed;

/**
 * Off the landing the hero node is removed from the document altogether (a second h1, its limb
 * and readouts would otherwise stay in the DOM and the accessibility tree), and put back in the
 * same place on return. The node is kept, so its click listener and any GSAP state survive.
 */
export function setHeroStaticVisible(visible: boolean) {
  const el = getHeroStatic();
  if (!el) return;
  if (visible) {
    el.hidden = false;
    el.removeAttribute('inert');
    el.removeAttribute('aria-hidden');
    if (!el.isConnected && marker?.parentNode) {
      marker.parentNode.insertBefore(el, marker);
      marker.remove();
    }
    stashed = null;
    marker = null;
    return;
  }
  el.hidden = true;
  el.setAttribute('inert', '');
  el.setAttribute('aria-hidden', 'true');
  if (el.isConnected && el.parentNode) {
    marker = document.createComment('hero-static');
    el.parentNode.insertBefore(marker, el);
    el.remove();
    stashed = el;
  }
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
  // Layout effect: the node is back before the landing's own effects look for #hero.
  useLayoutEffect(() => {
    setHeroStaticVisible(pathname === '/');
  }, [pathname]);
}
