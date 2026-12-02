import { apiErrorSchema, CABINS, reservationResponseSchema } from '@veyra/shared';
import type { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { seedDatabase } from '../db/seed';
import { bodyForGuests, validBody } from './fixtures';
import { createTestPool, departureId, postReservation, resetDb, testApp } from './helpers';

let pool: Pool;
let app: ReturnType<typeof testApp>;
let dep: string;
beforeAll(() => {
  pool = createTestPool(5);
  app = testApp(pool);
});
afterAll(() => pool.end());
beforeEach(async () => {
  await resetDb(pool);
  await seedDatabase(pool);
  dep = await departureId(pool);
});

describe('POST /api/reservations: booking', () => {
  it('creates a reservation priced per cabin and stores it', async () => {
    const res = await postReservation(app, validBody({ departureId: dep }));
    expect(res.status).toBe(201);
    expect(res.headers.get('Idempotent-Replayed')).toBeNull();
    const { reservation } = reservationResponseSchema.parse(await res.json());
    expect(reservation).toMatchObject({
      status: 'held',
      cabin: 'meridian',
      guests: 2,
      totalMinor: CABINS.meridian.pricePerCabinMinor,
      currency: 'VC',
      leadEmail: 'ada@lind.se',
      departure: { code: 'VO-31-03', launchDate: '2031-03-14', returnDate: '2031-03-21' },
    });
    expect(reservation.reference).toMatch(/^VO-31-[0-9A-HJKMNP-TV-Z]{6}$/);

    const { rows } = await pool.query(
      'select lead_dob::text as dob, companion, request_hash from reservations',
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].dob).toBe('1980-04-02');
    expect(rows[0].companion).toEqual({
      firstName: 'Jon',
      lastName: 'Lind',
      dateOfBirth: '1982-09-11',
    });
    expect(rows[0].request_hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('charges the same cabin price for one guest', async () => {
    const res = await postReservation(
      app,
      bodyForGuests('solo@lind.se', { departureId: dep, cabin: 'zenith' }),
    );
    expect(res.status).toBe(201);
    const { reservation } = reservationResponseSchema.parse(await res.json());
    expect(reservation.totalMinor).toBe(CABINS.zenith.pricePerCabinMinor);
  });

  it('returns 404 DEPARTURE_NOT_FOUND for an unknown departure', async () => {
    const res = await postReservation(app, validBody());
    expect(res.status).toBe(404);
    expect(apiErrorSchema.parse(await res.json()).error.code).toBe('DEPARTURE_NOT_FOUND');
  });

  it('returns 409 DEPARTURE_CLOSED for a closed departure', async () => {
    await pool.query("update departures set status = 'closed'");
    const res = await postReservation(app, validBody({ departureId: dep }));
    expect(res.status).toBe(409);
    expect(apiErrorSchema.parse(await res.json()).error.code).toBe('DEPARTURE_CLOSED');
  });

  it('returns 409 CABIN_SOLD_OUT with fresh counts for every cabin', async () => {
    expect(
      (await postReservation(app, bodyForGuests('a@x.se', { departureId: dep, cabin: 'zenith' })))
        .status,
    ).toBe(201);
    const res = await postReservation(
      app,
      bodyForGuests('b@x.se', { departureId: dep, cabin: 'zenith' }),
    );
    expect(res.status).toBe(409);
    const { error } = apiErrorSchema.parse(await res.json());
    expect(error).toMatchObject({
      code: 'CABIN_SOLD_OUT',
      departureId: dep,
      cabin: 'zenith',
      cabins: [
        { cabin: 'horizon', cabinsRemaining: 4 },
        { cabin: 'meridian', cabinsRemaining: 2 },
        { cabin: 'zenith', cabinsRemaining: 0 },
      ],
    });
  });

  it('returns 409 DUPLICATE_RESERVATION for the same email on the same departure', async () => {
    expect(
      (await postReservation(app, bodyForGuests('dup@x.se', { departureId: dep }))).status,
    ).toBe(201);
    const res = await postReservation(
      app,
      bodyForGuests('DUP@x.se', { departureId: dep, cabin: 'meridian', guests: 1 }),
    );
    expect(res.status).toBe(409);
    expect(apiErrorSchema.parse(await res.json()).error.code).toBe('DUPLICATE_RESERVATION');
  });

  it('allows the same email on another departure', async () => {
    const other = await departureId(pool, 'VO-31-06');
    expect(
      (await postReservation(app, bodyForGuests('same@x.se', { departureId: dep }))).status,
    ).toBe(201);
    expect(
      (await postReservation(app, bodyForGuests('same@x.se', { departureId: other }))).status,
    ).toBe(201);
  });
});

describe('POST /api/reservations: idempotency', () => {
  it('replays the stored reservation for the same key and body with 200', async () => {
    const key = crypto.randomUUID();
    const body = validBody({ departureId: dep });
    const first = await postReservation(app, body, { key });
    const second = await postReservation(app, body, { key });
    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(second.headers.get('Idempotent-Replayed')).toBe('true');
    expect(await second.json()).toEqual(await first.json());
    expect((await pool.query('select 1 from reservations')).rowCount).toBe(1);
  });

  it('treats whitespace, case and key order as the same body', async () => {
    const key = crypto.randomUUID();
    const body = validBody({ departureId: dep });
    await postReservation(app, body, { key });
    const reshaped = { ...body, lead: { ...body.lead, email: ' ADA@Lind.SE ', firstName: ' Ada' } };
    expect((await postReservation(app, reshaped, { key })).status).toBe(200);
  });

  it('fast path: a sequential retry of the last seat replays instead of CABIN_SOLD_OUT', async () => {
    const key = crypto.randomUUID();
    const body = bodyForGuests('last@x.se', { departureId: dep, cabin: 'zenith' });
    expect((await postReservation(app, body, { key })).status).toBe(201);
    expect((await postReservation(app, body, { key })).status).toBe(200);
  });

  it('answers 422 with the existing reservation summary when the key is reused with another body', async () => {
    const key = crypto.randomUUID();
    const first = await postReservation(app, validBody({ departureId: dep }), { key });
    const { reservation } = reservationResponseSchema.parse(await first.json());
    const res = await postReservation(
      app,
      validBody({ departureId: dep, cabin: 'zenith', guests: 1, companion: undefined }),
      { key },
    );
    expect(res.status).toBe(422);
    const text = await res.text();
    const { error } = apiErrorSchema.parse(JSON.parse(text));
    expect(error).toMatchObject({
      code: 'IDEMPOTENCY_KEY_REUSED',
      existing: {
        reference: reservation.reference,
        status: 'held',
        departureCode: 'VO-31-03',
        launchDate: '2031-03-14',
        cabin: 'meridian',
        guests: 2,
      },
    });
    expect(text).not.toMatch(/ada|lind|1980|3800/i);
    expect((await pool.query('select 1 from reservations')).rowCount).toBe(1);
  });
});
