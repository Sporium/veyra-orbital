import { useEffect, useState } from 'react';
import { Container } from '../../components/ui/Container';
import { SectionLabel } from '../../components/ui/SectionLabel';
import { ButtonLink } from '../../components/ui/Button';
import { getAvailability } from '../../lib/api';
import { formatCountdown, launchCountdown } from '../../lib/countdown';
import { nextWindowTag, type NextWindowInput } from '../../lib/next-window';
import { posterStyle } from '../../lib/poster';
import { useInView } from '../../lib/use-in-view';
import './final-cta.css';

/** T- countdown to launch, ticking each second in tabular mono. Static text for screen readers. */
function Countdown() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <p className="font-mono text-mono-s tracking-mono text-mist uppercase tnum">
      <span className="sr-only">Launch on 14 March 2031</span>
      <span aria-hidden="true">{formatCountdown(launchCountdown(now))}</span>
    </p>
  );
}

function useNextWindow() {
  const [deps, setDeps] = useState<NextWindowInput[] | null>(null);
  useEffect(() => {
    const ctl = new AbortController();
    getAvailability({ signal: ctl.signal })
      .then((r) => setDeps(r.departures as NextWindowInput[]))
      .catch(() => setDeps(null));
    return () => ctl.abort();
  }, []);
  return nextWindowTag(deps);
}

/** Closing image: the limb returns from the top, sunrise settles at 14%, one poster word. */
export default function FinalCta() {
  const [ref, inView] = useInView<HTMLElement>({ rootMargin: '0px 0px -50% 0px' });
  const win = useNextWindow();
  return (
    <section
      ref={ref}
      id="reserve-cta"
      data-in={inView ? '' : undefined}
      aria-labelledby="final-cta-title"
      className="final-cta relative isolate overflow-x-clip overflow-y-hidden bg-void py-section"
    >
      <span aria-hidden="true" className="final-cta__limb" />
      <span aria-hidden="true" className="final-cta__sun" />
      <Container className="relative z-10 text-center">
        <SectionLabel index={8} className="mx-auto max-w-xs text-left">
          Reserve
        </SectionLabel>
        <h2 id="final-cta-title" className="mt-16">
          <span className="block font-serif text-display-m font-light text-bone">
            The planet is waiting to be
          </span>
          <span
            style={posterStyle(5, '4.5rem', 'Seen.')}
            className="poster-fit mt-8 block font-display leading-[0.82] tracking-[-0.045em] font-extralight text-bone"
          >
            Seen.
          </span>
        </h2>
        <div className="mt-14 flex flex-col items-center gap-5">
          <ButtonLink to="/reserve" size="lg" magnetic>
            Reserve a seat
          </ButtonLink>
          <p className="font-mono text-mono-s tracking-mono text-mist uppercase tnum">
            {win.label}
            {win.left !== null && ` · ${win.left} CABINS LEFT`}
          </p>
          <Countdown />
        </div>
      </Container>
    </section>
  );
}
