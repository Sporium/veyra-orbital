import { z } from 'zod';
import { CABIN_CODES } from './catalog';
import { isoDateSchema } from './schemas/fields';
import { reservationStatusSchema } from './schemas/response';

export const ERROR_STATUS = {
  VALIDATION_FAILED: 400,
  IDEMPOTENCY_KEY_MISSING: 400,
  UNSUPPORTED_MEDIA_TYPE: 415,
  PAYLOAD_TOO_LARGE: 413,
  DEPARTURE_NOT_FOUND: 404,
  DEPARTURE_CLOSED: 409,
  CABIN_SOLD_OUT: 409,
  DUPLICATE_RESERVATION: 409,
  IDEMPOTENCY_KEY_REUSED: 422,
  RATE_LIMITED: 429,
  NOT_FOUND: 404,
  INTERNAL: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;

const base = { message: z.string(), requestId: z.string() };

export const validationDetailSchema = z.object({ path: z.string(), message: z.string() });

/** Non-PII summary of the reservation already stored under an idempotency key. */
export const existingReservationSchema = z.object({
  reference: z.string(),
  status: reservationStatusSchema,
  departureCode: z.string(),
  launchDate: isoDateSchema,
  cabin: z.enum(CABIN_CODES),
  guests: z.number().int().min(1).max(2),
});

const plainCodes = [
  'IDEMPOTENCY_KEY_MISSING',
  'UNSUPPORTED_MEDIA_TYPE',
  'PAYLOAD_TOO_LARGE',
  'DEPARTURE_NOT_FOUND',
  'DEPARTURE_CLOSED',
  'DUPLICATE_RESERVATION',
  'NOT_FOUND',
  'INTERNAL',
  'SERVICE_UNAVAILABLE',
] as const;

export const apiErrorBodySchema = z.discriminatedUnion('code', [
  z.object({ ...base, code: z.enum(plainCodes) }),
  z.object({
    ...base,
    code: z.literal('VALIDATION_FAILED'),
    details: z.array(validationDetailSchema),
  }),
  z.object({
    ...base,
    code: z.literal('RATE_LIMITED'),
    retryAfterSeconds: z.number().int().nonnegative(),
  }),
  z.object({
    ...base,
    code: z.literal('CABIN_SOLD_OUT'),
    departureId: z.uuid(),
    cabin: z.enum(CABIN_CODES),
    cabins: z.array(
      z.object({ cabin: z.enum(CABIN_CODES), cabinsRemaining: z.number().int().nonnegative() }),
    ),
  }),
  z.object({
    ...base,
    code: z.literal('IDEMPOTENCY_KEY_REUSED'),
    existing: existingReservationSchema,
  }),
]);

/** Every non-2xx response: `{ error: { code, message, requestId, ...typed extras } }`. */
export const apiErrorSchema = z.object({ error: apiErrorBodySchema });

export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;
export type ApiError = z.infer<typeof apiErrorSchema>;
export type ExistingReservation = z.infer<typeof existingReservationSchema>;
export type ValidationDetail = z.infer<typeof validationDetailSchema>;

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && value in ERROR_STATUS;
}
