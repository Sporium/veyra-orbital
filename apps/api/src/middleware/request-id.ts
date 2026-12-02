import type { MiddlewareHandler } from 'hono';
import { ulid } from '../lib/ulid';
import type { AppEnv } from '../types';

/** Gives every request a fresh id, exposed to handlers and echoed as `X-Request-Id`. */
export const requestId = (): MiddlewareHandler<AppEnv> => async (c, next) => {
  const id = ulid();
  c.set('requestId', id);
  await next();
  c.res.headers.set('X-Request-Id', id);
};
