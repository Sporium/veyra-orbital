import { describe, expect, it } from 'vitest';
import { proximityWeight } from './proximity-weight';

describe('proximityWeight', () => {
  it('is 800 under the pointer and 200 outside the radius', () => {
    expect(proximityWeight(0, 300)).toBe(800);
    expect(proximityWeight(300, 300)).toBe(200);
    expect(proximityWeight(900, 300)).toBe(200);
  });
  it('falls off monotonically', () => {
    let prev = 801;
    for (let d = 0; d <= 300; d += 30) {
      const v = proximityWeight(d, 300);
      expect(v).toBeLessThanOrEqual(prev);
      prev = v;
    }
  });
});
