import type { Pool } from 'pg';
import { createPool } from '../db/client';
import { parseEnv, type Env } from '../env';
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
