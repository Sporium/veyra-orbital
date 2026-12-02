/**
 * Glyph scramble (design-v3 §5.4). Mono text only, so widths never shift. On pointerenter or
 * keyboard focus of a [data-scramble] element its characters cycle through hex-ish glyphs and
 * resolve left to right (30 ms apart, 320 ms in total). Runs once per hover, on the shared ticker.
 *
 * The accessible name never changes: the element gets an aria-label with the final text before
 * the first scramble, so a screen reader (or a hover mid-scramble) always reads the real word.
 */
import { ticker } from './ticker';

export const SCRAMBLE_CHARS = '0123456789ABCDEF·/';
const TOTAL_MS = 320;
const MAX_STAGGER = 30;
const LEAD_MS = 100;

/**
 * Pure: the text at `elapsed` ms. Characters left of the resolve front show the final glyph,
 * the rest a random one from the set. Whitespace and punctuation outside the set never scramble.
 */
export function scrambleFrame(final: string, elapsed: number, rand: () => number): string {
  const n = final.length;
  const stagger = Math.min(MAX_STAGGER, (TOTAL_MS - LEAD_MS) / Math.max(n, 1));
  let out = '';
  for (let i = 0; i < n; i++) {
    const ch = final[i] as string;
    const resolved = elapsed >= LEAD_MS + i * stagger;
    out +=
      resolved || ch === ' '
        ? ch
        : (SCRAMBLE_CHARS[Math.floor(rand() * SCRAMBLE_CHARS.length)] as string);
  }
  return out;
}

export const scrambleDuration = (text: string): number =>
  LEAD_MS + Math.min(MAX_STAGGER, (TOTAL_MS - LEAD_MS) / Math.max(text.length, 1)) * text.length;

/** Write through the existing text node so React's reference to it stays valid. */
function write(el: HTMLElement, text: string) {
  const node = el.firstChild;
  if (node && node.nodeType === Node.TEXT_NODE) node.nodeValue = text;
  else el.textContent = text;
}

export function mountScramble(): () => void {
  const running = new Map<HTMLElement, { final: string; start: number }>();
  let off: (() => void) | null = null;

  const tick = (t: number) => {
    for (const [el, job] of running) {
      if (!job.start) job.start = t;
      const elapsed = t - job.start;
      if (elapsed >= scrambleDuration(job.final)) {
        write(el, job.final);
        running.delete(el);
      } else {
        write(el, scrambleFrame(job.final, elapsed, Math.random));
      }
    }
    if (running.size === 0) {
      off?.();
      off = null;
    }
  };

  const begin = (el: HTMLElement) => {
    if (running.has(el)) return;
    const final = el.textContent ?? '';
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', final.trim());
    running.set(el, { final, start: 0 });
    off ??= ticker.add(tick, 8);
  };

  const target = (e: Event): HTMLElement | null =>
    (e.target as Element | null)?.closest<HTMLElement>('[data-scramble]') ?? null;
  const onOver = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const el = target(e);
    // pointerover bubbles from children: only start when entering from outside the element.
    if (el && !el.contains(e.relatedTarget as Node | null)) begin(el);
  };
  const onFocus = (e: FocusEvent) => {
    const el = target(e);
    if (el?.matches(':focus-visible')) begin(el);
  };

  document.addEventListener('pointerover', onOver, { passive: true });
  document.addEventListener('focusin', onFocus);
  return () => {
    off?.();
    document.removeEventListener('pointerover', onOver);
    document.removeEventListener('focusin', onFocus);
    for (const [el, job] of running) write(el, job.final);
    running.clear();
  };
}
