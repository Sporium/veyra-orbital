/**
 * Motion constants mirrored from styles/tokens.css (tokens.test.ts keeps them in sync).
 * Use CSS vars for CSS and these values for GSAP / Motion / canvas code.
 */

export type Bezier = readonly [x1: number, y1: number, x2: number, y2: number];

export const EASE = {
  drift: [0.16, 1, 0.3, 1],
  orbit: [0.65, 0, 0.35, 1],
  ui: [0.25, 1, 0.5, 1],
  exit: [0.4, 0, 1, 1],
  poster: [0.19, 1, 0.22, 1],
  aperture: [0.83, 0, 0.17, 1],
  settle: [0.22, 1, 0.36, 1],
} as const satisfies Record<string, Bezier>;

export type EaseName = keyof typeof EASE;

/** Milliseconds. Use `sec(DUR.ui)` for GSAP, which wants seconds. */
export const DUR = {
  micro: 120,
  ui: 220,
  reveal: 700,
  scene: 1200,
  hero: 2400,
} as const;

export type DurName = keyof typeof DUR;

export const sec = (ms: number): number => ms / 1000;

/** The CSS string for an easing, for inline styles and Web Animations. */
export const cssEase = (name: EaseName): string => `cubic-bezier(${EASE[name].join(', ')})`;

/**
 * A cubic-bezier easing as a plain function (t in 0..1 -> eased value), the form gsap.to() and
 * lerp helpers accept, so no CustomEase plugin bytes are needed.
 */
export function bezier([x1, y1, x2, y2]: Bezier): (t: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (s: number) => ((ax * s + bx) * s + cx) * s;
  const sampleY = (s: number) => ((ay * s + by) * s + cy) * s;
  const slopeX = (s: number) => (3 * ax * s + 2 * bx) * s + cx;

  const solve = (x: number): number => {
    let s = x;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(s) - x;
      if (Math.abs(err) < 1e-6) return s;
      const d = slopeX(s);
      if (Math.abs(d) < 1e-6) break;
      s -= err / d;
    }
    // Bisection fallback for flat slopes.
    let lo = 0;
    let hi = 1;
    s = x;
    while (lo < hi) {
      const v = sampleX(s);
      if (Math.abs(v - x) < 1e-6) return s;
      if (x > v) lo = s;
      else hi = s;
      s = (hi - lo) / 2 + lo;
      if (hi - lo < 1e-7) break;
    }
    return s;
  };

  return (t) => (t <= 0 ? 0 : t >= 1 ? 1 : sampleY(solve(t)));
}

/** Ready-made easing functions for GSAP: `gsap.to(el, { ease: ease.drift })`. */
export const ease = Object.fromEntries(
  (Object.keys(EASE) as EaseName[]).map((k) => [k, bezier(EASE[k])]),
) as Record<EaseName, (t: number) => number>;

/** Frame-rate independent exponential smoothing factor: 1 - exp(-dt / tau). Times in ms. */
export const damp = (dtMs: number, tauMs: number): number => 1 - Math.exp(-dtMs / tauMs);

export const clamp = (v: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
