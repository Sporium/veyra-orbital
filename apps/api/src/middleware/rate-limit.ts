import type { MiddlewareHandler } from 'hono';
import { clientIpOf } from '../lib/client-ip';
import { AppError } from '../lib/app-error';
import type { AppEnv } from '../types';

export interface RateLimitOptions {
  /** Distinguishes buckets so one client can hold several limits (per minute, per hour, per route). */
  name: string;
  windowMs: number;
  max: number;
  hops: number;
  now?: () => number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * Fixed-window counter in memory, keyed by client IP and bucket name. Per instance: README names
 * a shared store as the scale path. Over the limit it answers 429 with `Retry-After` and
 * `retryAfterSeconds`.
 */
export function rateLimit(options: RateLimitOptions): MiddlewareHandler<AppEnv> {
  const { name, windowMs, max, hops } = options;
  const now = options.now ?? Date.now;
  const buckets = new Map<string, Bucket>();
  let nextSweep = now() + windowMs;

  return async (c, next) => {
    const time = now();
    if (time >= nextSweep) {
      for (const [key, bucket] of buckets) if (bucket.resetAt <= time) buckets.delete(key);
      nextSweep = time + windowMs;
    }

    const key = `${name}:${clientIpOf(c, hops)}`;
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= time) {
      bucket = { count: 0, resetAt: time + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;

    if (bucket.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - time) / 1000));
      throw new AppError(
        'RATE_LIMITED',
        'Too many attempts. Try again shortly.',
        { retryAfterSeconds },
        { 'Retry-After': String(retryAfterSeconds) },
      );
    }
    await next();
  };
}

export interface RateLimits {
  availabilityPerMinute: number;
  reservationsPerMinute: number;
  reservationsPerHour: number;
}

/** GET /availability 60/min; POST /reservations 5/min and 20/h per client IP. */
export const DEFAULT_RATE_LIMITS: RateLimits = {
  availabilityPerMinute: 60,
  reservationsPerMinute: 5,
  reservationsPerHour: 20,
};
