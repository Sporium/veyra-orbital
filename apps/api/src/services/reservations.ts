import {
  quoteTotalMinor,
  type CabinCode,
  type Reservation,
  type ReservationResponse,
} from '@veyra/shared';
import type { Pool, PoolClient } from 'pg';
import type { Queryable } from './availability';
import { AppError } from '../lib/app-error';
import { generateReference } from '../lib/reference';
import { readCabinCounts } from './availability';

export interface CreateReservationInput {
  idempotencyKey: string;
  requestHash: string;
  data: Reservation;
}

export interface CreateReservationResult {
  replayed: boolean;
  body: ReservationResponse;
}

interface ReservationRow {
  id: string;
  reference: string;
  status: 'held' | 'confirmed' | 'cancelled';
  cabin: CabinCode;
  guests: number;
  total_minor: string;
  lead_email: string;
  created_at: Date;
  request_hash: string;
  code: string;
  launch_date: string;
  return_date: string;
}

export function toResponse(row: ReservationRow): ReservationResponse {
  return {
    reservation: {
      id: row.id,
      reference: row.reference,
      status: row.status,
      departure: { code: row.code, launchDate: row.launch_date, returnDate: row.return_date },
      cabin: row.cabin,
      guests: Number(row.guests),
      totalMinor: Number(row.total_minor),
      currency: 'VC',
      leadEmail: row.lead_email,
      createdAt: row.created_at.toISOString(),
    },
  };
}

const RESERVATION_SELECT = `
  select r.id, r.reference, r.status, r.cabin, r.guests, r.total_minor, r.lead_email, r.created_at,
         r.request_hash, d.code, d.launch_date::text as launch_date, d.return_date::text as return_date
    from reservations r join departures d on d.id = r.departure_id`;

async function findByKey(q: Queryable, key: string): Promise<ReservationRow | undefined> {
  const { rows } = await q.query(`${RESERVATION_SELECT} where r.idempotency_key = $1`, [key]);
  return rows[0] as ReservationRow | undefined;
}

/** Same key and same hash is a replay of the stored row. Same key, other hash is a 422. */
function resolveExisting(row: ReservationRow, requestHash: string): CreateReservationResult {
  if (row.request_hash === requestHash) return { replayed: true, body: toResponse(row) };
  throw new AppError(
    'IDEMPOTENCY_KEY_REUSED',
    'This request was already completed with different details.',
    {
      existing: {
        reference: row.reference,
        status: row.status,
        departureCode: row.code,
        launchDate: row.launch_date,
        cabin: row.cabin,
        guests: Number(row.guests),
      },
    },
  );
}

async function rollback(client: PoolClient): Promise<void> {
  await client.query('rollback').catch(() => undefined);
}

function isUniqueViolation(error: unknown, constraint?: string): boolean {
  const e = error as { code?: string; constraint?: string };
  return e?.code === '23505' && (constraint === undefined || e.constraint === constraint);
}

/**
 * THE booking transaction (READ COMMITTED). The `FOR UPDATE` lock on the departure_cabins row
 * serialises every booking for one cabin on one departure, so the capacity count is exact.
 */
export async function createReservation(
  pool: Pool,
  input: CreateReservationInput,
): Promise<CreateReservationResult> {
  const { data, idempotencyKey, requestHash } = input;

  // 1. Fast path, no transaction: a retry of a finished request never touches the lock.
  const earlier = await findByKey(pool, idempotencyKey);
  if (earlier) return resolveExisting(earlier, requestHash);

  const client = await pool.connect();
  try {
    await client.query('begin');

    const lock = await client.query(
      `select dc.total, dc.price_minor, d.status, d.code, d.launch_date::text as launch_date,
              d.return_date::text as return_date
         from departure_cabins dc join departures d on d.id = dc.departure_id
        where dc.departure_id = $1 and dc.cabin = $2
          for update of dc`,
      [data.departureId, data.cabin],
    );
    const locked = lock.rows[0];
    if (!locked) {
      await rollback(client);
      throw new AppError('DEPARTURE_NOT_FOUND', 'That departure does not exist.');
    }
    // 4. Re-check after the lock. Each READ COMMITTED statement sees a fresh snapshot, so a
    // same-key request that committed while we waited is visible now. Without this, a retry that
    // queued behind its own first attempt would find the seat taken and report CABIN_SOLD_OUT.
    const raced = await findByKey(client, idempotencyKey);
    if (raced) {
      await rollback(client);
      return resolveExisting(raced, requestHash);
    }

    if (locked.status !== 'open') {
      await rollback(client);
      throw new AppError('DEPARTURE_CLOSED', 'That departure is closed for reservations.');
    }

    const taken = await client.query(
      `select count(*) as active from reservations
        where departure_id = $1 and cabin = $2 and status <> 'cancelled'`,
      [data.departureId, data.cabin],
    );
    if (Number(taken.rows[0].active) >= Number(locked.total)) {
      const cabins = await readCabinCounts(client, data.departureId);
      await rollback(client);
      throw new AppError('CABIN_SOLD_OUT', 'That cabin just sold out.', {
        departureId: data.departureId,
        cabin: data.cabin,
        cabins,
      });
    }

    const totalMinor = quoteTotalMinor({
      pricePerCabinMinor: Number(locked.price_minor),
      guests: data.guests,
    });

    let inserted;
    try {
      inserted = await client.query(
        `insert into reservations
           (reference, departure_id, cabin, guests, lead_first_name, lead_last_name, lead_email,
            lead_phone, lead_country, lead_dob, companion, notes, total_minor, idempotency_key,
            request_hash)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         returning id, reference, status, cabin, guests, total_minor, lead_email, created_at,
                   request_hash`,
        [
          generateReference(locked.launch_date),
          data.departureId,
          data.cabin,
          data.guests,
          data.lead.firstName,
          data.lead.lastName,
          data.lead.email,
          data.lead.phone ?? null,
          data.lead.country,
          data.lead.dateOfBirth,
          data.companion ? JSON.stringify(data.companion) : null,
          data.notes ?? null,
          totalMinor,
          idempotencyKey,
          requestHash,
        ],
      );
    } catch (error) {
      // The transaction is aborted: roll back before any further statement.
      await rollback(client);
      if (isUniqueViolation(error)) {
        // Same key on another cabin row, so the lock did not serialise it (the key constraint, or
        // the email index when both are violated). Re-read on a fresh statement, outside the
        // aborted transaction, on this same connection so the request never holds two.
        const winner = await findByKey(client, idempotencyKey);
        if (winner) return resolveExisting(winner, requestHash);
      }
      if (isUniqueViolation(error, 'reservations_active_email_per_departure')) {
        throw new AppError(
          'DUPLICATE_RESERVATION',
          'This email already holds a reservation on that departure.',
        );
      }
      throw error;
    }

    await client.query('commit');
    const row = {
      ...inserted.rows[0],
      code: locked.code,
      launch_date: locked.launch_date,
      return_date: locked.return_date,
    };
    return { replayed: false, body: toResponse(row) };
  } catch (error) {
    await rollback(client);
    throw error;
  } finally {
    client.release();
  }
}
