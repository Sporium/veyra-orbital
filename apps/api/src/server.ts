import { serve } from '@hono/node-server';
import { createApp } from './app';
import { createPool } from './db/client';
import { parseEnv } from './env';
import { jsonLogger } from './lib/logger';

const env = parseEnv();
const pool = createPool(env.DATABASE_URL);
pool.on('error', (error) => jsonLogger.error('pool_error', { message: error.message }));

const app = createApp({ env, pool });
const server = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  jsonLogger.info('listening', {
    port: info.port,
    version: env.GIT_SHA,
    hops: env.TRUSTED_PROXY_HOPS,
  });
});

let closing = false;
function shutdown(signal: string): void {
  if (closing) return;
  closing = true;
  jsonLogger.info('shutdown', { signal });
  // Stop taking connections, let in-flight requests finish, then release the pool.
  const force = setTimeout(() => process.exit(1), 10_000);
  force.unref();
  server.close(() => {
    pool
      .end()
      .catch(() => undefined)
      .finally(() => process.exit(0));
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
