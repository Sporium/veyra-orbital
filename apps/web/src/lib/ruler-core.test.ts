import { describe, expect, it } from 'vitest';
import { rulerAltitude, rulerPosition, type Anchor } from './ruler-core';

// viewport 900: journey 3600 tall scrubs over 2700; station follows.
const anchors: Anchor[] = [
  { id: 'hero', top: 0, height: 900 },
  { id: 'journey', top: 1800, height: 3600 },
  { id: 'station', top: 5400, height: 1800 },
  { id: 'earth', top: 7200, height: 900 },
  { id: 'missions', top: 8100, height: 1500 },
];
const MAX = 10000;

describe('rulerAltitude', () => {
  it('is 0 over the hero and at the start of the journey', () => {
    expect(rulerAltitude(0, anchors, MAX, 900)).toBe(0);
    expect(rulerAltitude(1800, anchors, MAX, 900)).toBe(0);
  });
  it('follows journeyState inside the journey (408 km at the station chapter)', () => {
    const mid = 1800 + (3600 - 900) * 0.6;
    expect(rulerAltitude(mid, anchors, MAX, 900)).toBeCloseTo(408, 0);
  });
  it('splashes down at 0 and returns to orbit through the station section', () => {
    expect(rulerAltitude(1800 + 2700, anchors, MAX, 900)).toBeCloseTo(0, 0);
    expect(rulerAltitude(7000, anchors, MAX, 900)).toBeCloseTo(408, 0);
  });
  it('descends to 0 by the end of the page', () => {
    expect(rulerAltitude(MAX, anchors, MAX, 900)).toBeCloseTo(0, 0);
    expect(rulerAltitude(9000, anchors, MAX, 900)).toBeLessThan(408);
  });
  it('falls back to a plain climb without a journey anchor', () => {
    expect(rulerAltitude(5000, [], 10000)).toBeCloseTo(204, 0);
  });
});

describe('rulerPosition', () => {
  it('clamps to 0..1', () => {
    expect(rulerPosition(5000, 10000)).toBe(0.5);
    expect(rulerPosition(-5, 10000)).toBe(0);
    expect(rulerPosition(20000, 10000)).toBe(1);
  });
});
