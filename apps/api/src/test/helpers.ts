import { parseEnv, type Env } from '../env';

export function testEnv(overrides: Record<string, string> = {}): Env {
  return parseEnv({
    DATABASE_URL: 'postgres://veyra:veyra@localhost:5432/veyra_test',
    CORS_ORIGINS: 'http://localhost:5173',
    TRUSTED_PROXY_HOPS: '1',
    NODE_ENV: 'test',
    ...overrides,
  });
}
