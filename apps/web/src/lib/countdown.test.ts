import { describe, expect, it } from 'vitest';
import { formatCountdown, launchCountdown, launchEpoch } from './countdown';

const at = (iso: string) => launchCountdown(new Date(iso));

describe('launch countdown', () => {
  it('launches 2031-03-14 at 06:00 UTC', () => {
    expect(new Date(launchEpoch()).toISOString()).toBe('2031-03-14T06:00:00.000Z');
  });
  it('is exact at round anniversaries', () => {
    expect(at('2030-03-14T06:00:00Z')).toMatchObject({ years: 1, days: 0, hours: 0, seconds: 0 });
    expect(at('2031-03-13T06:00:00Z')).toMatchObject({ years: 0, days: 1, hours: 0 });
    expect(at('2031-03-14T05:59:59Z')).toMatchObject({
      years: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 1,
    });
  });
  it('rolls hours, minutes and seconds', () => {
    expect(formatCountdown(at('2031-03-13T22:47:16Z'))).toBe('T− 0Y 0D 07:12:44');
  });
  it('stops at zero after launch', () => {
    const c = at('2032-01-01T00:00:00Z');
    expect(c.done).toBe(true);
    expect(formatCountdown(c)).toBe('T− 0Y 0D 00:00:00');
  });
  it('counts years across a leap day', () => {
    const c = at('2026-12-04T10:00:00Z');
    expect(c.years).toBe(4);
    expect(c.days).toBeGreaterThan(90);
    expect(c.days).toBeLessThan(110);
  });
});
