import { apiErrorSchema } from '@veyra/shared';
import type { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { seedDatabase } from '../db/seed';
import { bodyForGuests } from './fixtures';
import { createTestPool, departureId, postReservation, resetDb, testApp } from './helpers';

let pool: Pool;
let app: ReturnType<typeof testApp>;
let dep: string;
beforeAll(() => {
  pool = createTestPool(20);
  app = testApp(pool);
});
afterAll(() => pool.end());
beforeEach(async () => {
  await resetDb(pool);
  await seedDatabase(pool);
  dep = await departureId(pool);
});

const rows = async (where = 'true') =>
  (await pool.query(`select cabin, lead_email from reservations where ${where}`)).rows;

describe('concurrency', () => {
  it('10 parallel bookings for the last Zenith cabin give exactly one 201', async () => {
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        postReservation(
          app,
          bodyForGuests(`guest${i}@x.se`, { departureId: dep, cabin: 'zenith' }),
        ),
      ),
    );
    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([201, ...Array<number>(9).fill(409)]);
    for (const res of results.filter((r) => r.status === 409)) {
      expect(apiErrorSchema.parse(await res.json()).error.code).toBe('CABIN_SOLD_OUT');
    }
    expect(await rows("cabin = 'zenith'")).toHaveLength(1);
  });

  it('never oversells a cabin with more than one seat (Meridian has 2)', async () => {
    const results = await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        postReservation(app, bodyForGuests(`m${i}@x.se`, { departureId: dep, cabin: 'meridian' })),
      ),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(2);
    expect(results.filter((r) => r.status === 409)).toHaveLength(10);
    expect(await rows("cabin = 'meridian'")).toHaveLength(2);
  });

  it('two parallel requests with the same key on the last seat give 201 + 200 and one row', async () => {
    for (let round = 0; round < 5; round += 1) {
      await resetDb(pool);
      await seedDatabase(pool);
      const id = await departureId(pool);
      const key = crypto.randomUUID();
      const body = bodyForGuests('only@x.se', { departureId: id, cabin: 'zenith' });
      const results = await Promise.all([
        postReservation(app, body, { key }),
        postReservation(app, body, { key }),
      ]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 201]);
      const [created, replayed] = [
        results.find((r) => r.status === 201)!,
        results.find((r) => r.status === 200)!,
      ];
      expect(replayed.headers.get('Idempotent-Replayed')).toBe('true');
      expect(await replayed.json()).toEqual(await created.json());
      expect(await rows()).toHaveLength(1);
    }
  });

  it('many parallel same-key requests produce one row and only 201/200 answers', async () => {
    const key = crypto.randomUUID();
    const body = bodyForGuests('one@x.se', { departureId: dep, cabin: 'zenith' });
    const results = await Promise.all(
      Array.from({ length: 8 }, () => postReservation(app, body, { key })),
    );
    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(1);
    expect(statuses.filter((s) => s === 200)).toHaveLength(7);
    expect(await rows()).toHaveLength(1);
  });

  it('the same key with a different cabin gives 201 + 422 and one row', async () => {
    for (let round = 0; round < 5; round += 1) {
      await resetDb(pool);
      await seedDatabase(pool);
      const id = await departureId(pool);
      const key = crypto.randomUUID();
      const results = await Promise.all([
        postReservation(app, bodyForGuests('same@x.se', { departureId: id, cabin: 'horizon' }), {
          key,
        }),
        postReservation(app, bodyForGuests('same@x.se', { departureId: id, cabin: 'meridian' }), {
          key,
        }),
      ]);
      expect(results.map((r) => r.status).sort()).toEqual([201, 422]);
      const rejected = results.find((r) => r.status === 422)!;
      expect(apiErrorSchema.parse(await rejected.json()).error).toMatchObject({
        code: 'IDEMPOTENCY_KEY_REUSED',
        existing: { departureCode: 'VO-31-03' },
      });
      expect(await rows()).toHaveLength(1);
    }
  });

  it('parallel bookings by one email on two cabins give one 201 and one DUPLICATE_RESERVATION', async () => {
    const results = await Promise.all([
      postReservation(app, bodyForGuests('dup@x.se', { departureId: dep, cabin: 'horizon' })),
      postReservation(app, bodyForGuests('dup@x.se', { departureId: dep, cabin: 'meridian' })),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    const loser = results.find((r) => r.status === 409)!;
    expect(apiErrorSchema.parse(await loser.json()).error.code).toBe('DUPLICATE_RESERVATION');
    expect(await rows()).toHaveLength(1);
  });
});
