/**
 * Writes a JourneyFrame onto a JourneyArt root: transforms and opacity only. No GSAP, no React,
 * so frozen reduced-motion panels and the live scrub share it. Element lookups are cached per root.
 */
import { CHAPTER_EDGES, journeyState, type JourneyFrame } from './journeyState';

export interface StageSize {
  w: number;
  h: number;
  mobile: boolean;
}

type Els = Record<string, HTMLElement>;
const cache = new WeakMap<HTMLElement, Els>();

function els(root: HTMLElement): Els {
  let e = cache.get(root);
  if (!e) {
    e = {};
    root.querySelectorAll<HTMLElement>('[data-j]').forEach((n) => {
      e![n.dataset.j as string] = n;
    });
    cache.set(root, e);
  }
  return e;
}

const px = (n: number) => Math.round(n * 100) / 100;
const op = (n: number) => String(Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000);

/**
 * The fade is applied to the photo itself (base 0.6), never to the wrapper: an opacity on the
 * wrapper around an image that has its own opacity forces an offscreen pass per plate, which on a
 * 2x display is one more full-viewport texture each.
 */
const PLATE_BASE_OPACITY = 0.6;
/** Invisible but still painted, so the browser decodes and uploads the photo before it is needed. */
const PLATE_MIN_OPACITY = 0.004;
function setPlateOpacity(pl: HTMLElement, t: number): void {
  const img = pl.querySelector('img');
  if (img) img.style.opacity = op(Math.max(PLATE_MIN_OPACITY, t * PLATE_BASE_OPACITY));
}

/** Static plate state: plates up to the chapter are shown, later ones fully faded out. */
export function applyPlateStates(root: HTMLElement, chapter: number): void {
  root.querySelectorAll<HTMLElement>('[data-j-plate]').forEach((pl) => {
    setPlateOpacity(pl, Number(pl.dataset.jPlate) <= chapter ? 1 : 0);
  });
}

/** Plates dissolve over this much progress after their chapter edge, tied to the scroll. */
const PLATE_FADE = 0.06;

/**
 * Live plate state: each plate after the first dissolves in by scroll progress, on the same clock
 * as the sky and star fades. Time-based triggers piled a bright plate on top of those fades and
 * read as a screen flash.
 */
export function applyPlateScrub(root: HTMLElement, p: number): void {
  root.querySelectorAll<HTMLElement>('[data-j-plate]').forEach((pl) => {
    const i = Number(pl.dataset.jPlate);
    const t =
      i === 0 ? 1 : Math.min(1, Math.max(0, (p - (CHAPTER_EDGES[i] as number)) / PLATE_FADE));
    setPlateOpacity(pl, t * t * (3 - 2 * t));
  });
}

/**
 * Capsule centre (stage px) and scale. On mobile the path is narrowed and compressed upward (the
 * copy owns the lower third) and the centre is clamped so the rotated 120x200 art (up to 100 art
 * px from its centre) stays inside the stage.
 */
export function capsuleLayout(f: JourneyFrame, { w, h, mobile }: StageSize) {
  const cScale = (mobile ? 0.7 : 1) * f.capsule.scale * Math.min(1, h / 800);
  const reach = 100 * cScale + 12;
  const cx0 = (mobile ? 0.5 + (f.capsule.x - 0.5) * 0.55 : f.capsule.x) * w;
  const cx = mobile ? Math.min(w - reach, Math.max(reach, cx0)) : cx0;
  const cy = (mobile ? 0.06 + f.capsule.y * 0.6 : f.capsule.y) * h;
  return { cx, cy, cScale, reach };
}

export function applyFrame(
  root: HTMLElement,
  f: JourneyFrame,
  size: StageSize,
  opts: { staticPlates?: boolean } = {},
): void {
  const e = els(root);
  const { w, h, mobile } = size;
  const set = (k: string, opacity?: number, transform?: string) => {
    const n = e[k];
    if (!n) return;
    if (opacity !== undefined) n.style.opacity = op(opacity);
    if (transform !== undefined) n.style.transform = transform;
  };

  if (opts.staticPlates) applyPlateStates(root, f.chapter);
  else applyPlateScrub(root, f.p);
  // The plates are deliberately static: a per-frame scale/translate on a full-bleed photo makes
  // Chrome re-raster it every frame, and on a 2x display that produced black frames (confirmed by
  // switching the plates off with ?diag=noplates). Only their opacity moves.
  set('sky-dusk', f.sky.dusk);
  set('sky-space', f.sky.space);
  set('sky-day', f.sky.day);
  set('sky-night', f.sky.night);
  // Stars drift at 0.15x of the capsule's climb.
  set('stars', f.stars, `translate3d(0,${px(-f.p * h * 0.15)}px,0)`);

  const baseY = f.planet.y * h;
  const sag = 0.02 + 0.98 * f.planet.curve;
  set('planet', undefined, `translate3d(0,${px(baseY)}px,0)`);
  set('dome', undefined, `scaleY(${sag.toFixed(4)})`);
  set('sun', f.sun, `translate3d(${px(-w * 0.1)}px,${px(baseY - h * 0.2)}px,0)`);

  set('karman', f.karman.opacity, `translate3d(0,${px(f.karman.y * h)}px,0)`);
  set('spaceport', f.spaceport.opacity, `translate3d(0,${px(f.spaceport.y * h)}px,0)`);

  const cap = capsuleLayout(f, size);
  const { cScale } = cap;
  // Station: 1000x260 art scaled to 0.9 of the stage width on desktop, 1.6x on mobile (cropped).
  const sScale = (w * (mobile ? 1.3 : 0.72)) / 1000;
  // The docking port (x = 690 in the art) sits just ahead of the capsule's final position.
  const dockX = mobile ? Math.min(w - cap.reach, Math.max(cap.reach, w * 0.42)) : w * 0.5;
  const sx = dockX + 90 * sScale - 690 * sScale + f.station.x * w;
  // The station axis (y = 130 in the art) lines up with the capsule's docked height.
  const sy = capsuleLayout(journeyState(0.6), size).cy - 130 * sScale;
  set(
    'station',
    f.station.opacity,
    `translate3d(${px(sx)}px,${px(sy)}px,0) scale(${sScale.toFixed(4)})`,
  );
  set(
    'reticle',
    f.dock.reticle,
    `translate3d(0,0,0) scale(${(1 + (1 - f.dock.close) * 1.8).toFixed(3)})`,
  );

  set(
    'capsule',
    undefined,
    `translate3d(${px(cap.cx - 60)}px,${px(cap.cy - 100)}px,0) rotate(${f.capsule.rot.toFixed(2)}deg) scale(${cScale.toFixed(3)})`,
  );
  const chute = f.reentry.chute;
  set('ship', 1 - chute * 0.0, undefined);
  set(
    'exhaust',
    f.capsule.exhaust,
    `translate3d(-50%,0,0) scaleY(${(0.6 + f.capsule.exhaust * 0.7).toFixed(3)})`,
  );
  set('plasma', f.reentry.heat, undefined);
  set('chutes', chute, `translate3d(-50%,${px((1 - chute) * 20)}px,0)`);
  // No full-stage flash pulses: even softened, they read as the screen blinking while scrolling.
  set('flash', 0);
}
