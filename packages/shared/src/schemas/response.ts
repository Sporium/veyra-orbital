import { z } from 'zod';
import { CABIN_CODES } from '../catalog';
import { CURRENCY } from '../money';
import { isoDateSchema } from './fields';

export const RESERVATION_STATUSES = ['held', 'confirmed', 'cancelled'] as const;
export const reservationStatusSchema = z.enum(RESERVATION_STATUSES);

/** 201 body for a new reservation, 200 for a replay of the same key. Also the honeypot fake. */
export const reservationResponseSchema = z.object({
  reservation: z.object({
    id: z.uuid(),
    reference: z.string(),
    status: reservationStatusSchema,
    departure: z.object({
      code: z.string(),
      launchDate: isoDateSchema,
      returnDate: isoDateSchema,
    }),
    cabin: z.enum(CABIN_CODES),
    guests: z.number().int().min(1).max(2),
    totalMinor: z.number().int().positive(),
    currency: z.literal(CURRENCY),
    leadEmail: z.string(),
    createdAt: z.iso.datetime(),
  }),
});

export type ReservationResponse = z.infer<typeof reservationResponseSchema>;
