/**
 * Magnetic CTAs (design-v3 §5.3). Elements marked [data-magnetic] (the Button `magnetic` prop and
 * the static hero CTA) translate toward the pointer by 0.25 x offset, capped at 10 px, while the
 * pointer is within the element's rect plus 24 px. The label moves an extra 0.5x (inner parallax).
 * On leave they glide back (slower tau). Runs on the shared ticker; sleeps when nothing moves.
 * Desktop and motion level `full` only: the gate lives in lib/fx/index.ts.
 */
import { damp, clamp } from '../motion';
import { ticker } from './ticker';

export const MAGNET_HALO = 24;
export const MAGNET_STRENGTH = 0.25;
export const MAGNET_MAX = 10;

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Pure: the target translation for a pointer position, or {0,0} outside the halo. */
export function magnetTarget(
  rect: Rect,
  px: number,
  py: number,
  halo = MAGNET_HALO,
  strength = MAGNET_STRENGTH,
  max = MAGNET_MAX,
): { x: number; y: number } {
  const inside =
    px >= rect.left - halo &&
    px <= rect.left + rect.width + halo &&
    py >= rect.top - halo &&
    py <= rect.top + rect.height + halo;
  if (!inside) return { x: 0, y: 0 };
  const dx = px - (rect.left + rect.width / 2);
  const dy = py - (rect.top + rect.height / 2);
  return { x: clamp(dx * strength, -max, max), y: clamp(dy * strength, -max, max) };
}

interface Magnet {
  el: HTMLElement;
  label: HTMLElement | null;
  cur: { x: number; y: number };
}

export function mountMagnetic(): () => void {
  const magnets = new Map<HTMLElement, Magnet>();
  let px = -1e4;
  let py = -1e4;
  let off: (() => void) | null = null;

  const collect = () => {
    for (const el of document.querySelectorAll<HTMLElement>('[data-magnetic]')) {
      if (!magnets.has(el)) {
        magnets.set(el, {
          el,
          label: el.querySelector('[data-magnetic-label]'),
          cur: { x: 0, y: 0 },
        });
      }
    }
    for (const [el] of magnets) if (!el.isConnected) magnets.delete(el);
  };

  const tick = (_t: number, dt: number) => {
    let moving = false;
    for (const m of magnets.values()) {
      const r = m.el.getBoundingClientRect();
      // The measured rect includes our own translation; take it back out to get the layout box.
      const base: Rect = {
        left: r.left - m.cur.x,
        top: r.top - m.cur.y,
        width: r.width,
        height: r.height,
      };
      const t = magnetTarget(base, px, py);
      const engaged = t.x !== 0 || t.y !== 0;
      const k = damp(dt, engaged ? 80 : 200);
      m.cur.x += (t.x - m.cur.x) * k;
      m.cur.y += (t.y - m.cur.y) * k;
      const settled = !engaged && Math.abs(m.cur.x) < 0.05 && Math.abs(m.cur.y) < 0.05;
      if (settled) {
        m.cur.x = m.cur.y = 0;
        m.el.style.transform = '';
        m.el.style.willChange = '';
        if (m.label) m.label.style.transform = '';
      } else {
        moving = true;
        m.el.style.willChange = 'transform';
        m.el.style.transform = `translate3d(${m.cur.x}px,${m.cur.y}px,0)`;
        if (m.label)
          m.label.style.transform = `translate3d(${m.cur.x * 0.5}px,${m.cur.y * 0.5}px,0)`;
      }
    }
    if (!moving) {
      off?.();
      off = null;
    }
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    px = e.clientX;
    py = e.clientY;
    collect();
    if (magnets.size && !off) off = ticker.add(tick, 5);
  };
  const onLeave = () => {
    px = py = -1e4;
    if (magnets.size && !off) off = ticker.add(tick, 5);
  };

  document.addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  return () => {
    off?.();
    document.removeEventListener('pointermove', onMove);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    for (const m of magnets.values()) {
      m.el.style.transform = '';
      m.el.style.willChange = '';
      if (m.label) m.label.style.transform = '';
    }
    magnets.clear();
  };
}
