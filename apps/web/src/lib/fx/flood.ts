/**
 * Shared sunrise flood (design-v3 §5.9). One fixed element, animated with opacity and translateY
 * only through the Web Animations API (no GSAP needed). Never scrubbed, so it cannot park at its
 * peak: every trigger runs rise -> hold -> recede to completion.
 *
 *   orbit  journey chapter 2: rise 1400 ms, hold 200, recede 1600
 *   final  final CTA: rise, then settle at 0.14 (the documented exception)
 *   success reserve success panel
 * Peak is 0.38 at full, 0.12 at calm, none at reduced.
 */
import '../../styles/flood.css';
import { getMotionLevel } from '../motion-level';
import { cssEase } from '../motion';

export type FloodKind = 'orbit' | 'final' | 'success';

let el: HTMLElement | null = null;

function ensure(): HTMLElement {
  if (el?.isConnected) return el;
  el = document.createElement('div');
  el.className = 'flood--shared';
  el.setAttribute('aria-hidden', 'true');
  Object.assign(el.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '30',
    pointerEvents: 'none',
    opacity: '0',
  });
  document.body.appendChild(el);
  return el;
}

/** Pure: the peak opacity for the current motion level. */
export const floodPeak = (level: ReturnType<typeof getMotionLevel>): number =>
  level === 'full' ? 0.38 : level === 'calm' ? 0.12 : 0;

export function triggerFlood(kind: FloodKind): void {
  const peak = floodPeak(getMotionLevel());
  if (peak === 0 || typeof document === 'undefined') return;
  const node = ensure();
  node.getAnimations?.().forEach((a) => a.cancel());
  const rest = kind === 'final' ? 0.14 * (peak / 0.38) : 0;
  const rise = kind === 'success' ? 1600 : 1400;
  const hold = 200;
  const recede = 1600;
  const total = rise + hold + recede;
  node.style.opacity = String(rest);
  node.animate(
    [
      { opacity: 0, transform: 'translateY(8vh)', easing: cssEase('drift'), offset: 0 },
      { opacity: peak, transform: 'translateY(0)', offset: rise / total },
      {
        opacity: peak,
        transform: 'translateY(0)',
        easing: cssEase('exit'),
        offset: (rise + hold) / total,
      },
      { opacity: rest, transform: 'translateY(4vh)', offset: 1 },
    ],
    { duration: total, fill: 'none' },
  );
}

export function mountFlood(): () => void {
  ensure();
  return () => {
    el?.getAnimations?.().forEach((a) => a.cancel());
    el?.remove();
    el = null;
  };
}
