import { describe, expect, it } from 'vitest';
import { ageOn, isIsoDate } from './age';

describe('ageOn', () => {
  it('turns 18 exactly on the birthday, not the day before', () => {
    expect(ageOn('2013-03-14', '2031-03-13')).toBe(17);
    expect(ageOn('2013-03-14', '2031-03-14')).toBe(18);
    expect(ageOn('2013-03-14', '2031-03-15')).toBe(18);
  });

  it('counts a Feb 29 birthday as Mar 1 in non-leap years', () => {
    expect(ageOn('2000-02-29', '2031-02-28')).toBe(30);
    expect(ageOn('2000-02-29', '2031-03-01')).toBe(31);
  });

  it('keeps Feb 29 on Feb 29 in leap years', () => {
    expect(ageOn('2000-02-29', '2032-02-28')).toBe(31);
    expect(ageOn('2000-02-29', '2032-02-29')).toBe(32);
  });

  it('handles month rollover and year boundaries', () => {
    expect(ageOn('1980-12-31', '2031-01-01')).toBe(50);
    expect(ageOn('1980-01-01', '2031-12-31')).toBe(51);
  });

  it('throws on malformed input', () => {
    expect(() => ageOn('1980-13-01', '2031-01-01')).toThrow(RangeError);
    expect(() => ageOn('1980-01-01', 'soon')).toThrow(RangeError);
  });
});

describe('isIsoDate', () => {
  it('accepts real calendar dates only', () => {
    expect(isIsoDate('2031-03-14')).toBe(true);
    expect(isIsoDate('2032-02-29')).toBe(true);
    expect(isIsoDate('2031-02-29')).toBe(false);
    expect(isIsoDate('1900-02-29')).toBe(false);
    expect(isIsoDate('2031-04-31')).toBe(false);
    expect(isIsoDate('2031-3-14')).toBe(false);
    expect(isIsoDate('2031-03-14T00:00:00Z')).toBe(false);
  });
});
