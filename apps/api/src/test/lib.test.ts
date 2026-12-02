import { describe, expect, it } from 'vitest';
import { makeReservationSchema } from '@veyra/shared';
import { generateReference } from '../lib/reference';
import { requestHash } from '../lib/request-hash';
import { validBody } from './fixtures';

describe('generateReference', () => {
  it('uses the launch year and six Crockford characters', () => {
    expect(generateReference('2031-03-14')).toMatch(/^VO-31-[0-9A-HJKMNP-TV-Z]{6}$/);
    expect(generateReference('2032-12-03')).toMatch(/^VO-32-/);
  });
});

describe('requestHash', () => {
  const schema = makeReservationSchema({ launchDate: '2031-03-14' });

  it('is stable across whitespace, case, key order and the honeypot value', () => {
    const a = schema.parse(validBody());
    const b = schema.parse({
      ...validBody(),
      website: '',
      lead: { ...validBody().lead, email: ' ADA@Lind.se ', firstName: ' Ada ' },
    });
    expect(requestHash(a)).toBe(requestHash(b));
    expect(requestHash(a)).toMatch(/^[0-9a-f]{64}$/);
  });

  it('changes when the cabin changes', () => {
    expect(requestHash(schema.parse(validBody()))).not.toBe(
      requestHash(schema.parse(validBody({ cabin: 'zenith' }))),
    );
  });
});
