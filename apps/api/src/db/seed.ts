import { fileURLToPath } from 'node:url';
import { CABIN_CODES, CABINS, type CabinCode } from '@veyra/shared';
import { sql } from 'drizzle-orm';
import type { Pool } from 'pg';
import { parseEnv } from '../env';
import { createDb, createPool } from './client';
import { departureCabins, departures } from './schema';

/** Week-long stays: code is VO-<launch year>-<launch month>. */
export const DEPARTURES = [
  { code: 'VO-31-03', launchDate: '2031-03-14', returnDate: '2031-03-21' },
  { code: 'VO-31-06', launchDate: '2031-06-20', returnDate: '2031-06-27' },
  { code: 'VO-31-09', launchDate: '2031-09-12', returnDate: '2031-09-19' },
  { code: 'VO-31-12', launchDate: '2031-12-05', returnDate: '2031-12-12' },
  { code: 'VO-32-03', launchDate: '2032-03-12', returnDate: '2032-03-19' },
  { code: 'VO-32-06', launchDate: '2032-06-18', returnDate: '2032-06-25' },
  { code: 'VO-32-09', launchDate: '2032-09-10', returnDate: '2032-09-17' },
  { code: 'VO-32-12', launchDate: '2032-12-03', returnDate: '2032-12-10' },
] as const;

/** Cabins on the station per departure. Prices come from the shared catalog, not from here. */
export const CABIN_INVENTORY: Readonly<Record<CabinCode, number>> = {
  horizon: 4,
  meridian: 2,
  zenith: 1,
};

/** Idempotent: re-running updates dates, totals and catalog prices, never duplicates rows. */
export async function seedDatabase(pool: Pool): Promise<void> {
  const db = createDb(pool);
  await db.transaction(async (tx) => {
    for (const departure of DEPARTURES) {
      const [row] = await tx
        .insert(departures)
        .values(departure)
        .onConflictDoUpdate({
          target: departures.code,
          set: { launchDate: departure.launchDate, returnDate: departure.returnDate },
        })
        .returning({ id: departures.id });
      if (!row) throw new Error(`seed failed for ${departure.code}`);
      for (const cabin of CABIN_CODES) {
        await tx
          .insert(departureCabins)
          .values({
            departureId: row.id,
            cabin,
            total: CABIN_INVENTORY[cabin],
            priceMinor: CABINS[cabin].pricePerCabinMinor,
          })
          .onConflictDoUpdate({
            target: [departureCabins.departureId, departureCabins.cabin],
            set: {
              total: sql`excluded.total`,
              priceMinor: sql`excluded.price_minor`,
            },
          });
      }
    }
  });
}

async function main(): Promise<void> {
  const pool = createPool(parseEnv().DATABASE_URL, 1);
  try {
    await seedDatabase(pool);
    process.stdout.write(`${JSON.stringify({ level: 'info', event: 'seeded' })}\n`);
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
