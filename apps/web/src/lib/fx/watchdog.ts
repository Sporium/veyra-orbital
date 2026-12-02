/**
 * Frame watchdog (design-v3 §9.1). During the first N frames of a heavy scene (journey scrub,
 * Earth drag) it samples frame deltas; if p95 is over the limit it downgrades the motion level to
 * calm for the session. It never upgrades.
 *
 * `createFrameWatchdog` is pure so it can be tested. `watchFrames` wires it to the shared ticker.
 */
import { downgradeMotion } from '../motion-level';
import { ticker } from './ticker';

export interface WatchdogOptions {
  frames?: number;
  p95Ms?: number;
}

export type WatchdogVerdict = 'collecting' | 'ok' | 'downgrade';

export function createFrameWatchdog({ frames = 120, p95Ms = 24 }: WatchdogOptions = {}) {
  const samples: number[] = [];
  let done: WatchdogVerdict | null = null;
  return {
    sample(dtMs: number): WatchdogVerdict {
      if (done) return done;
      // The first frames after a scene mounts include layout and decode cost: skip 2.
      if (dtMs > 0) samples.push(dtMs);
      if (samples.length < frames + 2) return 'collecting';
      const sorted = samples.slice(2).sort((a, b) => a - b);
      const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 0;
      return (done = p95 > p95Ms ? 'downgrade' : 'ok');
    },
  };
}

/** Starts sampling; returns a stop function. Safe to call again for a second scene. */
export function watchFrames(label: string, opts?: WatchdogOptions): () => void {
  const wd = createFrameWatchdog(opts);
  let off: (() => void) | null = null;
  off = ticker.add((_t, dt) => {
    const v = wd.sample(dt);
    if (v === 'collecting') return;
    if (v === 'downgrade') downgradeMotion('calm', `frame watchdog: ${label}`);
    off?.();
  });
  return () => off?.();
}
