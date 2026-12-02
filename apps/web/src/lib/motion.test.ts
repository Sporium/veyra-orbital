import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DUR, EASE, bezier, cssEase, damp, ease } from './motion';

// Vitest runs with the package root as cwd. (CSS imports are stubbed out in tests, so read the file.)
const tokens = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');

describe('motion constants mirror tokens.css', () => {
  it.each(Object.entries(EASE))('ease %s', (name, curve) => {
    expect(tokens).toContain(`--ease-${name}: cubic-bezier(${curve.join(', ')});`);
  });
  it.each(Object.entries(DUR))('duration %s', (name, ms) => {
    expect(tokens).toContain(`--dur-${name}: ${ms}ms;`);
  });
  it('cssEase renders the same string as the token', () => {
    expect(tokens).toContain(`--ease-drift: ${cssEase('drift')};`);
  });
});

describe('bezier', () => {
  it('pins the endpoints and stays monotonic for expo-out', () => {
    const f = ease.drift;
    expect(f(0)).toBe(0);
    expect(f(1)).toBe(1);
    let prev = 0;
    for (let i = 1; i <= 20; i++) {
      const v = f(i / 20);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
  });
  it('front-loads an out curve and back-loads an in curve', () => {
    expect(ease.drift(0.2)).toBeGreaterThan(0.5);
    expect(ease.exit(0.2)).toBeLessThan(0.2);
  });
  it('is the identity for a linear curve', () => {
    expect(bezier([0, 0, 1, 1])(0.37)).toBeCloseTo(0.37, 4);
  });
});

describe('damp', () => {
  it('is frame-rate independent: two half steps equal one full step', () => {
    const once = damp(32, 70);
    const twice = 1 - (1 - damp(16, 70)) * (1 - damp(16, 70));
    expect(twice).toBeCloseTo(once, 10);
  });
});
