import { Hono } from 'hono';
import type { Pool } from 'pg';
import type { Env } from '../env';
import { rateLimit, type RateLimits } from '../middleware/rate-limit';
import { readAvailability } from '../services/availability';
import type { AppEnv } from '../types';

/** `Cache-Control: no-store` is applied to every API response by the app. */
export function availabilityRoutes(pool: Pool, env: Env, limits: RateLimits, now?: () => number) {
  return new Hono<AppEnv>().get(
    '/',
    rateLimit({
      name: 'availability',
      windowMs: 60_000,
      max: limits.availabilityPerMinute,
      hops: env.TRUSTED_PROXY_HOPS,
      now,
    }),
    async (c) => c.json(await readAvailability(pool)),
  );
}
