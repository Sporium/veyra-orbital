import { Suspense, useEffect, useMemo, useState } from 'react';
import { Container } from '../../components/ui/Container';
import { SectionLabel } from '../../components/ui/SectionLabel';
import { ArtImage } from '../../components/media/ArtImage';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { cn } from '../../lib/cn';
import { detectGpuTier } from '../../lib/gpu-tier';
import { lazyWithRetry } from '../../lib/lazy-with-retry';
import { useMotionLevel } from '../../lib/motion-context';
import { posterStyle } from '../../lib/poster';
import { useInView } from '../../lib/use-in-view';
import { isWebGLAvailable } from '../../lib/webgl';
import { shouldUseFallback } from './earth-logic';
import { countPasses } from './orbit';
import { VIEWPOINTS, type Viewpoint } from './viewpoints';

const EarthScene = lazyWithRetry(() => import('./EarthScene'));

const idle = (fn: () => void) =>
  'requestIdleCallback' in window
    ? window.requestIdleCallback(fn, { timeout: 1500 })
    : setTimeout(fn, 200);

type Mode = 'pending' | 'live' | 'fallback';

/**
 * Earth centrepiece. The static render is always in the DOM (it reserves the box, so CLS is 0, and
 * it is the fallback); the live scene is a lazy chunk loaded when the section is within 1.5
 * viewports and the browser is idle, and only on capable devices.
 */
export default function EarthSection() {
  const { level, isFull } = useMotionLevel();
  const [ref, near] = useInView<HTMLDivElement>({ rootMargin: '150% 0px 150% 0px' });
  const [mode, setMode] = useState<Mode>('pending');
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState<Viewpoint>(VIEWPOINTS[0]!);
  const [target, setTarget] = useState<Viewpoint | null>(null);

  useEffect(() => {
    if (level === 'reduced' || !near) return;
    const h = idle(() => {
      const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
      const forceLive = new URLSearchParams(location.search).get('earth') === 'live';
      const webgl = isWebGLAvailable();
      setMode(
        shouldUseFallback({
          level,
          webgl,
          gpuTier: webgl ? detectGpuTier() : 0,
          saveData: !!nav.connection?.saveData,
          forceLive,
        })
          ? 'fallback'
          : 'live',
      );
    });
    return () => {
      if (typeof h === 'number' && 'cancelIdleCallback' in window) window.cancelIdleCallback(h);
    };
  }, [level, near]);

  const passes = useMemo(
    () => Object.fromEntries(VIEWPOINTS.map((v) => [v.id, countPasses(v)])),
    [],
  );
  const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
  const shown: Mode = level === 'reduced' ? 'fallback' : mode;
  const live = shown === 'live';

  const pick = (v: Viewpoint) => {
    setActive(v);
    setTarget({ ...v });
  };

  return (
    <section
      id="earth"
      aria-labelledby="earth-title"
      className="relative isolate scroll-mt-24 overflow-x-clip bg-void py-section"
    >
      <Container>
        <SectionLabel index={5}>Earth</SectionLabel>
      </Container>
      <div
        ref={ref}
        className="relative mt-10 h-[min(140vw,85vh)] min-h-[320px]"
        data-earth-mode={shown}
      >
        <h2
          id="earth-title"
          style={posterStyle(6)}
          className="poster-fit pointer-events-none absolute inset-x-0 top-[12%] z-20 px-margin mix-blend-difference text-center font-display leading-[0.82] tracking-[-0.045em] font-extralight md:top-1/2 md:-translate-y-1/2 text-bone/90 select-none"
        >
          Above.
        </h2>
        <div className="absolute top-0 left-1/2 z-10 h-full aspect-square -translate-x-1/2">
          <ArtImage
            base="/img/earth-fallback"
            widths={[600, 1200]}
            width={1200}
            height={1200}
            alt="The Earth from orbit: Africa and the Atlantic in daylight, the night side glowing with city lights."
            sizes="(min-width: 768px) 85vh, 140vw"
            className={cn(
              'h-full w-full transition-opacity duration-700',
              live && ready && 'opacity-0',
            )}
            imgClassName="h-full w-full object-contain"
          />
          {live && (
            <ErrorBoundary fallback={() => null} onError={() => setMode('fallback')}>
              <Suspense fallback={null}>
                <EarthScene
                  target={target}
                  dawnFollow={isFull}
                  mobile={mobile}
                  onFallback={() => setMode('fallback')}
                  onReady={() => setReady(true)}
                />
              </Suspense>
            </ErrorBoundary>
          )}
        </div>
      </div>
      <Container>
        <div className="mt-8 grid gap-8 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <p className="font-mono text-mono-xs tracking-mono text-terminator uppercase">
              {active.place}
            </p>
            <p aria-live="polite" className="mt-2 max-w-[34ch] text-body-l text-bone">
              {`You will pass over this ${passes[active.id]} times this week.`}
            </p>
          </div>
          <ul className="flex flex-wrap gap-3 md:col-span-7 md:justify-end" aria-label="Viewpoints">
            {VIEWPOINTS.map((v) => (
              <li key={v.id}>
                <button
                  type="button"
                  aria-pressed={active.id === v.id}
                  onClick={() => pick(v)}
                  className={cn(
                    'min-h-11 rounded-pill border px-5 text-small transition-colors duration-(--dur-ui) ease-(--ease-ui)',
                    active.id === v.id
                      ? 'border-bone/60 bg-bone/8 text-bone'
                      : 'border-line-strong text-mist hover:border-bone/60 hover:text-bone',
                  )}
                >
                  {v.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
