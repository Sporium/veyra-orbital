import { describe, expect, it } from 'vitest';
import { makeReservationSchema, reservationBaseSchema } from './reservation';
import { LAUNCH_DATE, validReservation } from './fixtures';

function paths(input: unknown): string[] {
  const result = reservationBaseSchema.safeParse(input);
  if (result.success) return [];
  return result.error.issues.map((issue) => issue.path.join('.'));
}

describe('reservationBaseSchema', () => {
  it('accepts a valid two-guest request', () => {
    expect(reservationBaseSchema.safeParse(validReservation()).success).toBe(true);
  });

  it('normalises: trims, lower-cases email, upper-cases country, drops empty optionals', () => {
    const parsed = reservationBaseSchema.parse(
      validReservation({
        guests: 1,
        cabin: 'zenith',
        companion: undefined,
        notes: '   ',
        lead: {
          firstName: '  Ada ',
          lastName: 'Lind',
          email: ' ADA@Lind.se ',
          phone: '',
          country: 'se',
          dateOfBirth: '1980-04-02',
        },
      }),
    );
    expect(parsed.lead).toEqual({
      firstName: 'Ada',
      lastName: 'Lind',
      email: 'ada@lind.se',
      phone: undefined,
      country: 'SE',
      dateOfBirth: '1980-04-02',
    });
    expect(parsed.notes).toBeUndefined();
    expect(parsed.website).toBe('');
  });

  it('requires a companion if and only if guests is 2', () => {
    expect(paths(validReservation({ companion: undefined }))).toEqual(['companion']);
    expect(paths(validReservation({ guests: 1 }))).toEqual(['companion']);
    expect(paths(validReservation({ guests: 1, companion: undefined }))).toEqual([]);
  });

  it('enforces cabin capacity on guests', () => {
    expect(paths(validReservation({ cabin: 'horizon' }))).toEqual(['guests']);
    expect(paths(validReservation({ cabin: 'horizon', guests: 1, companion: undefined }))).toEqual(
      [],
    );
  });

  it('rejects guest counts outside 1..2 and non-integers', () => {
    expect(paths(validReservation({ guests: 0 }))).toEqual(['guests']);
    expect(paths(validReservation({ guests: 3 }))).toEqual(['guests']);
    expect(paths(validReservation({ guests: 1.5 }))).toEqual(['guests']);
  });

  it('rejects unknown cabins and non-uuid departure ids', () => {
    expect(paths({ ...validReservation(), cabin: 'penthouse' })).toEqual(['cabin']);
    expect(paths(validReservation({ departureId: 'nope' }))).toEqual(['departureId']);
  });

  it('rejects unknown keys at the root and in nested objects', () => {
    expect(paths({ ...validReservation(), admin: true })).toEqual(['']);
    const base = validReservation();
    expect(paths({ ...base, lead: { ...base.lead, nickname: 'x' } })).toEqual(['lead']);
  });

  it('requires both consent flags to be literal true', () => {
    expect(
      paths(validReservation({ consent: { terms: false, medicalScreening: true } as never })),
    ).toEqual(['consent.terms']);
    expect(paths(validReservation({ consent: { terms: true } as never }))).toEqual([
      'consent.medicalScreening',
    ]);
  });

  it('accepts a honeypot string up to 200 characters and rejects longer', () => {
    expect(
      reservationBaseSchema.parse(validReservation({ website: 'x'.repeat(200) })).website,
    ).toHaveLength(200);
    expect(paths(validReservation({ website: 'x'.repeat(201) }))).toEqual(['website']);
  });

  it('rejects malformed dates of birth and over-long notes', () => {
    const base = validReservation();
    expect(paths({ ...base, lead: { ...base.lead, dateOfBirth: '1980-02-30' } })).toEqual([
      'lead.dateOfBirth',
    ]);
    expect(paths(validReservation({ notes: 'n'.repeat(501) }))).toEqual(['notes']);
  });
});

describe('makeReservationSchema age rule', () => {
  const schema = makeReservationSchema({ launchDate: LAUNCH_DATE });
  const withDob = (dateOfBirth: string, who: 'lead' | 'companion' = 'lead') => {
    const base = validReservation();
    return who === 'lead'
      ? { ...base, lead: { ...base.lead, dateOfBirth } }
      : { ...base, companion: { ...base.companion!, dateOfBirth } };
  };
  const issuePaths = (input: unknown) => {
    const result = schema.safeParse(input);
    return result.success ? [] : result.error.issues.map((i) => i.path.join('.'));
  };

  it('accepts a guest who turns 18 on launch day', () => {
    expect(issuePaths(withDob('2013-03-14'))).toEqual([]);
  });

  it('rejects a guest who turns 18 the day after launch', () => {
    expect(issuePaths(withDob('2013-03-15'))).toEqual(['lead.dateOfBirth']);
  });

  it('accepts a guest who is 75 on launch day and rejects 76', () => {
    expect(issuePaths(withDob('1956-03-14'))).toEqual([]);
    expect(issuePaths(withDob('1955-03-14'))).toEqual(['lead.dateOfBirth']);
    expect(issuePaths(withDob('1955-03-15'))).toEqual([]);
  });

  it('applies the rule to the companion with its own path', () => {
    expect(issuePaths(withDob('2020-01-01', 'companion'))).toEqual(['companion.dateOfBirth']);
  });

  it('counts a Feb 29 birthday as Mar 1 in a non-leap launch year', () => {
    const base = validReservation();
    const input = { ...base, lead: { ...base.lead, dateOfBirth: '2012-02-29' } };
    expect(makeReservationSchema({ launchDate: '2030-02-28' }).safeParse(input).success).toBe(
      false,
    );
    expect(makeReservationSchema({ launchDate: '2030-03-01' }).safeParse(input).success).toBe(true);
  });

  it('reports a young age on the date of birth path with a readable message', () => {
    const result = schema.safeParse(withDob('2020-01-01'));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Guests must be 18 or older on launch day.');
    }
  });

  it('still reports structural issues from the base schema', () => {
    expect(issuePaths({ ...validReservation(), companion: undefined })).toEqual(['companion']);
  });

  it('refuses a malformed launch date', () => {
    expect(() => makeReservationSchema({ launchDate: '14/03/2031' })).toThrow(RangeError);
  });
});
