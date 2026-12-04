import { scrollToTarget } from './scroll';

/** LazySection listens for this and mounts immediately, so anchors below the fold exist. */
export const MOUNT_SECTIONS_EVENT = 'veyra:mount-sections';

/**
 * Scroll to `#id`, waiting (rAF poll, capped) for lazy sections to mount it. Returns a cancel fn.
 * Used for deep links (`/#faq`) and for section links followed from other routes.
 */
export function seekAnchor(id: string, capMs = 3000): () => void {
  let raf = 0;
  let timer = 0;
  let cancelled = false;
  const start = performance.now();
  const find = () => document.getElementById(id);
  const go = (el: HTMLElement) => {
    scrollToTarget(el);
    // Reserved heights are close to final, but a late chunk can still shift layout: settle once.
    timer = window.setTimeout(() => {
      if (!cancelled && Math.abs(el.getBoundingClientRect().top) > 8) {
        scrollToTarget(el, { immediate: true });
      }
    }, 1800);
  };
  const first = find();
  if (first) {
    go(first);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }
  window.dispatchEvent(new Event(MOUNT_SECTIONS_EVENT));
  const tick = () => {
    if (cancelled) return;
    const el = find();
    if (el) return go(el);
    if (performance.now() - start < capMs) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    cancelled = true;
    cancelAnimationFrame(raf);
    window.clearTimeout(timer);
  };
}
