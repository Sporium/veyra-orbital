import { availabilityResponseSchema, CABINS } from '@veyra/shared';
import type { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { seedDatabase } from '../db/seed';
import { createTestPool, resetDb, testApp } from './helpers';

let pool: Pool;
let app: ReturnType<typeof testApp>;
beforeAll(() => {
  pool = createTestPool(3);
  app = testApp(pool);
});
afterAll(() => pool.end());
beforeEach(async () => {
  await resetDb(pool);
  await seedDatabase(pool);
});

async function fetchAvailability() {
  const res = await app.request('/api/availability');
  return { res, body: availabilityResponseSchema.parse(await res.json()) };
}

describe('GET /api/availability', () => {
  it('serves the contract shape with no-store', async () => {
    const { res, body } = await fetchAvailability();
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(body.currency).toBe('VC');
    expect(body.departures).toHaveLength(8);
    const first = body.departures[0]!;
    expect(first).toMatchObject({ code: 'VO-31-03', launchDate: '2031-03-14', status: 'open' });
    expect(first.cabins.map((c) => c.cabin)).toEqual(['horizon', 'meridian', 'zenith']);
    expect(first.cabins[1]).toEqual({
      cabin: 'meridian',
      cabinsTotal: 2,
      cabinsRemaining: 2,
      pricePerCabinMinor: CABINS.meridian.pricePerCabinMinor,
    });
  });

  async function book(code: string, cabin: string, status = 'held', email = 'a@b.se') {
    await pool.query(
      `insert into reservations (reference, departure_id, cabin, guests, lead_first_name, lead_last_name,
         lead_email, lead_country, lead_dob, total_minor, status, idempotency_key, request_hash)
       select $1, d.id, $2, 1, 'A', 'B', $3, 'SE', '1980-01-01', 100, $4, gen_random_uuid(), 'h'
         from departures d where d.code = $5`,
      [`R-${Math.random()}`, cabin, email, status, code],
    );
  }

  it('subtracts active reservations and ignores cancelled ones', async () => {
    await book('VO-31-03', 'zenith', 'held', 'a@b.se');
    await book('VO-31-03', 'meridian', 'confirmed', 'c@b.se');
    await book('VO-31-03', 'meridian', 'cancelled', 'd@b.se');
    const { body } = await fetchAvailability();
    const cabins = Object.fromEntries(body.departures[0]!.cabins.map((c) => [c.cabin, c]));
    expect(cabins.zenith?.cabinsRemaining).toBe(0);
    expect(cabins.meridian?.cabinsRemaining).toBe(1);
    expect(cabins.horizon?.cabinsRemaining).toBe(4);
    expect(body.departures[0]!.status).toBe('open');
  });

  it('derives sold_out only when every cabin is gone, and keeps closed as closed', async () => {
    await pool.query(
      "update departure_cabins set total = 0 where departure_id = (select id from departures where code = 'VO-31-03')",
    );
    await pool.query("update departures set status = 'closed' where code = 'VO-31-06'");
    const { body } = await fetchAvailability();
    expect(body.departures.find((d) => d.code === 'VO-31-03')?.status).toBe('sold_out');
    expect(body.departures.find((d) => d.code === 'VO-31-06')?.status).toBe('closed');
    expect(body.departures.find((d) => d.code === 'VO-31-09')?.status).toBe('open');
  });
});
