import type { Pool } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestPool, resetDb } from './helpers';

let pool: Pool;
beforeAll(() => {
  pool = createTestPool(2);
});
afterAll(() => pool.end());
beforeEach(() => resetDb(pool));

async function departure(code = 'VO-31-03', launch = '2031-03-14', ret = '2031-03-21') {
  const { rows } = await pool.query(
    'insert into departures (code, launch_date, return_date) values ($1, $2, $3) returning id',
    [code, launch, ret],
  );
  return rows[0].id as string;
}

async function reserve(departureId: string, over: Record<string, unknown> = {}) {
  const v = {
    reference: `VO-31-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    cabin: 'meridian',
    guests: 1,
    email: 'ada@lind.se',
    status: 'held',
    key: crypto.randomUUID(),
    ...over,
  };
  return pool.query(
    `insert into reservations (reference, departure_id, cabin, guests, lead_first_name, lead_last_name,
       lead_email, lead_country, lead_dob, total_minor, status, idempotency_key, request_hash)
     values ($1, $2, $3, $4, 'Ada', 'Lind', $5, 'SE', '1980-04-02', 100, $6, $7, 'h')`,
    [v.reference, departureId, v.cabin, v.guests, v.email, v.status, v.key],
  );
}

describe('constraints migration', () => {
  it('rejects a return date that is not after launch', async () => {
    await expect(departure('X', '2031-03-14', '2031-03-14')).rejects.toMatchObject({
      constraint: 'departures_dates_check',
    });
  });

  it('rejects unknown cabins, bad guest counts and statuses', async () => {
    const id = await departure();
    await expect(reserve(id, { cabin: 'suite' })).rejects.toMatchObject({ code: '23514' });
    await expect(reserve(id, { guests: 3 })).rejects.toMatchObject({ code: '23514' });
    await expect(reserve(id, { status: 'lost' })).rejects.toMatchObject({ code: '23514' });
  });

  it('allows one active reservation per email per departure, case-insensitively', async () => {
    const id = await departure();
    await reserve(id);
    await expect(reserve(id, { email: 'ADA@lind.se' })).rejects.toMatchObject({
      code: '23505',
      constraint: 'reservations_active_email_per_departure',
    });
  });

  it('frees the email once the reservation is cancelled, and across departures', async () => {
    const id = await departure();
    await reserve(id, { status: 'cancelled' });
    await reserve(id);
    const other = await departure('VO-31-06', '2031-06-20', '2031-06-27');
    await reserve(other);
  });

  it('keeps idempotency keys unique under the contract constraint name', async () => {
    const id = await departure();
    const key = crypto.randomUUID();
    await reserve(id, { key });
    await expect(reserve(id, { key, email: 'other@lind.se' })).rejects.toMatchObject({
      constraint: 'reservations_idempotency_key_key',
    });
  });
});
