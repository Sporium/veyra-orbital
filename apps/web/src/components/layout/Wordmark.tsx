import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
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
    let px: number | null = null;
    let moving = false;
    const onMove = (e: PointerEvent) => {
      px = e.clientX;
      moving = true;
    };
    const onLeave = () => {
      px = null;
      moving = true;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);
    const off = ticker.add(() => {
      if (!moving) return;
      let settled = true;
      const radius = window.innerWidth * 0.22;
      letters.forEach((l, i) => {
        const r = l.getBoundingClientRect();
        const target =
          px === null ? 300 : proximityWeight(Math.abs(px - (r.left + r.width / 2)), radius);
        w[i] = w[i]! + (target - w[i]!) * 0.18;
        if (Math.abs(target - w[i]!) > 1) settled = false;
        l.style.fontVariationSettings = `"wght" ${w[i]!.toFixed(0)}`;
      });
      if (settled) moving = false;
    });
    return () => {
      off();
      window.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      letters.forEach((l) => (l.style.fontVariationSettings = ''));
    };
  }, [isFull]);

  return (
    <p
      ref={root}
      aria-hidden="true"
      style={{ '--chars': 19 } as CSSProperties}
      className="mt-12 translate-y-[18%] text-center font-sans text-display-poster leading-[0.82] font-light whitespace-nowrap text-bone/90 select-none"
    >
      {[...TEXT].map((c, i) => (
        <span key={i} data-ch>
          {c === ' ' ? ' ' : c}
        </span>
      ))}
    </p>
  );
}
