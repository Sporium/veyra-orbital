import { apiErrorSchema } from '@veyra/shared';
import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { onError } from '../middleware/errors';
import { rateLimit } from '../middleware/rate-limit';
import { silentLogger } from '../lib/logger';
import type { AppEnv } from '../types';

function build(max: number, clock: { t: number }, hops = 1) {
  const app = new Hono<AppEnv>();
  app.use('*', async (c, next) => {
    c.set('requestId', 'test');
    c.set('logger', silentLogger);
    await next();
  });
  app.use('*', rateLimit({ name: 'x', windowMs: 60_000, max, hops, now: () => clock.t }));
  app.get('/', (c) => c.text('ok'));
  app.onError(onError);
  return app;
}

const from = (ip: string) => ({ headers: { 'X-Forwarded-For': ip } });

describe('rateLimit', () => {
  it('allows up to max, then answers 429 with Retry-After and retryAfterSeconds', async () => {
    const clock = { t: 1_000_000 };
    const app = build(2, clock);
    expect((await app.request('/', from('1.1.1.1'))).status).toBe(200);
    expect((await app.request('/', from('1.1.1.1'))).status).toBe(200);
    clock.t += 18_000;
    const res = await app.request('/', from('1.1.1.1'));
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('42');
    const { error } = apiErrorSchema.parse(await res.json());
    expect(error).toMatchObject({ code: 'RATE_LIMITED', retryAfterSeconds: 42 });
  });

  it('keeps separate buckets per client ip', async () => {
    const app = build(1, { t: 0 });
    expect((await app.request('/', from('1.1.1.1'))).status).toBe(200);
    expect((await app.request('/', from('2.2.2.2'))).status).toBe(200);
    expect((await app.request('/', from('1.1.1.1'))).status).toBe(429);
  });

  it('starts a fresh window after the old one expires', async () => {
    const clock = { t: 0 };
    const app = build(1, clock);
    await app.request('/', from('1.1.1.1'));
    expect((await app.request('/', from('1.1.1.1'))).status).toBe(429);
    clock.t += 60_001;
    expect((await app.request('/', from('1.1.1.1'))).status).toBe(200);
  });

  it('cannot be dodged by spoofing the left-most X-Forwarded-For entry', async () => {
    const app = build(2, { t: 0 });
    const hit = (spoof: string) => app.request('/', from(`${spoof}, 203.0.113.7`));
    expect((await hit('9.9.9.1')).status).toBe(200);
    expect((await hit('9.9.9.2')).status).toBe(200);
    expect((await hit('9.9.9.3')).status).toBe(429);
  });

  it('shares one bucket per real client even when entries to its left vary, but not across clients', async () => {
    const app = build(1, { t: 0 });
    expect((await app.request('/', from('1.1.1.1, 203.0.113.7'))).status).toBe(200);
    expect((await app.request('/', from('1.1.1.1, 203.0.113.8'))).status).toBe(200);
    expect((await app.request('/', from('1.1.1.1, 203.0.113.7'))).status).toBe(429);
  });
});
