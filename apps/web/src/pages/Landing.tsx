import { Suspense } from 'react';
import { lazyWithRetry } from '../lib/lazy-with-retry';

/**
 * The landing page. The hero (h1, subline, CTAs, limb, readouts) is prerendered into index.html
 * and is NOT rendered here. Sections mount below it in page order; each developer adds theirs:
 *   Hero, Manifesto, Journey, Station, Experiences, Earth, Tiers, FAQ, Final CTA.
 * The sections below the journey are lazy chunks with reserved height, so CLS stays at 0.
 */
const Missions = lazyWithRetry(() => import('../sections/Missions/Missions'));

const Reserved = ({ vh }: { vh: number }) => (
  <div aria-hidden="true" style={{ minHeight: `${vh}vh` }} />
);

export default function Landing() {
  return (
    <>
      <Suspense fallback={<Reserved vh={90} />}>
        <Missions />
      </Suspense>
    </>
  );
}
