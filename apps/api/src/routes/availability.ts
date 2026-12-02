import { Hono } from 'hono';
import type { Pool } from 'pg';
import { readAvailability } from '../services/availability';
import type { AppEnv } from '../types';

/** `Cache-Control: no-store` is applied to every API response by the app. */
export function availabilityRoutes(pool: Pool) {
  return new Hono<AppEnv>().get('/', async (c) => c.json(await readAvailability(pool)));
}
