import { describe, expect, it } from 'vitest';
import { HERO, HERO_HEADLINE_TEXT, NAV } from './copy';
import { SECTIONS, SITE, countdownLabel, countdownParts } from './site';

describe('countdown to first flight', () => {
  it('counts whole years then days', () => {
    expect(countdownParts(new Date('2026-12-02T10:00:00Z'))).toEqual({ years: 4, days: 102 });
    expect(countdownLabel(new Date('2026-12-02T10:00:00Z'))).toBe('T− 4Y 102D');
  });
  it('is exact on the anniversary and on launch day', () => {
    expect(countdownParts(new Date('2030-03-14T00:00:00Z'))).toEqual({ years: 1, days: 0 });
    expect(countdownParts(new Date('2031-03-14T08:00:00Z'))).toEqual({ years: 0, days: 0 });
  });
  it('never goes negative after launch', () => {
    expect(countdownParts(new Date('2032-01-01T00:00:00Z'))).toEqual({ years: 0, days: 0 });
  });
  it('steps back a year when the anniversary falls after the target', () => {
    expect(countdownParts(new Date('2029-06-01T00:00:00Z'))).toEqual({ years: 1, days: 286 });
  });
});

describe('copy', () => {
  it('headline reads as one sentence', () => {
    expect(HERO_HEADLINE_TEXT).toBe('Seven days above everything.');
  });
  it('hero readouts agree with the site facts', () => {
    expect(HERO.readouts.alt.value).toBe(SITE.altitudeKm);
    expect(HERO.readouts.vel.value).toBe(SITE.velocityKmS);
  });
  it('every nav link points at a real section', () => {
    const ids = SECTIONS.map((s) => s.id) as string[];
    for (const l of NAV.links) expect(ids).toContain(l.id);
  });
});
