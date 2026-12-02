import { describe, expect, it } from 'vitest';
import { CABINS } from './catalog';
import { quoteTotalMinor } from './quote';

describe('quoteTotalMinor', () => {
  it('prices per cabin, not per guest', () => {
    const pricePerCabinMinor = CABINS.meridian.pricePerCabinMinor;
    expect(quoteTotalMinor({ pricePerCabinMinor, guests: 1 })).toBe(380_000_000);
    expect(quoteTotalMinor({ pricePerCabinMinor, guests: 2 })).toBe(380_000_000);
  });

  it('rejects non-integer or non-positive prices and bad guest counts', () => {
    expect(() => quoteTotalMinor({ pricePerCabinMinor: 1.5, guests: 1 })).toThrow(RangeError);
    expect(() => quoteTotalMinor({ pricePerCabinMinor: 0, guests: 1 })).toThrow(RangeError);
    expect(() => quoteTotalMinor({ pricePerCabinMinor: 100, guests: 3 })).toThrow(RangeError);
    expect(() => quoteTotalMinor({ pricePerCabinMinor: 100, guests: 0 })).toThrow(RangeError);
  });
});
