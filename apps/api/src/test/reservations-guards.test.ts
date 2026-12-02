import { apiErrorSchema, reservationResponseSchema } from '@veyra/shared';
import type { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { seedDatabase } from '../db/seed';
import { silentLogger, type Logger } from '../lib/logger';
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

async function errorOf(res: Response) {
  return apiErrorSchema.parse(await res.json()).error;
}

const count = async () => (await pool.query('select 1 from reservations')).rowCount;

describe('request guards', () => {
  it('rejects a non-JSON content type with 415', async () => {
    const res = await postReservation(app, null, {
      raw: 'x',
      headers: { 'Content-Type': 'text/plain' },
    });
    expect(res.status).toBe(415);
    expect((await errorOf(res)).code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });

  it('rejects a body over 8 KB with 413', async () => {
    const res = await postReservation(
      app,
      validBody({ departureId: dep, notes: 'x'.repeat(9000) }),
    );
    expect(res.status).toBe(413);
    expect((await errorOf(res)).code).toBe('PAYLOAD_TOO_LARGE');
    expect(await count()).toBe(0);
  });

  it('rejects a missing or malformed Idempotency-Key with 400', async () => {
    const body = validBody({ departureId: dep });
    for (const key of [null, 'not-a-uuid', '8d1f6f3e-5b1a-1c55-9a53-0d6f3c9d2e11']) {
      const res = await postReservation(app, body, { key });
      expect(res.status).toBe(400);
      expect((await errorOf(res)).code).toBe('IDEMPOTENCY_KEY_MISSING');
    }
  });

  it('rejects malformed JSON with VALIDATION_FAILED', async () => {
    const res = await postReservation(app, null, { raw: '{"departureId":' });
    expect(res.status).toBe(400);
    expect((await errorOf(res)).code).toBe('VALIDATION_FAILED');
  });
});

describe('validation', () => {
  it('returns details with paths the web can map to steps', async () => {
    const res = await postReservation(
      app,
      validBody({
        departureId: dep,
        lead: { ...validBody().lead, email: 'nope', dateOfBirth: '1980-13-40' },
      }),
    );
    expect(res.status).toBe(400);
    const error = await errorOf(res);
    expect(error.code).toBe('VALIDATION_FAILED');
    const paths = error.code === 'VALIDATION_FAILED' ? error.details.map((d) => d.path) : [];
    expect(paths).toEqual(expect.arrayContaining(['lead.email', 'lead.dateOfBirth']));
  });

  it('applies the age rule against the departure launch date (18 on launch day passes)', async () => {
    const ok = await postReservation(
      app,
      bodyForGuests('young@x.se', {
        departureId: dep,
        lead: { ...validBody().lead, email: 'young@x.se', dateOfBirth: '2013-03-14' },
      }),
    );
    expect(ok.status).toBe(201);
  });

  it('rejects a guest who turns 18 the day after launch with lead.dateOfBirth', async () => {
    const res = await postReservation(
      app,
      bodyForGuests('young@x.se', {
        departureId: dep,
        lead: { ...validBody().lead, email: 'young@x.se', dateOfBirth: '2013-03-15' },
      }),
    );
    expect(res.status).toBe(400);
    const error = await errorOf(res);
    expect(error).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ path: 'lead.dateOfBirth', message: 'Guests must be 18 or older on launch day.' }],
    });
  });

  it('rejects a companion over 75 and a missing companion for two guests', async () => {
    const old = await postReservation(
      app,
      validBody({
        departureId: dep,
        companion: { firstName: 'Jon', lastName: 'Lind', dateOfBirth: '1955-03-14' },
      }),
    );
    expect(((await errorOf(old)) as { details: { path: string }[] }).details[0]?.path).toBe(
      'companion.dateOfBirth',
    );
    const missing = await postReservation(
      app,
      validBody({ departureId: dep, companion: undefined }),
    );
    expect(((await errorOf(missing)) as { details: { path: string }[] }).details[0]?.path).toBe(
      'companion',
    );
  });

  it('rejects guests over cabin capacity, unknown keys and unticked consent', async () => {
    const tooMany = await postReservation(app, validBody({ departureId: dep, cabin: 'horizon' }));
    expect(((await errorOf(tooMany)) as { details: { path: string }[] }).details[0]?.path).toBe(
      'guests',
    );
    const extra = await postReservation(app, { ...validBody({ departureId: dep }), admin: true });
    expect(extra.status).toBe(400);
    const consent = await postReservation(
      app,
      validBody({ departureId: dep, consent: { terms: false, medicalScreening: true } }),
    );
    expect(((await errorOf(consent)) as { details: { path: string }[] }).details[0]?.path).toBe(
      'consent.terms',
    );
    expect(await count()).toBe(0);
  });

  it('answers 404 before age validation when the departure is unknown', async () => {
    const res = await postReservation(
      app,
      validBody({ lead: { ...validBody().lead, dateOfBirth: '2020-01-01' } }),
    );
    expect(res.status).toBe(404);
  });
});

describe('honeypot', () => {
  it('returns a believable 201 and stores nothing', async () => {
    const events: string[] = [];
    const logger: Logger = { ...silentLogger, info: (e) => events.push(e) };
    const spied = testApp(pool, {}, { logger });
    const res = await postReservation(
      spied,
      validBody({ departureId: dep, website: 'http://spam.example' }),
    );
    expect(res.status).toBe(201);
    expect(res.headers.get('Idempotent-Replayed')).toBeNull();
    const { reservation } = reservationResponseSchema.parse(await res.json());
    expect(reservation).toMatchObject({ status: 'held', totalMinor: 380_000_000, currency: 'VC' });
    expect(reservation.reference).toMatch(/^VO-31-/);
    expect(events).toContain('honeypot_hit');
    expect(await count()).toBe(0);
  });

  it('gives a different fake reference on retry', async () => {
    const body = validBody({ departureId: dep, website: 'x' });
    const key = crypto.randomUUID();
    const a = reservationResponseSchema.parse(
      await (await postReservation(app, body, { key })).json(),
    );
    const b = reservationResponseSchema.parse(
      await (await postReservation(app, body, { key })).json(),
    );
    expect(a.reservation.reference).not.toBe(b.reservation.reference);
  });
});

describe('rate limiting on POST', () => {
  const limited = () =>
    testApp(
      pool,
      {},
      { limits: { availabilityPerMinute: 60, reservationsPerMinute: 5, reservationsPerHour: 20 } },
    );

  it('allows 5 per minute per client, then 429 with Retry-After', async () => {
    const app = limited();
    for (let i = 0; i < 5; i += 1) {
      const res = await postReservation(app, validBody({ departureId: dep }), {
        ip: '203.0.113.7',
      });
      expect(res.status).not.toBe(429);
    }
    const res = await postReservation(app, validBody({ departureId: dep }), { ip: '203.0.113.7' });
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('Retry-After'))).toBeGreaterThan(0);
    const error = await errorOf(res);
    expect(error).toMatchObject({ code: 'RATE_LIMITED' });
    expect((error as { retryAfterSeconds: number }).retryAfterSeconds).toBe(
      Number(res.headers.get('Retry-After')),
    );
  });

  it('does not let a spoofed left-most X-Forwarded-For entry mint new buckets', async () => {
    const app = limited();
    const statuses: number[] = [];
    for (let i = 0; i < 7; i += 1) {
      const res = await postReservation(app, { nope: true }, { ip: `10.1.1.${i}, 203.0.113.9` });
      statuses.push(res.status);
    }
    expect(statuses.filter((s) => s === 429)).toHaveLength(2);
  });

  it('gives a different real client its own bucket', async () => {
    const app = limited();
    for (let i = 0; i < 6; i += 1)
      await postReservation(app, { nope: true }, { ip: '203.0.113.1' });
    const other = await postReservation(app, { nope: true }, { ip: '203.0.113.2' });
    expect(other.status).toBe(400);
  });

  it('rate limits availability at 60 per minute', async () => {
    const app = testApp(
      pool,
      {},
      { limits: { availabilityPerMinute: 2, reservationsPerMinute: 5, reservationsPerHour: 20 } },
    );
    const get = () =>
      app.request('/api/availability', { headers: { 'X-Forwarded-For': '203.0.113.3' } });
    expect((await get()).status).toBe(200);
    expect((await get()).status).toBe(200);
    expect((await get()).status).toBe(429);
  });
});
