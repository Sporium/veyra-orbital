import pg from 'pg';
import { createPool } from '../db/client';
import { runMigrations } from '../db/migrate';
import { testDatabaseUrl } from './database-url';

/** Creates the dedicated test database if needed and brings it to the latest migration. */
export default async function setup(): Promise<void> {
  const url = new URL(testDatabaseUrl());
  const name = url.pathname.slice(1);
  const admin = new pg.Client({ connectionString: new URL('/postgres', url).toString() });
  await admin.connect();
  try {
    const exists = await admin.query('select 1 from pg_database where datname = $1', [name]);
    if (exists.rowCount === 0) await admin.query(`create database "${name.replace(/"/g, '')}"`);
  } finally {
    await admin.end();
  }
  const pool = createPool(url.toString(), 1);
  try {
    await runMigrations(pool);
  } finally {
    await pool.end();
  }
}
