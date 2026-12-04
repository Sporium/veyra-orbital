import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { SECTIONS } from '../../content/site';
import { useMotionLevel } from '../../lib/motion-context';
import { rulerAltitude, rulerPosition, type Anchor } from '../../lib/ruler-core';
import { scrollToTarget } from '../../lib/scroll';
import './ruler.css';

interface Major {
  id: string;
  label: string;
  pos: number;
}

/**
 * Altitude ruler: a fixed right-edge nav (>= 1024 px) with minor ticks every 2% of scroll, labelled
 * majors that are real links, and a needle with a live ALT readout. Below 1024 px it is a 2 px
 * top hairline progress bar. One passive scroll listener writes transforms and text directly; at
 * reduced motion it updates once scrolling settles and links jump natively.
 */
export function Ruler() {
  const { isReduced } = useMotionLevel();
  const needle = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const [majors, setMajors] = useState<Major[]>([]);
  const anchors = useRef<Anchor[]>([]);

  useEffect(() => {
    const measure = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const found: Anchor[] = [];
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (!el || el.hidden) continue;
        const r = el.getBoundingClientRect();
        found.push({ id: s.id, top: r.top + window.scrollY, height: r.height });
      }
      anchors.current = found;
      setMajors(
        found.map((a) => ({
          id: a.id,
          label: SECTIONS.find((s) => s.id === a.id)?.ruler ?? a.id.toUpperCase(),
          pos: rulerPosition(a.top, max),
        })),
      );
      update();
    };
    const update = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const y = window.scrollY;
      const p = Math.min(1, Math.max(0, y / max));
      if (needle.current)
        needle.current.style.transform = `translate3d(0,${(p * 100).toFixed(3)}cqh,0)`;
      if (bar.current) bar.current.style.transform = `scaleX(${p.toFixed(4)})`;
      if (readout.current) {
        readout.current.textContent = String(
          Math.round(rulerAltitude(y, anchors.current, max)),
        ).padStart(3, '0');
      }
      needle.current?.toggleAttribute('data-orbit', rulerAltitude(y, anchors.current, max) >= 400);
    };

    // The ruler fades out while the footer is in view: its needle and readout would run through
    // the oversized wordmark. The footer is a lazy chunk, so it is picked up on the next measure.
    let io: IntersectionObserver | undefined;
    let watched: Element | null = null;
    const watchFooter = () => {
      const f = document.querySelector('footer');
      if (!f || f === watched || typeof IntersectionObserver === 'undefined') return;
      io?.disconnect();
      watched = f;
      io = new IntersectionObserver(([entry]) =>
        nav.current?.toggleAttribute('data-over-footer', !!entry?.isIntersecting),
      );
      io.observe(f);
    };
    let settle = 0;
    const onScroll = () => {
      if (!isReduced) return update();
      window.clearTimeout(settle);
      settle = window.setTimeout(update, 120);
    };
    let ro: ResizeObserver | undefined;
    let t = 0;
    const remeasure = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        measure();
        watchFooter();
      }, 150);
    };
    measure();
    watchFooter();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', remeasure);
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(remeasure);
      ro.observe(document.body);
    }
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', remeasure);
      ro?.disconnect();
      io?.disconnect();
      window.clearTimeout(t);
      window.clearTimeout(settle);
    };
  }, [isReduced]);

  const go = (id: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById(id);
    if (!el || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    scrollToTarget(el, { immediate: isReduced });
    window.history.replaceState(null, '', `#${id}`);
  };

  return (
    <>
      <div className="ruler-bar" aria-hidden="true">
        <div ref={bar} className="ruler-bar__fill" />
      </div>
      <nav ref={nav} className="ruler" aria-label="Sections">
        <div className="ruler__scale" aria-hidden="true" />
        <ul className="ruler__majors">
          {majors.map((m) => (
            <li key={m.id} style={{ top: `${(m.pos * 100).toFixed(2)}cqh` }}>
              <a href={`#${m.id}`} tabIndex={-1} onClick={go(m.id)} data-scramble>
                {m.label}
              </a>
            </li>
          ))}
        </ul>
        <div ref={needle} className="ruler__needle" aria-hidden="true">
          <span className="ruler__readout">
            ALT <span ref={readout}>000</span> KM
          </span>
        </div>
      </nav>
    </>
  );
}
