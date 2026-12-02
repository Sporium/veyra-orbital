import { CABIN_CODES, CABINS } from '@veyra/shared';
import type { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { CABIN_INVENTORY, DEPARTURES, seedDatabase } from '../db/seed';
import { createTestPool, resetDb } from './helpers';

let pool: Pool;
beforeAll(() => {
  pool = createTestPool(2);
});
afterAll(() => pool.end());
beforeEach(() => resetDb(pool));

describe('seed', () => {
  it('copies catalog prices into departure_cabins', async () => {
    await seedDatabase(pool);
    const { rows } = await pool.query(
      'select cabin, price_minor::int as price, total from departure_cabins',
    );
    expect(rows).toHaveLength(DEPARTURES.length * CABIN_CODES.length);
    for (const row of rows) {
      expect(row.price).toBe(CABINS[row.cabin as keyof typeof CABINS].pricePerCabinMinor);
      expect(row.total).toBe(CABIN_INVENTORY[row.cabin as keyof typeof CABIN_INVENTORY]);
    }
  });

  it('is idempotent and restores catalog prices on re-run', async () => {
    await seedDatabase(pool);
    await pool.query('update departure_cabins set price_minor = 1');
    await seedDatabase(pool);
    const counts = await pool.query(
      'select (select count(*) from departures)::int as d, (select count(*) from departure_cabins)::int as c',
    );
    expect(counts.rows[0]).toEqual({ d: DEPARTURES.length, c: DEPARTURES.length * 3 });
    const bad = await pool.query('select 1 from departure_cabins where price_minor = 1');
    expect(bad.rowCount).toBe(0);
  });

  it('stores dates as plain strings from 2031 and 2032', async () => {
    await seedDatabase(pool);
    const { rows } = await pool.query(
      "select code, launch_date::text as launch, return_date::text as ret from departures where code = 'VO-31-03'",
    );
    expect(rows[0]).toEqual({ code: 'VO-31-03', launch: '2031-03-14', ret: '2031-03-21' });
  });
});
