/**
 * The one frame loop. Every per-frame effect (cursor, magnetic, marquee, ruler readout, scramble,
 * Lenis, frame watchdog) subscribes here instead of calling requestAnimationFrame, so there is a
 * single rAF per frame. design-v3 §9.2.
 *
 * Until GSAP is loaded the hub runs its own rAF. When lib/gsap.ts loads (it calls `adoptGsap`),
 * the hub moves onto gsap.ticker, the same loop ScrollTrigger runs on, and stops its own rAF. So
 * at most one loop runs at any time, and GSAP core stays out of the critical bundle.
 *
 * The hub only runs while it has subscribers, so an idle page costs nothing. The only other
 * allowed rAF in the app is R3F's own loop.
 */

/** timeMs: ticker clock in ms. dtMs: ms since the previous tick (not lag-smoothed). */
export type TickFn = (timeMs: number, dtMs: number) => void;

/** The slice of gsap.ticker the hub needs. */
export interface GsapTickerLike {
  add(fn: (timeSec: number, dtMs: number) => void): unknown;
  remove(fn: (timeSec: number, dtMs: number) => void): unknown;
  lagSmoothing(threshold: number): unknown;
}

interface Sub {
  fn: TickFn;
  priority: number;
}

let subs: Sub[] = [];
let gsapTicker: GsapTickerLike | null = null;
let attachedToGsap = false;
let rafId = 0;
let last = 0;
let warned = false;

function hub(timeSec: number, dtMs: number) {
  // Iterate a snapshot so a subscriber may unsubscribe itself while the frame runs.
  const frame = subs;
  for (let i = 0; i < frame.length; i++) {
    try {
      frame[i]?.fn(timeSec * 1000, dtMs);
    } catch (err) {
      // One throwing subscriber must not abort the frame for the others. Log once.
      if (!warned) {
        warned = true;
        console.error('[ticker] subscriber threw', err);
      }
    }
  }
}

function rafLoop(now: number) {
  const dt = last ? now - last : 16.7;
  last = now;
  hub(now / 1000, dt);
  rafId = requestAnimationFrame(rafLoop);
}

function start() {
  if (gsapTicker) {
    if (attachedToGsap) return;
    attachedToGsap = true;
    // Never let GSAP "catch up" after a stalled frame: Lenis and the cursor want real time.
    gsapTicker.lagSmoothing(0);
    gsapTicker.add(hub);
  } else if (!rafId) {
    last = 0;
    rafId = requestAnimationFrame(rafLoop);
  }
}

function stop() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  if (attachedToGsap) {
    attachedToGsap = false;
    gsapTicker?.remove(hub);
  }
}

export const ticker = {
  /**
   * Subscribe. Lower priority runs first (Lenis uses -1 so scroll position is settled before
   * anything reads it). Returns the unsubscribe function.
   */
  add(fn: TickFn, priority = 0): () => void {
    const sub: Sub = { fn, priority };
    subs = [...subs, sub].sort((a, b) => a.priority - b.priority);
    start();
    return () => {
      subs = subs.filter((s) => s !== sub);
      if (subs.length === 0) stop();
    };
  },

  /** Called by lib/gsap.ts once GSAP is loaded: move the hub onto gsap.ticker. */
  adoptGsap(t: GsapTickerLike) {
    gsapTicker = t;
    if (subs.length === 0) return;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    start();
  },

  get size() {
    return subs.length;
  },
};
