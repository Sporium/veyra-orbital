import { makeReservationSchema, reservationBaseSchema } from '@veyra/shared';
import { Hono } from 'hono';
import type { Pool } from 'pg';
import { AppError } from '../lib/app-error';
import { requestHash } from '../lib/request-hash';
import { createReservation } from '../services/reservations';
import type { AppEnv } from '../types';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function reservationRoutes(pool: Pool) {
  return new Hono<AppEnv>().post('/', async (c) => {
    // 1. Content type and idempotency key.
    const contentType = c.req.header('content-type') ?? '';
    if (!contentType.toLowerCase().startsWith('application/json')) {
      throw new AppError('UNSUPPORTED_MEDIA_TYPE', 'Send the request as application/json.');
    }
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
      'select launch_date::text as launch_date from departures where id = $1',
      [base.departureId],
    );
    const departure = found.rows[0];
    if (!departure) throw new AppError('DEPARTURE_NOT_FOUND', 'That departure does not exist.');

    // 4. The same schema the web builds, now with the age rule for this launch date.
    const data = makeReservationSchema({ launchDate: departure.launch_date }).parse(raw);

    // 6-7. Hash the normalised output, then book.
    const result = await createReservation(pool, {
      idempotencyKey,
      requestHash: requestHash(data),
      data,
    });
    if (result.replayed) c.header('Idempotent-Replayed', 'true');
    return c.json(result.body, result.replayed ? 200 : 201);
  });
}
