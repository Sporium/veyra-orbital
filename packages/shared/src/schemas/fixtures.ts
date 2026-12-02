import type { ReservationInput } from './reservation';

export const LAUNCH_DATE = '2031-03-14';
export const DEPARTURE_ID = '8d1f6f3e-5b1a-4c55-9a53-0d6f3c9d2e11';

/** A valid two-guest Meridian request. Tests override the parts they exercise. */
export function validReservation(overrides: Partial<ReservationInput> = {}): ReservationInput {
  return {
    departureId: DEPARTURE_ID,
    cabin: 'meridian',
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
