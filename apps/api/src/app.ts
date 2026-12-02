import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import type { Pool } from 'pg';
import type { Env } from './env';
import { jsonLogger, type Logger } from './lib/logger';
import { onError, onNotFound } from './middleware/errors';
import { DEFAULT_RATE_LIMITS, type RateLimits } from './middleware/rate-limit';
import { requestId } from './middleware/request-id';
import { availabilityRoutes } from './routes/availability';
import { healthRoutes } from './routes/health';
import { reservationRoutes } from './routes/reservations';
import type { AppEnv } from './types';

export interface AppDeps {
  env: Env;
  pool: Pool;
  logger?: Logger;
  limits?: RateLimits;
  now?: () => number;
}

/** Pure composition of the app: no port, no globals, so tests drive it with `app.request()`. */
export function createApp(deps: AppDeps) {
  const { env } = deps;
  const logger = deps.logger ?? jsonLogger;
  const limits = deps.limits ?? DEFAULT_RATE_LIMITS;
  const app = new Hono<AppEnv>().basePath('/api');

  app.use('*', requestId());
  app.use('*', async (c, next) => {
    c.set('logger', logger);
    const started = performance.now();
    await next();
    logger.info('request', {
      requestId: c.get('requestId'),
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      ms: Math.round(performance.now() - started),
    });
  });
  app.use('*', secureHeaders());
  app.use(
    '*',
    cors({
      origin: env.CORS_ORIGINS,
      allowMethods: ['GET', 'POST', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Idempotency-Key'],
      exposeHeaders: ['Retry-After', 'Idempotent-Replayed', 'X-Request-Id'],
      maxAge: 600,
      credentials: false,
    }),
  );
  // Every API response is uncacheable, so a refetch can never see a stale seat count.
  app.use('*', async (c, next) => {
    await next();
    c.res.headers.set('Cache-Control', 'no-store');
  });

  app.route('/health', healthRoutes(deps.pool, env));
  app.route('/availability', availabilityRoutes(deps.pool, env, limits, deps.now));
  app.route('/reservations', reservationRoutes(deps.pool, env, limits, deps.now));

  app.onError(onError);
  app.notFound(onNotFound);
  return app;
}

export type App = ReturnType<typeof createApp>;
