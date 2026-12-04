import { describe, expect, it } from 'vitest';
import { clampPitch, decay, facing, shortestDelta, shouldUseFallback } from './earth-logic';
import { countPasses, stationGroundPoint } from './orbit';

const ok = { level: 'full', webgl: true, gpuTier: 2, saveData: false } as const;

describe('shouldUseFallback', () => {
  it('runs live on a capable full-motion device', () => {
    expect(shouldUseFallback(ok)).toBe(false);
    expect(shouldUseFallback({ ...ok, level: 'calm' })).toBe(false);
  });
  it('falls back for reduced motion, no webgl, weak gpu and Save-Data', () => {
    expect(shouldUseFallback({ ...ok, level: 'reduced' })).toBe(true);
    expect(shouldUseFallback({ ...ok, webgl: false })).toBe(true);
    expect(shouldUseFallback({ ...ok, gpuTier: 0 })).toBe(true);
    expect(shouldUseFallback({ ...ok, saveData: true })).toBe(true);
  });
  it('QA override only beats gpu tier, never reduced motion or missing webgl', () => {
    expect(shouldUseFallback({ ...ok, gpuTier: 0, forceLive: true })).toBe(false);
    expect(shouldUseFallback({ ...ok, level: 'reduced', forceLive: true })).toBe(true);
    expect(shouldUseFallback({ ...ok, webgl: false, forceLive: true })).toBe(true);
  });
});

describe('earth maths', () => {
  it('clamps pitch, decays inertia and takes the short way round', () => {
    expect(clampPitch(5)).toBeLessThan(1.3);
    expect(decay(1, 350)).toBeCloseTo(Math.exp(-1));
    expect(shortestDelta(3, -3)).toBeCloseTo(2 * Math.PI - 6);
    expect(facing(0, 0)).toEqual({ pitch: 0, yaw: -0 });
  });
  it('keeps the station within its inclination and passes over mid latitudes often', () => {
    for (let t = 0; t < 6000; t += 200) {
      expect(Math.abs(stationGroundPoint(t).lat)).toBeLessThanOrEqual(51.7);
    }
    expect(countPasses({ lat: 28, lon: 86 })).toBeGreaterThan(10);
    expect(countPasses({ lat: 85, lon: 0 })).toBe(0);
  });
});
