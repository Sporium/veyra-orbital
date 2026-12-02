/**
 * The one frame loop. Every per-frame effect (cursor, magnetic, marquee, ruler readout, scramble,
 * Lenis, frame watchdog) subscribes here instead of calling requestAnimationFrame, so there is a
 * single rAF per frame: gsap.ticker, the same one ScrollTrigger runs on. design-v3 §9.2.
 *
 * The hub registers with gsap.ticker only while it has subscribers, so an idle page costs nothing.
 * The only other allowed rAF in the app is R3F's own loop.
 */
import { gsap } from 'gsap';

/** timeMs: ticker clock in ms. dtMs: ms since the previous tick (not lag-smoothed). */
export type TickFn = (timeMs: number, dtMs: number) => void;

interface Sub {
  fn: TickFn;
  priority: number;
}

let subs: Sub[] = [];
let attached = false;

function hub(timeSec: number, dtMs: number) {
  // Copy so a subscriber may unsubscribe itself while the frame runs.
  const frame = subs;
  for (let i = 0; i < frame.length; i++) frame[i]?.fn(timeSec * 1000, dtMs);
}

function attach() {
  if (attached) return;
  attached = true;
  // Never let GSAP "catch up" after a stalled frame: Lenis and the cursor want real time.
  gsap.ticker.lagSmoothing(0);
  gsap.ticker.add(hub);
}

function detach() {
  if (!attached) return;
  attached = false;
  gsap.ticker.remove(hub);
}

export const ticker = {
  /**
   * Subscribe. Lower priority runs first (Lenis uses -1 so scroll position is settled before
   * anything reads it). Returns the unsubscribe function.
   */
  add(fn: TickFn, priority = 0): () => void {
    const sub: Sub = { fn, priority };
    subs = [...subs, sub].sort((a, b) => a.priority - b.priority);
    attach();
    return () => {
      subs = subs.filter((s) => s !== sub);
      if (subs.length === 0) detach();
    };
  },
  get size() {
    return subs.length;
  },
};
