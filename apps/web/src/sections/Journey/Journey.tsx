import { useEffect, useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { JOURNEY } from '../../content/journey';
import { useMotionLevel } from '../../lib/motion-context';
import { applyFrame } from './journeyApply';
import { FROZEN_P, formatClock, journeyState } from './journeyState';
import { JourneyArt } from './JourneyArt';
import './journey.css';

/** Outline-and-fill poster word. The filled copy is the real text; the outline is decoration. */
export function PosterWord({
  text,
  fill = 1,
  reverse,
  wordRef,
}: {
  text: string;
  fill?: number;
  reverse?: boolean;
  wordRef?: (el: HTMLSpanElement | null) => void;
}) {
  return (
    <span
      ref={wordRef}
      className="poster"
      data-reverse={reverse ? '' : undefined}
      style={{ '--chars': text.length, '--fill': fill } as CSSProperties}
    >
      <span className="poster__outline" aria-hidden="true">
        {text}
      </span>
      <span className="poster__fill">{text}</span>
    </span>
  );
}

function Copy({ i, frozen }: { i: number; frozen?: boolean }) {
  const c = JOURNEY.chapters[i]!;
  return (
    <>
      <p className="journey__eyebrow" aria-hidden="true">
        {String(i + 1).padStart(2, '0')} / {String(JOURNEY.chapters.length).padStart(2, '0')}
      </p>
      <h3 className="m-0 font-normal">
        <PosterWord
          text={c.word}
          reverse={i === 3}
          {...(frozen ? {} : { fill: i === 0 ? 1 : 0 })}
        />
      </h3>
      <p className="journey__body">{c.body}</p>
    </>
  );
}

/** One frozen panel: JourneyArt at a fixed p, with the chapter copy beside it. */
function FrozenPanel({ i }: { i: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    applyFrame(
      el,
      journeyState(FROZEN_P[i]!),
      { w: r.width || 1280, h: r.height || 720, mobile: window.innerWidth < 768 },
      { staticPlates: true },
    );
  }, [i]);
  return (
    <article className="journey-frozen__panel" aria-label={JOURNEY.chapters[i]!.word}>
      <div ref={ref} className="absolute inset-0">
        <JourneyArt />
      </div>
      <div className="journey__copy" style={{ position: 'absolute' }}>
        <div className="journey__chapter" style={{ opacity: 1 }}>
          <Copy i={i} frozen />
        </div>
      </div>
    </article>
  );
}

export default function Journey() {
  const { isReduced } = useMotionLevel();
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (isReduced || !root.current) return;
    let dispose: (() => void) | null = null;
    let cancelled = false;
    void import('./journeyScroll').then((m) => {
      if (!cancelled && root.current) dispose = m.mountJourney(root.current);
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [isReduced]);

  if (isReduced) {
    return (
      <section id="journey" aria-labelledby="journey-title" className="journey-frozen">
        <h2 id="journey-title" className="sr-only">
          {JOURNEY.title}
        </h2>
        {JOURNEY.chapters.map((c, i) => (
          <FrozenPanel key={c.id} i={i} />
        ))}
      </section>
    );
  }

  const start = journeyState(0);
  return (
    <section
      id="journey"
      ref={root}
      aria-labelledby="journey-title"
      className="journey"
      data-journey
    >
      <h2 id="journey-title" className="sr-only">
        {JOURNEY.title}
      </h2>
      <div className="journey__stage" data-j-stage>
        <JourneyArt />
        <div className="journey__copy" data-j-copy>
          {JOURNEY.chapters.map((c, i) => (
            <div key={c.id} className="journey__chapter" data-j-chapter={i}>
              <Copy i={i} />
            </div>
          ))}
        </div>
        <div className="journey__hud" aria-hidden="true">
          <span>
            <span className="text-dust">T+ </span>
            <span className="hud__v text-bone" data-j-hud="t">
              {formatClock(start.t).slice(3)}
            </span>
          </span>
          <span>
            <span className="text-dust">ALT </span>
            <span className="text-bone" data-j-hud="alt">
              0
            </span>
            <span className="text-mist"> KM</span>
          </span>
          <span className="hud__opt">
            <span className="text-dust">VEL </span>
            <span className="text-bone" data-j-hud="vel">
              0.00
            </span>
            <span className="text-mist"> KM/S</span>
          </span>
          <span>
            <span className="text-dust">CHAPTER </span>
            <span className="text-bone" data-j-hud="chapter">
              01/04
            </span>
          </span>
        </div>
        <div className="journey__rail" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <i key={i} data-j-tick={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
