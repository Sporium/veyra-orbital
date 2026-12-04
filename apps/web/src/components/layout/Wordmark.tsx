import { useEffect, useRef } from 'react';
import { useMotionLevel } from '../../lib/motion-context';
import { ticker } from '../../lib/fx/ticker';
import { proximityWeight } from '../../lib/proximity-weight';

const TEXT = 'VEYRA ORBITAL';

/**
 * Oversized wordmark, cropped by the bottom edge. At motion level `full` on a fine pointer each
 * letter's weight follows the pointer (200 far, 800 under it, 22vw falloff); otherwise static 300.
 */
export function Wordmark() {
  const { isFull } = useMotionLevel();
  const root = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!isFull || !el || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const letters = [...el.querySelectorAll<HTMLElement>('[data-ch]')];
    const w = letters.map(() => 300);
    let centres: number[] = [];
    // Letter centres are cached (layout reads happen only on resize and when the footer appears),
    // so the per-frame work is pure arithmetic plus style writes.
    const measure = () => {
      centres = letters.map((l) => {
        const r = l.getBoundingClientRect();
        return r.left + r.width / 2;
      });
    };
    let px: number | null = null;
    let visible = false;
    let off: (() => void) | null = null;
    const frame = () => {
      const radius = window.innerWidth * 0.22;
      let settled = true;
      const next = letters.map((_, i) => {
        const target = px === null ? 300 : proximityWeight(Math.abs(px - centres[i]!), radius);
        w[i] = w[i]! + (target - w[i]!) * 0.18;
        if (Math.abs(target - w[i]!) > 1) settled = false;
        return w[i]!.toFixed(0);
      });
      letters.forEach((l, i) => (l.style.fontVariationSettings = `"wght" ${next[i]}`));
      if (settled) {
        off?.();
        off = null;
      }
    };
    const wake = () => {
      if (!visible || off) return;
      off = ticker.add(frame);
    };
    const onMove = (e: PointerEvent) => {
      px = e.clientX;
      wake();
    };
    const onLeave = () => {
      px = null;
      wake();
    };
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([entry]) => {
            visible = !!entry?.isIntersecting;
            if (visible) measure();
            else {
              off?.();
              off = null;
            }
          })
        : null;
    if (io) io.observe(el);
    else visible = true;
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);
    return () => {
      off?.();
      io?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      letters.forEach((l) => (l.style.fontVariationSettings = ''));
    };
  }, [isFull]);

  return (
    <p
      ref={root}
      aria-hidden="true"
      style={{ fontSize: '13.6vw' }}
      className="mt-12 translate-y-[8%] text-center font-sans leading-[0.82] font-light whitespace-nowrap text-bone/90 select-none"
    >
      {[...TEXT].map((c, i) => (
        <span key={i} data-ch>
          {c === ' ' ? ' ' : c}
        </span>
      ))}
    </p>
  );
}
