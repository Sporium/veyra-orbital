import { describe, expect, it } from 'vitest';
import { encodeCrockford, randomCrockford } from '../lib/crockford';
import { ulid } from '../lib/ulid';

describe('ulid', () => {
  it('is 26 Crockford characters and sorts by time', () => {
    const early = ulid(1_700_000_000_000);
    const late = ulid(1_700_000_001_000);
    expect(early).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
    expect(early < late).toBe(true);
  });

  it('encodes known values', () => {
    expect(encodeCrockford(0, 4)).toBe('0000');
    expect(encodeCrockford(31, 2)).toBe('0Z');
    expect(encodeCrockford(32, 2)).toBe('10');
  });

  it('never emits ambiguous letters', () => {
    expect(randomCrockford(500)).not.toMatch(/[ILOU]/);
  });
});
