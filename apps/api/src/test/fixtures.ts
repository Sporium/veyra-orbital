import { CABIN_CODES } from '@veyra/shared';

export interface BodyOverrides {
  departureId?: string;
  cabin?: (typeof CABIN_CODES)[number];
  guests?: number;
  [key: string]: unknown;
}

/** A valid two-guest Meridian body (departure id is filled in by tests that hit the database). */
export function validBody(overrides: BodyOverrides = {}) {
  return {
    departureId: '8d1f6f3e-5b1a-4c55-9a53-0d6f3c9d2e11',
    cabin: 'meridian' as (typeof CABIN_CODES)[number],
    guests: 2,
    lead: {
      firstName: 'Ada',
      lastName: 'Lind',
      email: 'ada@lind.se',
      phone: '+46701234567',
      country: 'SE',
      dateOfBirth: '1980-04-02',
    },
    companion: { firstName: 'Jon', lastName: 'Lind', dateOfBirth: '1982-09-11' },
    notes: 'Vegetarian.',
    consent: { terms: true, medicalScreening: true },
    website: '',
    ...overrides,
  };
}

export function bodyForGuests(email: string, overrides: BodyOverrides = {}) {
  const base = validBody({ guests: 1, cabin: 'horizon', ...overrides });
  const { companion: _companion, ...rest } = base;
  return { ...rest, lead: { ...base.lead, email }, ...overrides };
}
