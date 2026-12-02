import { fileURLToPath } from 'node:url';
import { CABIN_CODES, CABINS, type CabinCode } from '@veyra/shared';
import { eq, sql } from 'drizzle-orm';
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

/**
 * Default (container start): insert-only. Missing departures and cabin rows are created; existing
 * rows are left untouched so operator changes made in psql (total = 0 to stop sales, a price
 * override) survive restarts.
 * With `sync: true` (`pnpm db:sync-catalog`): also overwrite dates, totals and prices from the
 * catalog. Run it deliberately.
 */
export async function seedDatabase(pool: Pool, options: { sync?: boolean } = {}): Promise<void> {
  const sync = options.sync ?? false;
  const db = createDb(pool);
  await db.transaction(async (tx) => {
    for (const departure of DEPARTURES) {
      const inserted = sync
        ? await tx
            .insert(departures)
            .values(departure)
            .onConflictDoUpdate({
              target: departures.code,
              set: { launchDate: departure.launchDate, returnDate: departure.returnDate },
            })
            .returning({ id: departures.id })
        : await tx
            .insert(departures)
            .values(departure)
            .onConflictDoNothing({ target: departures.code })
            .returning({ id: departures.id });
      const id =
        inserted[0]?.id ??
        (
          await tx
            .select({ id: departures.id })
            .from(departures)
            .where(eq(departures.code, departure.code))
        )[0]?.id;
      if (!id) throw new Error(`seed failed for ${departure.code}`);
      for (const cabin of CABIN_CODES) {
        const values = {
          departureId: id,
          cabin,
          total: CABIN_INVENTORY[cabin],
          priceMinor: CABINS[cabin].pricePerCabinMinor,
        };
        const target = [departureCabins.departureId, departureCabins.cabin];
        if (sync) {
          await tx
            .insert(departureCabins)
            .values(values)
            .onConflictDoUpdate({
              target,
              set: { total: sql`excluded.total`, priceMinor: sql`excluded.price_minor` },
            });
        } else {
          await tx.insert(departureCabins).values(values).onConflictDoNothing({ target });
        }
      }
    }
  });
}

async function main(): Promise<void> {
  const pool = createPool(parseEnv().DATABASE_URL, 1);
  try {
    const sync = process.argv.includes('--sync');
    await seedDatabase(pool, { sync });
    process.stdout.write(
      `${JSON.stringify({ level: 'info', event: sync ? 'catalog-synced' : 'seeded' })}\n`,
    );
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
