/** Pure maths for the price count-up (quint-out, the --ease-settle family). */
export const easeSettle = (t: number): number => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 5);

/** Integer value shown `elapsedMs` into a `durationMs` count from 0 to `to`. Always ends exactly on `to`. */
export function countUpValue(to: number, elapsedMs: number, durationMs: number): number {
  if (elapsedMs >= durationMs) return to;
  return Math.floor(to * easeSettle(elapsedMs / durationMs));
}

/** `3800000` -> `3,800,000`. */
export const group = (n: number): string => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
