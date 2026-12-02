import {
  CABINS,
  makeReservationSchema,
  quoteTotalMinor,
  reservationBaseSchema,
  type ReservationResponse,
} from '@veyra/shared';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { Pool } from 'pg';
import type { Env } from '../env';
import { AppError } from '../lib/app-error';
import { generateReference } from '../lib/reference';
import { rateLimit, type RateLimits } from '../middleware/rate-limit';
import { requestHash } from '../lib/request-hash';
import { createReservation } from '../services/reservations';
import type { AppEnv } from '../types';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const MAX_BODY_BYTES = 8 * 1024;

export function reservationRoutes(pool: Pool, env: Env, limits: RateLimits, now?: () => number) {
  const hops = env.TRUSTED_PROXY_HOPS;
  return new Hono<AppEnv>().post(
    '/',
    rateLimit({
      name: 'reservations-minute',
      windowMs: 60_000,
      max: limits.reservationsPerMinute,
      hops,
      now,
    }),
    rateLimit({
      name: 'reservations-hour',
      windowMs: 3_600_000,
      max: limits.reservationsPerHour,
      hops,
      now,
    }),
    // 1. Content type, then size, then the idempotency key (below).
    async (c, next) => {
      const contentType = c.req.header('content-type') ?? '';
      if (!contentType.toLowerCase().startsWith('application/json')) {
        throw new AppError('UNSUPPORTED_MEDIA_TYPE', 'Send the request as application/json.');
      }
      await next();
    },
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: () => {
        throw new AppError('PAYLOAD_TOO_LARGE', 'The request body is too large.');
      },
    }),
    async (c) => {
      const idempotencyKey = c.req.header('idempotency-key') ?? '';
      if (!UUID_V4.test(idempotencyKey)) {
        throw new AppError(
          'IDEMPOTENCY_KEY_MISSING',
          'Send an Idempotency-Key header containing a UUID v4.',
        );
      }

      const raw: unknown = await c.req.json().catch(() => {
        throw new AppError('VALIDATION_FAILED', 'Some fields need attention.', {
          details: [{ path: '', message: 'The request body must be valid JSON.' }],
        });
      });

      // 2. Shape, structure and normalisation (no launch date needed yet).
      const base = reservationBaseSchema.parse(raw);

      // 3. The departure, read without a lock, gives the launch date for the age rule.
      const found = await pool.query(
        'select code, launch_date::text as launch_date, return_date::text as return_date from departures where id = $1',
        [base.departureId],
      );
      const departure = found.rows[0];
      if (!departure) throw new AppError('DEPARTURE_NOT_FOUND', 'That departure does not exist.');

      // 4. The same schema the web builds, now with the age rule for this launch date.
      const data = makeReservationSchema({ launchDate: departure.launch_date }).parse(raw);

      // 5. Honeypot: a bot gets a believable 201 and nothing is stored.
      if (data.website !== '') {
        c.get('logger').info('honeypot_hit', { requestId: c.get('requestId') });
        return c.json(fakeReservation(data, departure), 201);
      }

      // 6-7. Hash the normalised output, then book.
      const result = await createReservation(pool, {
        idempotencyKey,
        requestHash: requestHash(data),
        data,
      });
      if (result.replayed) c.header('Idempotent-Replayed', 'true');
      return c.json(result.body, result.replayed ? 200 : 201);
    },
  );
}

/** Byte-for-byte the 201 schema, built from the catalog price. No database write. */
function fakeReservation(
  data: { cabin: keyof typeof CABINS; guests: number; lead: { email: string } },
  departure: { code: string; launch_date: string; return_date: string },
): ReservationResponse {
  return {
    reservation: {
      id: crypto.randomUUID(),
      reference: generateReference(departure.launch_date),
      status: 'held',
      departure: {
        code: departure.code,
        launchDate: departure.launch_date,
        returnDate: departure.return_date,
      },
      cabin: data.cabin,
      guests: data.guests,
      totalMinor: quoteTotalMinor({
        pricePerCabinMinor: CABINS[data.cabin].pricePerCabinMinor,
        guests: data.guests,
      }),
      currency: 'VC',
      leadEmail: data.lead.email,
      createdAt: new Date().toISOString(),
    },
  };
}
