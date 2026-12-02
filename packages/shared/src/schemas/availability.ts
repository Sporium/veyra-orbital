import { z } from 'zod';
import { CABIN_CODES } from '../catalog';
import { CURRENCY } from '../money';
import { isoDateSchema } from './fields';

export const cabinAvailabilitySchema = z.object({
  cabin: z.enum(CABIN_CODES),
  cabinsTotal: z.number().int().nonnegative(),
  cabinsRemaining: z.number().int().nonnegative(),
  pricePerCabinMinor: z.number().int().positive(),
});

/** `sold_out` is derived (open with nothing remaining), never stored. */
export const departureStatusSchema = z.enum(['open', 'closed', 'sold_out']);

export const departureAvailabilitySchema = z.object({
  id: z.uuid(),
  code: z.string(),
  launchDate: isoDateSchema,
  returnDate: isoDateSchema,
  status: departureStatusSchema,
  cabins: z.array(cabinAvailabilitySchema),
});

export const availabilityResponseSchema = z.object({
  generatedAt: z.iso.datetime(),
  currency: z.literal(CURRENCY),
  departures: z.array(departureAvailabilitySchema),
});

export type CabinAvailability = z.infer<typeof cabinAvailabilitySchema>;
export type DepartureAvailability = z.infer<typeof departureAvailabilitySchema>;
export type DepartureStatus = z.infer<typeof departureStatusSchema>;
export type AvailabilityResponse = z.infer<typeof availabilityResponseSchema>;

/** Derives the public status from the stored one plus remaining counts. */
export function deriveDepartureStatus(
  stored: 'open' | 'closed',
  cabins: readonly { cabinsRemaining: number }[],
): DepartureStatus {
  if (stored === 'closed') return 'closed';
  return cabins.every((c) => c.cabinsRemaining === 0) ? 'sold_out' : 'open';
}
