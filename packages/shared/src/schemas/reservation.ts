import { z } from 'zod';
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
