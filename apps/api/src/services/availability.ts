import {
  CABIN_CODES,
  deriveDepartureStatus,
  type AvailabilityResponse,
  type CabinAvailability,
  type CabinCode,
} from '@veyra/shared';
import type { QueryResult } from 'pg';

/** A pool, or a client inside a transaction. */
export interface Queryable {
  query: (text: string, values?: unknown[]) => Promise<QueryResult>;
}

interface CabinRow {
  departure_id: string;
  cabin: CabinCode;
  total: number;
  price_minor: string;
  active: string;
}

const ORDER = new Map(CABIN_CODES.map((code, index) => [code, index]));

function toCabin(row: CabinRow): CabinAvailability {
  const cabinsTotal = Number(row.total);
  const cabinsRemaining = Math.max(0, cabinsTotal - Number(row.active));
  return {
    cabin: row.cabin,
    cabinsTotal,
    cabinsRemaining,
    pricePerCabinMinor: Number(row.price_minor),
  };
}

/** Remaining = total minus active (non-cancelled) reservations for that departure and cabin. */
const CABIN_ROWS = `
  select dc.departure_id, dc.cabin, dc.total, dc.price_minor,
         (select count(*) from reservations r
           where r.departure_id = dc.departure_id and r.cabin = dc.cabin and r.status <> 'cancelled') as active
    from departure_cabins dc`;

/** Fresh counts for every cabin of one departure, read on the given connection. */
export async function readCabinCounts(
  q: Queryable,
  departureId: string,
): Promise<{ cabin: CabinCode; cabinsRemaining: number }[]> {
  const { rows } = await q.query(`${CABIN_ROWS} where dc.departure_id = $1`, [departureId]);
  return (rows as CabinRow[])
    .map(toCabin)
    .sort((a, b) => (ORDER.get(a.cabin) ?? 0) - (ORDER.get(b.cabin) ?? 0))
    .map(({ cabin, cabinsRemaining }) => ({ cabin, cabinsRemaining }));
}

export async function readAvailability(
  q: Queryable,
  now = new Date(),
): Promise<AvailabilityResponse> {
  const [departureResult, cabinResult] = await Promise.all([
    q.query(
      `select id, code, launch_date::text as launch_date, return_date::text as return_date, status
         from departures order by launch_date, code`,
    ),
    q.query(CABIN_ROWS),
  ]);
  const cabinsByDeparture = new Map<string, CabinAvailability[]>();
  for (const row of cabinResult.rows as CabinRow[]) {
    const list = cabinsByDeparture.get(row.departure_id) ?? [];
    list.push(toCabin(row));
    cabinsByDeparture.set(row.departure_id, list);
  }
  return {
    generatedAt: now.toISOString(),
    currency: 'VC',
    departures: departureResult.rows.map((d) => {
      const cabins = (cabinsByDeparture.get(d.id) ?? []).sort(
        (a, b) => (ORDER.get(a.cabin) ?? 0) - (ORDER.get(b.cabin) ?? 0),
      );
      return {
        id: d.id,
        code: d.code,
        launchDate: d.launch_date,
        returnDate: d.return_date,
        status: deriveDepartureStatus(d.status, cabins),
        cabins,
      };
    }),
  };
}
