import { describe, expect, it } from 'vitest';
import { reservationBaseSchema } from './reservation';
import { validReservation } from './fixtures';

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
