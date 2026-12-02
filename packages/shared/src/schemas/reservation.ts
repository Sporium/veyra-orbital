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

export type ReservationDraft = {
  guests: number;
  cabin?: (typeof CABIN_CODES)[number] | undefined;
  companion?: unknown;
};

/** Cross-field rules that need no launch date: cabin capacity and the companion pairing. */
export function addStructuralIssues(value: ReservationDraft, ctx: z.RefinementCtx): void {
  if (
    value.cabin !== undefined &&
    value.guests <= 2 &&
    value.guests > CABINS[value.cabin].capacityGuests
  ) {
    const { name, capacityGuests } = CABINS[value.cabin];
    ctx.addIssue({
      code: 'custom',
      path: ['guests'],
      message: `${name} fits ${capacityGuests} guest${capacityGuests === 1 ? '' : 's'}.`,
    });
  }
  if (value.guests === 2 && value.companion === undefined) {
    ctx.addIssue({
      code: 'custom',
      path: ['companion'],
      message: 'Add your companion.',
    });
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
export const reservationBaseSchema = z
  .strictObject(reservationShape)
  .superRefine((value, ctx) => addStructuralIssues(value, ctx));

export type ReservationInput = z.input<typeof reservationBaseSchema>;
export type ReservationNormalised = z.output<typeof reservationBaseSchema>;
