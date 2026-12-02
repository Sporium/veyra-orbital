import { describe, expect, it } from 'vitest';
import { creditsToMinor, formatCredits, formatCreditsCompact } from './money';

describe('money', () => {
  it('converts and formats credits', () => {
    expect(creditsToMinor(3_800_000)).toBe(380_000_000);
    expect(formatCredits(380_000_000)).toBe('VC 3,800,000');
    expect(formatCredits(12_345)).toBe('VC 123.45');
    expect(formatCreditsCompact(245_000_000)).toBe('VC 2.45M');
    expect(formatCreditsCompact(620_000_000)).toBe('VC 6.2M');
  });

  it('refuses fractional minor units', () => {
    expect(() => formatCredits(1.5)).toThrow(RangeError);
  });
});
