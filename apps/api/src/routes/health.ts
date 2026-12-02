import { Hono } from 'hono';
import type { Pool } from 'pg';
import type { Env } from '../env';
import { clientIpOf } from '../lib/client-ip';
import type { AppEnv } from '../types';

const DB_TIMEOUT_MS = 1000;

async function dbIsUp(pool: Pool): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      pool.query('select 1'),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('db timeout')), DB_TIMEOUT_MS);
      }),
    ]);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export function healthRoutes(pool: Pool, env: Env) {
  let loggedIp = false;
  return new Hono<AppEnv>().get('/', async (c) => {
    if (!loggedIp) {
      // Once per process: compare with the caller's real IP to verify TRUSTED_PROXY_HOPS.
      loggedIp = true;
      c.get('logger').info('client_ip_resolved', {
        ip: clientIpOf(c, env.TRUSTED_PROXY_HOPS),
        forwardedFor: c.req.header('x-forwarded-for') ?? null,
        hops: env.TRUSTED_PROXY_HOPS,
      });
    }
    const up = await dbIsUp(pool);
    const body = {
      status: up ? 'ok' : 'degraded',
      db: up ? 'ok' : 'down',
      version: env.GIT_SHA,
      time: new Date().toISOString(),
    };
    return c.json(body, up ? 200 : 503);
  });
}
