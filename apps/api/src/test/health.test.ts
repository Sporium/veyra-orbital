import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { createPool } from '../db/client';
import type { Logger } from '../lib/logger';
import { createTestPool, testApp, testEnv } from './helpers';

const pool = createTestPool(2);
afterAll(() => pool.end());

describe('GET /api/health', () => {
  it('reports ok with db status, version and time', async () => {
    const res = await testApp(pool, { GIT_SHA: 'abc123' }).request('/api/health');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { time: string };
    expect(body).toMatchObject({ status: 'ok', db: 'ok', version: 'abc123' });
    expect(new Date(body.time).toString()).not.toBe('Invalid Date');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  it('reports degraded with 503 when the database is unreachable', async () => {
    const dead = createPool('postgres://veyra:veyra@127.0.0.1:1/none', 1);
    dead.on('error', () => {});
    const app = createApp({
      env: testEnv(),
      pool: dead,
      logger: { info() {}, warn() {}, error() {} },
    });
    const res = await app.request('/api/health');
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ status: 'degraded', db: 'down' });
    await dead.end();
  });

  it('logs the resolved client ip once per process', async () => {
    const events: { event: string; fields?: Record<string, unknown> }[] = [];
    const logger: Logger = {
      info: (event, fields) => events.push({ event, fields }),
      warn() {},
      error() {},
    };
    const app = createApp({ env: testEnv(), pool, logger });
    const headers = { 'X-Forwarded-For': '9.9.9.9, 203.0.113.7' };
    await app.request('/api/health', { headers });
    await app.request('/api/health', { headers });
    const logged = events.filter((e) => e.event === 'client_ip_resolved');
    expect(logged).toHaveLength(1);
    expect(logged[0]?.fields).toMatchObject({ ip: '203.0.113.7', hops: 1 });
  });
});
