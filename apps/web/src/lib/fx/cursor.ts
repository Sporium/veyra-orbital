/**
 * Custom cursor (design-v3 §4): a 6 px dot plus a 36 px ring with 7 states chosen by event
 * delegation on [data-cursor]. One pointermove listener writes the target; one ticker subscriber
 * moves the elements (dot lerp 1, ring lerp 1 - exp(-dt / 70 ms)). The ticker subscription is
 * dropped after 2 s of pointer idleness, so an idle page runs no frame loop at all.
 *
 * Scope: desktop pointers only, motion level `full` only (lib/fx/index.ts gates that). The native
 * cursor is restored for text entry and for the whole reserve form. `data-cursor-on` is set on
 * <html> only after this module is mounted, so a failed fx chunk leaves the native cursor alone.
 */
import '../../styles/cursor.css';
import { damp } from '../motion';
import { ticker } from './ticker';

export type CursorState = 'default' | 'link' | 'view' | 'drag' | 'rotate' | 'disabled' | 'text';

const EXPLICIT: readonly CursorState[] = ['view', 'drag', 'rotate', 'disabled', 'text', 'default'];
const TEXT_ENTRY =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea, select, [contenteditable="true"]';
const INTERACTIVE = 'a[href], button, summary, [role="button"], label[for]';

/** Pure: which state does the element under the pointer ask for? */
export function resolveCursorState(el: Element | null): CursorState {
  if (!el) return 'default';
  if (el.closest('[aria-disabled="true"], [data-cursor="disabled"]')) return 'disabled';
  const explicit = el.closest<HTMLElement>('[data-cursor]')?.dataset.cursor as
    CursorState | undefined;
  if (explicit && EXPLICIT.includes(explicit)) return explicit;
  if (el.closest(TEXT_ENTRY)) return 'text';
  if (el.closest(INTERACTIVE)) return 'link';
  return 'default';
}

const LABELS: Partial<Record<CursorState, string>> = {
  view: 'VIEW',
  drag: 'DRAG',
  rotate: 'ROTATE',
};
const IDLE_MS = 2000;
const RING_TAU_MS = 70;

export function mountCursor(): () => void {
  if (document.getElementById('cursor')) return () => {};

  const root = document.createElement('div');
  root.id = 'cursor';
  root.setAttribute('aria-hidden', 'true');
  root.dataset.state = 'default';
  root.innerHTML =
    '<div class="dot"></div><div class="halo"><div class="shape"></div><div class="slash"></div><div class="label"></div></div>';
  document.body.appendChild(root);
  const dot = root.querySelector<HTMLElement>('.dot')!;
  const halo = root.querySelector<HTMLElement>('.halo')!;
  const label = root.querySelector<HTMLElement>('.label')!;

  const target = { x: -100, y: -100 };
  const ringPos = { x: -100, y: -100 };
  let lastMove = 0;
  let off: (() => void) | null = null;
  let first = true;

  const place = () => {
    dot.style.transform = `translate3d(${target.x}px,${target.y}px,0)`;
    halo.style.transform = `translate3d(${ringPos.x}px,${ringPos.y}px,0)`;
  };

  const tick = (now: number, dt: number) => {
    if (document.hidden) return;
    if (now - lastMove > IDLE_MS) {
      off?.();
      off = null;
      return;
    }
    const k = damp(dt, RING_TAU_MS);
    ringPos.x += (target.x - ringPos.x) * k;
    ringPos.y += (target.y - ringPos.y) * k;
    place();
  };

  const wake = () => {
    lastMove = performance.now();
    if (!off) off = ticker.add(tick, 10);
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    target.x = e.clientX;
    target.y = e.clientY;
    if (first) {
      // Do not slide in from the corner on the first move.
      ringPos.x = target.x;
      ringPos.y = target.y;
      first = false;
    }
    root.dataset.visible = '';
    dot.style.transform = `translate3d(${target.x}px,${target.y}px,0)`; // dot snaps, lerp 1
    wake();
  };

  const setState = (s: CursorState) => {
    if (root.dataset.state === s) return;
    root.dataset.state = s;
    label.textContent = LABELS[s] ?? '';
  };
  const onOver = (e: PointerEvent) => setState(resolveCursorState(e.target as Element | null));
  const onDown = () => (root.dataset.pressed = '');
  const onUp = () => delete root.dataset.pressed;
  const onLeave = () => delete root.dataset.visible;

  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerover', onOver, { passive: true });
  document.addEventListener('pointerdown', onDown, { passive: true });
  document.addEventListener('pointerup', onUp, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  document.documentElement.dataset.cursorOn = '';

  return () => {
    off?.();
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerover', onOver);
    document.removeEventListener('pointerdown', onDown);
    document.removeEventListener('pointerup', onUp);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    delete document.documentElement.dataset.cursorOn;
    root.remove();
  };
}
