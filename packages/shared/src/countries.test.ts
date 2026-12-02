import { describe, expect, it } from 'vitest';
import { COUNTRY_CODES, isCountryCode } from './countries';

describe('countries', () => {
  it('holds the 249 ISO 3166-1 alpha-2 codes without duplicates', () => {
    expect(COUNTRY_CODES).toHaveLength(249);
    expect(new Set(COUNTRY_CODES).size).toBe(249);
  });

  it('accepts real codes and rejects others', () => {
    expect(isCountryCode('SE')).toBe(true);
    expect(isCountryCode('UA')).toBe(true);
    expect(isCountryCode('XX')).toBe(false);
    expect(isCountryCode('se')).toBe(false);
  });
});
