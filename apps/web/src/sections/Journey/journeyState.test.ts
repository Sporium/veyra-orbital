import { describe, expect, it } from 'vitest';
import {
  CHAPTER_EDGES,
  FROZEN_P,
  KARMAN_P,
  chapterOf,
  formatClock,
  journeyState,
  piecewise,
  PULSE_HALF,
  PULSE_PEAK,
} from './journeyState';
import { capsuleLayout } from './journeyApply';

const steps = Array.from({ length: 401 }, (_, i) => i / 400);

describe('chapters', () => {
  it('maps the boundaries to the right chapter', () => {
    expect(chapterOf(0)).toBe(0);
    expect(chapterOf(0.2499)).toBe(0);
    expect(chapterOf(0.25)).toBe(1);
    expect(chapterOf(0.5)).toBe(2);
    expect(chapterOf(0.75)).toBe(3);
    expect(chapterOf(1)).toBe(3);
  });
  it('clamps out-of-range progress', () => {
    expect(journeyState(-1).p).toBe(0);
    expect(journeyState(2).p).toBe(1);
  });
  it('reports chapter progress 0 at an edge and 1 at the end', () => {
    expect(journeyState(0.5).chapterP).toBeCloseTo(0, 6);
    expect(journeyState(1).chapterP).toBe(1);
  });
  it('freezes each reduced-motion panel inside its own chapter with the word filled', () => {
    FROZEN_P.forEach((p, i) => {
      const f = journeyState(p);
      expect(f.chapter).toBe(i);
      expect(f.word[i]?.fill).toBe(1);
      expect(f.copy[i]?.opacity).toBe(1);
    });
  });
});

describe('telemetry', () => {
  it('altitude climbs monotonically to 408 km and only falls after the station', () => {
    let prev = -1;
    for (const p of steps.filter((x) => x <= 0.75)) {
      const a = journeyState(p).alt;
      expect(a).toBeGreaterThanOrEqual(prev);
      prev = a;
    }
    prev = Infinity;
    for (const p of steps.filter((x) => x >= 0.75)) {
      const a = journeyState(p).alt;
      expect(a).toBeLessThanOrEqual(prev);
      prev = a;
    }
    expect(journeyState(0).alt).toBe(0);
    expect(journeyState(0.5).alt).toBe(408);
    expect(journeyState(1).alt).toBe(0);
  });
  it('crosses the Karman line (100 km) at p = 0.22', () => {
    expect(journeyState(KARMAN_P).alt).toBeCloseTo(100, 6);
    expect(journeyState(KARMAN_P - 0.01).alt).toBeLessThan(100);
    expect(journeyState(KARMAN_P).karman.flash).toBe(1);
  });
  it('reaches orbital velocity 7.66 km/s in chapter 2 and holds it', () => {
    expect(journeyState(0.4).vel).toBeCloseTo(7.66, 6);
    expect(journeyState(0.6).vel).toBeCloseTo(7.66, 6);
    expect(journeyState(1).vel).toBe(0);
  });
  it('mission clock never runs backwards', () => {
    let prev = -1;
    for (const p of steps) {
      const t = journeyState(p).t;
      expect(t).toBeGreaterThanOrEqual(prev);
      prev = t;
    }
  });
  it('formats the clock with growing hours', () => {
    expect(formatClock(0)).toBe('T+ 00:00:00');
    expect(formatClock(539.6)).toBe('T+ 00:09:00');
    expect(formatClock(604800)).toBe('T+ 168:00:00');
  });
});

describe('scene values', () => {
  it('stays inside sane ranges everywhere', () => {
    for (const p of steps) {
      const f = journeyState(p);
      for (const v of [f.sky.dusk, f.sky.space, f.sky.day, f.sky.night, f.stars, f.sun]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
      for (const c of f.copy) expect(c.opacity).toBeGreaterThanOrEqual(0);
      expect(f.reentry.heat).toBeLessThanOrEqual(1);
      expect(f.plateScale).toBeGreaterThanOrEqual(1);
      expect(f.plateScale).toBeLessThanOrEqual(1.08);
    }
  });
  it('shows exactly one chapter copy block at a chapter middle', () => {
    for (let i = 0; i < 4; i++) {
      const mid = ((CHAPTER_EDGES[i] as number) + (CHAPTER_EDGES[i + 1] as number)) / 2;
      const f = journeyState(mid);
      expect(f.copy.map((c) => c.opacity)).toEqual(f.copy.map((_, j) => (j === i ? 1 : 0)));
    }
  });
  it('hands copy over at the chapter edge without ever overprinting two words', () => {
    for (const p of steps) {
      const visible = journeyState(p).copy.filter((c) => c.opacity > 0.5).length;
      expect(visible).toBeLessThanOrEqual(1);
      const sum = journeyState(p).copy.reduce((a, c) => a + c.opacity, 0);
      expect(sum).toBeLessThanOrEqual(1.0001);
    }
    expect(journeyState(0.25).copy[1]!.opacity).toBe(0);
  });
  it('word fill grows through the chapter and rests filled', () => {
    expect(journeyState(0.5).word[2]!.fill).toBe(0);
    expect(journeyState(0.56).word[2]!.fill).toBeGreaterThan(0);
    expect(journeyState(0.7).word[2]!.fill).toBe(1);
    expect(journeyState(0.9).word[2]!.fill).toBe(1);
  });
  it('re-entry heat blooms then fades, chutes open after', () => {
    expect(journeyState(0.84).reentry.heat).toBeGreaterThan(0.9);
    expect(journeyState(0.95).reentry.heat).toBe(0);
    expect(journeyState(0.95).reentry.chute).toBe(1);
    expect(journeyState(0.5).reentry.chute).toBe(0);
  });
  it('is deterministic', () => {
    expect(journeyState(0.37)).toEqual(journeyState(0.37));
  });
});

describe('piecewise', () => {
  it('interpolates and clamps at the ends', () => {
    const k = [
      [0, 0],
      [1, 10],
    ] as const;
    expect(piecewise(k, -1)).toBe(0);
    expect(piecewise(k, 0.5)).toBe(5);
    expect(piecewise(k, 2)).toBe(10);
  });
});

describe('capsule layout on mobile', () => {
  // The rotated 120x200 art reaches at most 100 art px from its centre.
  it.each([
    [320, 568],
    [375, 740],
    [390, 844],
    [430, 932],
  ])('keeps the capsule inside the stage at %ix%i for every p', (w, h) => {
    for (const p of steps) {
      const f = journeyState(p);
      const { cx, cy, cScale } = capsuleLayout(f, { w, h, mobile: true });
      expect(cx - 100 * cScale).toBeGreaterThanOrEqual(0);
      expect(cx + 100 * cScale).toBeLessThanOrEqual(w);
      expect(cy).toBeGreaterThan(0);
    }
  });
  it('keeps the falling capsule above the poster word (lower 40% of the stage)', () => {
    const { cy, cScale } = capsuleLayout(journeyState(1), { w: 375, h: 740, mobile: true });
    expect(cy + 100 * cScale).toBeLessThan(740 * 0.6);
  });
});

describe('trigger pulses (docking, Karman)', () => {
  it('never spikes: peak overlay is faint and the pulse changes slowly with scroll', () => {
    expect(PULSE_PEAK).toBeLessThanOrEqual(0.12);
    const fine = Array.from({ length: 2001 }, (_, i) => i / 2000);
    let prev = 0;
    for (const p of fine) {
      const f = journeyState(p);
      const v = Math.max(f.dock.flash, f.karman.flash) * PULSE_PEAK;
      expect(Math.abs(v - prev)).toBeLessThan(0.01); // per 0.0005 of progress
      prev = v;
    }
    expect(journeyState(0.7 + PULSE_HALF + 0.001).dock.flash).toBe(0);
  });
});
