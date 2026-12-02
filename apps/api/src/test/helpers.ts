import type { Pool } from 'pg';
import { createApp, type AppDeps } from '../app';
import { createPool } from '../db/client';
import { parseEnv, type Env } from '../env';
import { silentLogger } from '../lib/logger';
import { testDatabaseUrl } from './database-url';

export function testEnv(overrides: Record<string, string> = {}): Env {
  return parseEnv({
    DATABASE_URL: testDatabaseUrl(),
    CORS_ORIGINS: 'http://localhost:5173',
    TRUSTED_PROXY_HOPS: '1',
    NODE_ENV: 'test',
    ...overrides,
  });
}

export function createTestPool(max = 10): Pool {
  return createPool(testDatabaseUrl(), max);
}

/** Empties every table so each test starts from a known state. */
export async function resetDb(pool: Pool): Promise<void> {
  await pool.query('truncate reservations, departure_cabins, departures restart identity cascade');
}

/** Limits are lifted by default so ordinary tests can post freely; rate-limit tests pass their own. */
const UNLIMITED = {
  availabilityPerMinute: 1_000_000,
  reservationsPerMinute: 1_000_000,
  reservationsPerHour: 1_000_000,
};

export function testApp(
  pool: Pool,
  envOverrides: Record<string, string> = {},
  extra: Partial<AppDeps> = {},
) {
  return createApp({
    env: testEnv(envOverrides),
    pool,
    logger: silentLogger,
    limits: UNLIMITED,
    ...extra,
  });
}

export interface PostOptions {
  key?: string | null;
  headers?: Record<string, string>;
  raw?: string;
  ip?: string;
}

/** POST /api/reservations with a fresh idempotency key unless told otherwise. */
export function postReservation(
  app: ReturnType<typeof testApp>,
  body: unknown,
  { key = crypto.randomUUID(), headers = {}, raw, ip }: PostOptions = {},
) {
  const h: Record<string, string> = { 'Content-Type': 'application/json', ...headers };
  if (key) h['Idempotency-Key'] = key;
  if (ip) h['X-Forwarded-For'] = ip;
  return app.request('/api/reservations', {
    method: 'POST',
    headers: h,
    body: raw ?? JSON.stringify(body),
  });
}

/** Id of the seeded departure with the given code. */
export async function departureId(pool: Pool, code = 'VO-31-03'): Promise<string> {
  const { rows } = await pool.query('select id from departures where code = $1', [code]);
  return rows[0].id as string;
}
