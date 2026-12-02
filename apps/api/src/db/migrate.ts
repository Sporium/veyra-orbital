import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { Pool } from 'pg';
import { parseEnv } from '../env';
import { createDb, createPool } from './client';

/** From `src/db/` the folder is two levels up, from the bundled `dist/` it is one. */
const MIGRATIONS_FOLDER = ['../../drizzle', '../drizzle']
  .map((relative) => fileURLToPath(new URL(relative, import.meta.url)))
  .find((folder) => existsSync(`${folder}/meta/_journal.json`));

export async function runMigrations(pool: Pool): Promise<void> {
  if (!MIGRATIONS_FOLDER) throw new Error('drizzle migrations folder not found');
  await migrate(createDb(pool), { migrationsFolder: MIGRATIONS_FOLDER });
}

/** Entry point for `pnpm db:migrate` and the container start command. */
async function main(): Promise<void> {
  const pool = createPool(parseEnv().DATABASE_URL, 1);
  try {
    await runMigrations(pool);
    process.stdout.write(`${JSON.stringify({ level: 'info', event: 'migrated' })}\n`);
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
