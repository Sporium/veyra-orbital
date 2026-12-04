import { useEffect, useRef } from 'react';
import { MANIFESTO } from '../../content/copy';
import { SectionLabel } from '../../components/ui/SectionLabel';
import { Container } from '../../components/ui/Container';
import { Marquee } from '../../components/ui/Marquee';
import { PosterWord } from '../../components/ui/PosterWord';
import { Telemetry } from '../../components/ui/Telemetry';
import { useMotionLevel } from '../../lib/motion-context';
import './manifesto.css';

/** Splits on spaces but keeps them, so the paragraph reads and wraps like normal text. */
const WORDS = MANIFESTO.text.split(' ');

export default function Manifesto() {
  const { isReduced } = useMotionLevel();
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (isReduced || !root.current) return;
    let dispose: (() => void) | null = null;
    let cancelled = false;
    void import('./manifestoScroll').then((m) => {
      if (!cancelled && root.current) dispose = m.mountManifesto(root.current);
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [isReduced]);

  return (
    <>
      <section id="manifesto" ref={root} aria-labelledby="manifesto-title" className="manifesto">
        <Container>
          <SectionLabel index={1}>The quiet</SectionLabel>
          <h2 id="manifesto-title" className="sr-only">
            Why Veyra Orbital
          </h2>
          <p className="manifesto__text" data-m-text>
            {WORDS.map((w, i) => (
              <span key={i} className="manifesto__w" data-m-word>
                {w}{' '}
              </span>
            ))}
          </p>
          <div className="manifesto__poster" data-m-poster>
            <PosterWord text={MANIFESTO.poster} />
          </div>
          <p className="manifesto__tele">
            {MANIFESTO.telemetry.map((t) => (
              <Telemetry
                key={t.label}
                label={t.label}
                value={t.value}
                {...(t.unit ? { unit: t.unit } : {})}
                valueRef={undefined}
              />
            ))}
          </p>
        </Container>
      </section>
      <Marquee />
    </>
  );
}
