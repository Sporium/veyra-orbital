import { describe, expect, it } from 'vitest';
import { countUpValue, easeSettle, group } from './count-up';

describe('count-up', () => {
  it('starts at 0 and lands exactly on the target', () => {
    expect(countUpValue(3_800_000, 0, 900)).toBe(0);
    expect(countUpValue(3_800_000, 900, 900)).toBe(3_800_000);
    expect(countUpValue(3_800_000, 5_000, 900)).toBe(3_800_000);
  });
  it('is monotonic and eased', () => {
    let prev = -1;
    for (let t = 0; t <= 900; t += 30) {
      const v = countUpValue(1000, t, 900);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
    expect(easeSettle(0.5)).toBeGreaterThan(0.9);
  });
  it('groups thousands', () => {
    expect(group(2450000)).toBe('2,450,000');
    expect(group(12)).toBe('12');
  });
});
