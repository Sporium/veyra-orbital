/**
 * Pure maths for the altitude ruler (design-v3 §5.8). The ruler reads as the journey's altitude
 * profile, not as a page percentage: 0 km at the top, the journey section follows
 * journeyState(p).alt exactly, the station and Earth sit at 408 km, and the page descends to 0 at
 * the footer.
 */
import { SITE } from '../content/site';
import { clamp, lerp } from './motion';
import { journeyState } from '../sections/Journey/journeyState';

export interface Anchor {
  id: string;
  /** Document offset of the section top, px. */
  top: number;
  height: number;
}

const ORBIT = SITE.altitudeKm;

/** Altitude in km at scroll offset y. `max` is the maximum scrollY (document height - viewport). */
export function rulerAltitude(
  y: number,
  anchors: readonly Anchor[],
  max: number,
  viewportH = typeof window === 'undefined' ? 900 : window.innerHeight,
): number {
  const journey = anchors.find((a) => a.id === 'journey');
  if (journey) {
    // The sticky stage scrubs over the section height minus one viewport.
    const span = Math.max(1, journey.height - viewportH);
    if (y <= journey.top) return 0;
    if (y <= journey.top + span) return journeyState((y - journey.top) / span).alt;
    // After the splashdown the station section lifts the needle back to orbit over its first 30%.
    const station = anchors.find((a) => a.id === 'station');
    const from = journey.top + span;
    const to = station ? station.top + station.height * 0.3 : from + 800;
    const up = clamp((y - from) / Math.max(1, to - from), 0, 1);
    const earth = anchors.find((a) => a.id === 'earth');
    const missions = anchors.find((a) => a.id === 'missions');
    const startDescent = missions ? missions.top : earth ? earth.top + earth.height : max * 0.8;
    if (y < startDescent) return lerp(0, ORBIT, up);
    return lerp(ORBIT, 0, clamp((y - startDescent) / Math.max(1, max - startDescent), 0, 1));
  }
  return lerp(0, ORBIT, clamp(y / Math.max(1, max), 0, 1));
}

/** Position of a section top along the ruler, 0..1. */
export const rulerPosition = (top: number, max: number): number =>
  clamp(top / Math.max(1, max), 0, 1);
