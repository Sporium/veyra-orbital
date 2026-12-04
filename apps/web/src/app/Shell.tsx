import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { ChromePortal } from '../components/layout/ChromePortal';
import { Nav } from '../components/layout/Nav';
import { SkipLink } from '../components/layout/SkipLink';
import { useFx } from '../lib/fx/load-fx';
import { useHeroStatic } from '../lib/hero-static';
import { scrollToTarget } from '../lib/scroll';
import { seekAnchor } from '../lib/scroll-hash';
import { LazySection } from '../components/LazySection';
import { lazyWithRetry } from '../lib/lazy-with-retry';
import { RouteErrorBoundary } from './RouteErrorBoundary';

const Footer = lazyWithRetry(() => import('../components/layout/Footer'));

/**
 * Layout route. Page content renders into <main id="main"> (static, in index.html) through #root;
 * chrome (skip link, later nav and footer) renders into the slots around it.
 */
export function Shell() {
  const { pathname, hash } = useLocation();
  useHeroStatic();
  useFx();

  // New page, new scroll position (unless the URL points at an anchor).
  useEffect(() => {
    if (!hash) {
      scrollToTarget(0, { immediate: true });
      return;
    }
    return seekAnchor(decodeURIComponent(hash.slice(1)));
  }, [pathname, hash]);

  return (
    <>
      <ChromePortal slot="top">
        <SkipLink />
        <Nav />
      </ChromePortal>
      <RouteErrorBoundary>
        {/* Reserves a screen while the route chunk loads, so the footer below never flashes at the top. */}
        <Suspense fallback={<div aria-hidden="true" style={{ minHeight: '100svh' }} />}>
          <Outlet />
        </Suspense>
      </RouteErrorBoundary>
      <ChromePortal slot="bottom">
        <LazySection fallback={<div aria-hidden="true" style={{ minHeight: '60vh' }} />}>
          <Footer />
        </LazySection>
      </ChromePortal>
    </>
  );
}
