/** Pure decisions and maths for the Earth section (tested without WebGL). */
import type { MotionLevel } from '../../lib/motion-level';

export interface FallbackInput {
  level: MotionLevel;
  webgl: boolean;
  gpuTier: 0 | 1 | 2;
  saveData: boolean;
  /** QA override: `?earth=live`. */
  forceLive?: boolean;
}

/** Static image instead of the live scene. */
export function shouldUseFallback(i: FallbackInput): boolean {
  if (i.level === 'reduced') return true;
  if (!i.webgl) return true;
  if (i.forceLive) return false;
  return i.gpuTier < 1 || i.saveData;
}

/** Globe rotation (radians) that brings lat/lon (degrees) to face the camera. Euler XYZ: (lat, -lon). */
export function facing(lat: number, lon: number): { pitch: number; yaw: number } {
  return { pitch: (lat * Math.PI) / 180, yaw: (-lon * Math.PI) / 180 };
}

export const PITCH_LIMIT = 1.25;
export const clampPitch = (p: number) => Math.min(PITCH_LIMIT, Math.max(-PITCH_LIMIT, p));

/** Angular velocity after `dtMs` of inertia decay: w *= exp(-dt / 350 ms). */
export const decay = (w: number, dtMs: number) => w * Math.exp(-dtMs / 350);

/** Shortest signed angle from a to b. */
export function shortestDelta(a: number, b: number): number {
  const d = (b - a) % (2 * Math.PI);
  return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d;
}

export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
