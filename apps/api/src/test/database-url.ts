const DEFAULT_URL = 'postgres://veyra:veyra@localhost:5432/veyra';

/**
 * Tests never touch the dev database: `TEST_DATABASE_URL` wins, otherwise `DATABASE_URL` with the
 * database name suffixed `_test` (CI already points at `veyra_test`, which is kept as is).
 */
export function testDatabaseUrl(): string {
  const explicit = process.env.TEST_DATABASE_URL;
  if (explicit) return explicit;
  const url = new URL(process.env.DATABASE_URL ?? DEFAULT_URL);
  if (!url.pathname.endsWith('_test')) url.pathname = `${url.pathname}_test`;
  return url.toString();
}
