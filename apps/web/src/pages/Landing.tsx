import { useEffect } from 'react';
import { ChromePortal } from '../components/layout/ChromePortal';
import { Ruler } from '../sections/Ruler/Ruler';
import { LazySection } from '../components/LazySection';
import { afterLoadIdle } from '../lib/fx/load-fx';
import { lazyWithRetry } from '../lib/lazy-with-retry';
import '../sections/Journey/journey.css';

/**
 * The landing page. The hero (h1, subline, CTAs, limb, readouts) is prerendered into index.html
 * and is NOT rendered here. Sections mount below it in page order:
 *   Hero (static), Manifesto, Journey, Station, Experiences, Earth, Tiers, FAQ, Final CTA.
 * The sections below the hero are lazy chunks with reserved height, so CLS stays at 0.
 */
const Manifesto = lazyWithRetry(() => import('../sections/Manifesto/Manifesto'));
const Journey = lazyWithRetry(() => import('../sections/Journey/Journey'));
const Cabins = lazyWithRetry(() => import('../sections/Station/Cabins'));
const Earth = lazyWithRetry(() => import('../sections/Earth/EarthSection'));
const Faq = lazyWithRetry(() => import('../sections/Faq/Faq'));
const FinalCta = lazyWithRetry(() => import('../sections/FinalCta/FinalCta'));
const Footer = lazyWithRetry(() => import('../components/layout/Footer'));
const Experiences = lazyWithRetry(() => import('../sections/Experiences/Experiences'));
const Missions = lazyWithRetry(() => import('../sections/Missions/Missions'));

const Reserved = ({ vh }: { vh: number }) => (
  <div aria-hidden="true" style={{ minHeight: `${vh}vh` }} />
);

/** Same height as the live section (CSS), so the lazy swap never shifts layout. */
const JourneyShell = <section id="journey" className="journey" aria-hidden="true" />;

export default function Landing() {
  // Hero scroll-out lives in a lazy chunk and starts after load, never during the boot.
  useEffect(() => {
    let dispose: (() => void) | null = null;
    let cancelled = false;
    const cancelIdle = afterLoadIdle(() => {
      void import('../sections/Hero/heroScroll').then((m) => {
        if (!cancelled) dispose = m.mountHeroScroll();
      });
    });
    return () => {
      cancelled = true;
      cancelIdle();
      dispose?.();
    };
  }, []);

  return (
    <>
      <ChromePortal slot="top">
        <Ruler />
      </ChromePortal>
      <LazySection fallback={<Reserved vh={150} />} margin="100% 0px">
        <Manifesto />
      </LazySection>
      <LazySection fallback={JourneyShell}>
        <Journey />
      </LazySection>
      <LazySection fallback={<Reserved vh={110} />}>
        <Cabins />
      </LazySection>
      <LazySection fallback={<Reserved vh={100} />}>
        <Experiences />
      </LazySection>
      <LazySection fallback={<Reserved vh={110} />}>
        <Earth />
      </LazySection>
      <LazySection fallback={<Reserved vh={110} />}>
        <Missions />
      </LazySection>
      <LazySection fallback={<Reserved vh={100} />}>
        <Faq />
      </LazySection>
      <LazySection fallback={<Reserved vh={100} />}>
        <FinalCta />
      </LazySection>
      <LazySection fallback={<Reserved vh={60} />}>
        <Footer />
      </LazySection>
    </>
  );
}
