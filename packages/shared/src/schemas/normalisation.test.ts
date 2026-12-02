import { describe, expect, it } from 'vitest';
import { canonicalJson } from '../canonical';
import { LAUNCH_DATE, validReservation } from './fixtures';
import { makeReservationSchema } from './reservation';

const schema = makeReservationSchema({ launchDate: LAUNCH_DATE });

describe('request hash input stability', () => {
  it('is identical for inputs that differ only in whitespace, case and key order', () => {
    const a = validReservation();
    const b = {
      website: '',
      consent: { medicalScreening: true, terms: true },
      notes: '  Vegetarian. ',
      companion: { dateOfBirth: '1982-09-11', lastName: ' Lind', firstName: 'Jon  ' },
      lead: {
        dateOfBirth: '1980-04-02',
        country: 'se',
        phone: '+46701234567',
        email: '  ADA@lind.se ',
        lastName: 'Lind',
        firstName: ' Ada',
      },
      guests: 2,
      cabin: 'meridian',
      departureId: a.departureId,
    };
    expect(canonicalJson(schema.parse(b))).toBe(canonicalJson(schema.parse(a)));
  });

  it('differs when a meaningful field differs', () => {
    const a = schema.parse(validReservation());
    const b = schema.parse(validReservation({ cabin: 'zenith' }));
    expect(canonicalJson(a)).not.toBe(canonicalJson(b));
  });

  it('treats an absent phone and an empty phone alike', () => {
    const base = validReservation();
    const withEmpty = validReservation({ lead: { ...base.lead, phone: '' } });
    const without = validReservation({ lead: { ...base.lead, phone: undefined } });
    expect(canonicalJson(schema.parse(withEmpty))).toBe(canonicalJson(schema.parse(without)));
  });
});
