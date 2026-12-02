import { z } from 'zod';
import { ageOn, isIsoDate } from '../age';
import { CABINS, CABIN_CODES } from '../catalog';
import {
  countrySchema,
  emailSchema,
  isoDateSchema,
  nameSchema,
  notesSchema,
  phoneSchema,
} from './fields';

export const guestsSchema = z
  .number('Choose the number of guests.')
  .int('Choose the number of guests.')
  .min(1, 'Choose 1 or 2 guests.')
  .max(2, 'Choose 1 or 2 guests.');

export const leadSchema = z.strictObject({
  firstName: nameSchema,
  lastName: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  country: countrySchema,
  dateOfBirth: isoDateSchema,
});

export const companionSchema = z.strictObject({
  firstName: nameSchema,
  lastName: nameSchema,
  dateOfBirth: isoDateSchema,
});

export const consentSchema = z.strictObject({
  terms: z.literal(true, 'You need to accept the terms.'),
  medicalScreening: z.literal(true, 'You need to agree to the medical screening.'),
});

/** Honeypot. Real users never fill it, so a non-empty value is answered with a fake 201. */
export const honeypotSchema = z.string().max(200).optional().default('');

const reservationShape = {
  departureId: z.uuid('Choose a departure.'),
  cabin: z.enum(CABIN_CODES, 'Choose a cabin.'),
  guests: guestsSchema,
  lead: leadSchema,
  companion: companionSchema.optional(),
  notes: notesSchema,
  consent: consentSchema,
  website: honeypotSchema,
};

type CabinCodeValue = (typeof CABIN_CODES)[number];

/** Capacity rule: the guest count must fit the chosen cabin. */
export function addCapacityIssue(
  value: { guests: number; cabin?: CabinCodeValue | undefined },
  ctx: z.RefinementCtx,
): void {
  if (value.cabin === undefined || value.guests > 2) return;
  const { name, capacityGuests } = CABINS[value.cabin];
  if (value.guests > capacityGuests) {
    ctx.addIssue({
      code: 'custom',
      path: ['guests'],
      message: `${name} fits ${capacityGuests} guest${capacityGuests === 1 ? '' : 's'}.`,
    });
  }
}

/** Companion pairing: present if and only if there are two guests. */
export function addCompanionIssue(
  value: { guests: number; companion?: unknown },
  ctx: z.RefinementCtx,
): void {
  if (value.guests === 2 && value.companion === undefined) {
    ctx.addIssue({ code: 'custom', path: ['companion'], message: 'Add your companion.' });
  }
  if (value.guests === 1 && value.companion !== undefined) {
    ctx.addIssue({
      code: 'custom',
      path: ['companion'],
      message: 'Remove the companion or choose 2 guests.',
    });
  }
}

/** Shape, structure and normalisation. No launch date is known yet, so no age rule. */
export const reservationBaseSchema = z.strictObject(reservationShape).superRefine((value, ctx) => {
  addCapacityIssue(value, ctx);
  addCompanionIssue(value, ctx);
});

export type ReservationInput = z.input<typeof reservationBaseSchema>;
export type ReservationNormalised = z.output<typeof reservationBaseSchema>;

export const MIN_AGE_ON_LAUNCH = 18;
export const MAX_AGE_ON_LAUNCH = 75;

interface Dated {
  lead?: { dateOfBirth: string } | undefined;
  companion?: { dateOfBirth: string } | undefined;
}

/** Age rule: every guest is 18 to 75 inclusive on launch day. Paths point at each date of birth. */
export function addAgeIssues(launchDate: string, value: Dated, ctx: z.RefinementCtx): void {
  const guests = [
    ['lead', value.lead],
    ['companion', value.companion],
  ] as const;
  for (const [who, guest] of guests) {
    if (!guest || !isIsoDate(guest.dateOfBirth)) continue;
    const age = ageOn(guest.dateOfBirth, launchDate);
    if (age < MIN_AGE_ON_LAUNCH) {
      ctx.addIssue({
        code: 'custom',
        path: [who, 'dateOfBirth'],
        message: `Guests must be ${MIN_AGE_ON_LAUNCH} or older on launch day.`,
      });
    } else if (age > MAX_AGE_ON_LAUNCH) {
      ctx.addIssue({
        code: 'custom',
        path: [who, 'dateOfBirth'],
        message: `Guests must be ${MAX_AGE_ON_LAUNCH} or younger on launch day.`,
      });
    }
  }
}

function assertLaunchDate(launchDate: string): void {
  if (!isIsoDate(launchDate)) throw new RangeError('launchDate must be YYYY-MM-DD');
}

/**
 * The full request schema for one departure. Web and API both build it from the departure's
 * launch date, so the 18/75 rule is evaluated identically on both sides.
 */
export function makeReservationSchema({ launchDate }: { launchDate: string }) {
  assertLaunchDate(launchDate);
  return reservationBaseSchema.superRefine((value, ctx) => addAgeIssues(launchDate, value, ctx));
}

export type Reservation = z.output<ReturnType<typeof makeReservationSchema>>;
