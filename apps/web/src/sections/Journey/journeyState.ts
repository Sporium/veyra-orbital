/**
 * journeyState(p): the one pure function behind the pinned journey. Scroll progress p in 0..1
 * maps to a frame of plain numbers; the stage, the HUD, the altitude ruler and the frozen
 * reduced-motion panels all read the same frame. No DOM, no time, no randomness.
 *
 * Chapters (plan storyboard): 01 Launch 0-.25, 02 Orbit .25-.5, 03 Station .5-.75, 04 Return .75-1.
 * Positions are fractions of the stage (x of width, y of height), so layout code only scales them.
 */
import { clamp, lerp } from '../../lib/motion';

export const CHAPTER_COUNT = 4;
export const CHAPTER_EDGES = [0, 0.25, 0.5, 0.75, 1] as const;
/** Kármán line crossing and the orbit sunrise flood trigger (design-v3 §5.9). */
export const KARMAN_P = 0.22;
export const FLOOD_P = 0.32;
/** Frozen panel progress for reduced motion: one per chapter, word already filled. */
export const FROZEN_P = [0.15, 0.4, 0.65, 0.9] as const;

const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a), 0, 1);
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOut = (t: number) => 1 - (1 - t) * (1 - t) * (1 - t);
const easeIn = (t: number) => t * t * t;

/**
 * Soft pulse around a trigger point: 1 at `at`, 0 beyond +-PULSE_HALF of progress, eased. It used
 * to be a 0.006 spike (about 16 px of scroll) at 0.35 opacity, which read as a screen flash.
 */
export const PULSE_HALF = 0.02;
/** Peak opacity of the full-stage pulse overlay. */
export const PULSE_PEAK = 0.1;
const pulse = (p: number, at: number) => smooth(Math.max(0, 1 - Math.abs(p - at) / PULSE_HALF));

/** Monotone piecewise-linear interpolation through [p, value] knots. */
export function piecewise(knots: ReadonlyArray<readonly [number, number]>, p: number): number {
  const first = knots[0]!;
  if (p <= first[0]) return first[1];
  for (let i = 1; i < knots.length; i++) {
    const [p1, v1] = knots[i]!;
    const [p0, v0] = knots[i - 1]!;
    if (p <= p1) return lerp(v0, v1, (p - p0) / (p1 - p0));
  }
  return knots[knots.length - 1]![1];
}

const ALT = [
  [0, 0],
  [KARMAN_P, 100],
  [0.25, 128],
  [0.5, 408],
  [0.75, 408],
  [0.8, 120],
  [0.86, 40],
  [0.92, 9],
  [1, 0],
] as const;
const VEL = [
  [0, 0],
  [0.25, 5.6],
  [0.4, 7.66],
  [0.75, 7.66],
  [0.82, 3.2],
  [0.9, 0.4],
  [1, 0],
] as const;
/** Mission clock seconds. The stay at the station runs fast between docking and undocking. */
const CLOCK = [
  [0, 0],
  [0.25, 540],
  [0.5, 5400],
  [0.68, 93600],
  [0.75, 604800],
  [1, 607800],
] as const;

export interface JourneyFrame {
  p: number;
  chapter: 0 | 1 | 2 | 3;
  /** 0..1 inside the active chapter. */
  chapterP: number;
  alt: number;
  vel: number;
  /** Mission elapsed seconds. */
  t: number;
  sky: { dusk: number; space: number; day: number; night: number };
  stars: number;
  /** Planet dome: base line (fraction of stage height) and curvature 0 flat .. 1 limb. */
  planet: { y: number; curve: number };
  sun: number;
  spaceport: { y: number; opacity: number };
  capsule: { x: number; y: number; rot: number; scale: number; exhaust: number };
  station: { x: number; opacity: number };
  dock: { reticle: number; close: number; flash: number; docked: number };
  reentry: { heat: number; chute: number };
  karman: { y: number; opacity: number; flash: number };
  /** Per chapter: opacity and vertical shift (px) of the copy block. */
  copy: Array<{ opacity: number; y: number }>;
  /** Per chapter poster word: fill 0..1 (outline to fill) and wght 200..420. */
  word: Array<{ fill: number; wght: number }>;
  /** Photo plate push: 1.08 at chapter start easing to 1. */
  plateScale: number;
}

export function chapterOf(p: number): 0 | 1 | 2 | 3 {
  return Math.min(3, Math.max(0, Math.floor(clamp(p, 0, 1) * CHAPTER_COUNT))) as 0 | 1 | 2 | 3;
}

export function journeyState(pIn: number): JourneyFrame {
  const p = clamp(pIn, 0, 1);
  const chapter = chapterOf(p);
  const chapterP = p >= 1 ? 1 : (p - (CHAPTER_EDGES[chapter] as number)) * CHAPTER_COUNT;

  // Sky: dusk fades into space across launch, day takes over for the station, night for return.
  const dusk = 1 - smooth(seg(p, 0.04, 0.24));
  const day = smooth(seg(p, 0.5, 0.56)) * (1 - smooth(seg(p, 0.72, 0.78)));
  const night = smooth(seg(p, 0.72, 0.78));
  const space = (1 - dusk) * (1 - day) * (1 - night);

  // Planet: flat horizon on the pad sinks away, then the limb rises as a curve in orbit,
  // and flattens again for the return.
  const launchSink = easeIn(seg(p, 0.02, 0.22));
  const orbitRise = easeOut(seg(p, 0.22, 0.34));
  const returnFlat = smooth(seg(p, 0.78, 0.95));
  const planetY = p < 0.22 ? lerp(0.8, 1.12, launchSink) : lerp(1.12, 0.74, orbitRise);
  const planetYFinal = p < 0.75 ? planetY : lerp(planetY, 0.62, returnFlat);
  const curve = p < 0.78 ? orbitRise : lerp(1, 0.04, returnFlat);

  // Capsule: lifts off (ease-in), gravity turn, drifts left in orbit, docks, undocks, falls.
  const lift = easeOut(seg(p, 0.03, 0.2));
  let cx = 0.66;
  let cy = lerp(0.8, 0.46, lift);
  let rot = lerp(0, 8, smooth(seg(p, 0.1, 0.25)));
  let scale = 1;
  if (p > 0.25) {
    const o = smooth(seg(p, 0.25, 0.5));
    cx = lerp(0.66, 0.3, o);
    cy = lerp(0.46, 0.34, o);
    rot = lerp(8, 90, o);
    scale = lerp(1, 0.8, o);
  }
  if (p > 0.5) {
    const a = easeOut(seg(p, 0.5, 0.7));
    cx = lerp(0.3, 0.5, a);
    cy = 0.34;
    rot = 90;
    scale = 0.8;
  }
  if (p > 0.75) {
    const u = seg(p, 0.75, 0.86);
    const fall = seg(p, 0.78, 1);
    cx = lerp(0.5, 0.58, smooth(u));
    cy = lerp(0.34, 0.3, smooth(u)) + easeIn(fall) * 0.34;
    rot = lerp(90, 0, smooth(seg(p, 0.75, 0.82)));
    scale = lerp(0.8, 1, smooth(u));
  }
  const exhaust = (1 - seg(p, 0.2, 0.26)) * smooth(seg(p, 0.03, 0.08));

  // Station slides in from the right during chapter 3 and stays for the return start.
  const stationIn = easeOut(seg(p, 0.5, 0.64));
  const stationOut = smooth(seg(p, 0.74, 0.78));
  const station = {
    x: lerp(0.7, 0, stationIn) + stationOut * 0.25,
    opacity: stationIn * (1 - stationOut),
  };

  const docked = p >= 0.7 ? 1 : 0;
  const dock = {
    reticle: smooth(seg(p, 0.58, 0.63)) * (1 - smooth(seg(p, 0.72, 0.75))),
    close: easeOut(seg(p, 0.6, 0.7)),
    flash: pulse(p, 0.7),
    docked,
  };

  const reentry = {
    heat: smooth(seg(p, 0.79, 0.83)) * (1 - smooth(seg(p, 0.86, 0.9))),
    chute: smooth(seg(p, 0.9, 0.93)),
  };

  const kY = 0.46 + (p - KARMAN_P) * 7.5;
  const karman = {
    y: kY,
    opacity: kY > -0.05 && kY < 1.05 ? 1 : 0,
    flash: pulse(p, KARMAN_P),
  };

  const copy = [0, 1, 2, 3].map((i) => {
    const a = CHAPTER_EDGES[i] as number;
    const b = CHAPTER_EDGES[i + 1] as number;
    const fin = i === 0 ? 1 : smooth(seg(p, a, a + 0.025));
    const fout = i === 3 ? 1 : 1 - smooth(seg(p, b - 0.025, b));
    return { opacity: Math.min(fin, fout), y: (1 - fin) * 16 - (1 - fout) * 16 };
  });

  const word = [0, 1, 2, 3].map((i) => {
    const local = chapter === i ? chapterP : i < chapter ? 1 : 0;
    const fill = smooth(clamp(local / 0.6, 0, 1));
    return { fill, wght: lerp(200, 420, fill) };
  });

  return {
    p,
    chapter,
    chapterP,
    alt: piecewise(ALT, p),
    vel: piecewise(VEL, p),
    t: piecewise(CLOCK, p),
    sky: { dusk, space, day, night },
    stars: smooth(seg(p, 0.12, 0.36)) * (1 - day * 0.9) * (1 - night * 0.4),
    planet: { y: planetYFinal, curve },
    sun: smooth(seg(p, 0.26, 0.34)) * (1 - smooth(seg(p, 0.42, 0.55))),
    spaceport: { y: easeIn(seg(p, 0.02, 0.18)) * 1.2, opacity: 1 - smooth(seg(p, 0.14, 0.2)) },
    capsule: { x: cx, y: cy, rot, scale, exhaust },
    station,
    dock,
    reentry,
    karman,
    copy,
    word,
    plateScale: lerp(1.08, 1, easeOut(chapterP)),
  };
}

/** `T+ 00:08:59`, hours grow past two digits for the week-long stay. */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `T+ ${pad(h)}:${pad(m)}:${pad(s % 60)}`;
}
