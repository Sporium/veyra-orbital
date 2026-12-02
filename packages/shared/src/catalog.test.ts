import { describe, expect, it } from 'vitest';
import { CABINS, CABIN_CODES, CABIN_LIST, isCabinCode } from './catalog';

describe('catalog', () => {
  it('lists every cabin once with integer minor prices', () => {
    expect(CABIN_LIST.map((c) => c.code)).toEqual([...CABIN_CODES]);
    for (const cabin of CABIN_LIST) {
      expect(Number.isSafeInteger(cabin.pricePerCabinMinor)).toBe(true);
    }
    expect(CABINS.horizon.pricePerCabinMinor).toBe(245_000_000);
    expect(CABINS.zenith.pricePerCabinMinor).toBe(620_000_000);
  });

  it('narrows cabin codes', () => {
    expect(isCabinCode('zenith')).toBe(true);
    expect(isCabinCode('suite')).toBe(false);
    expect(isCabinCode(1)).toBe(false);
  });
});
