import { apiErrorSchema } from '@veyra/shared';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { silentLogger } from '../lib/logger';
import { testEnv } from './helpers';

const app = createApp({ env: testEnv(), logger: silentLogger });

describe('response envelope', () => {
  it('returns a structured NOT_FOUND with a request id, no-store and security headers', async () => {
    const res = await app.request('/api/does-not-exist');
    expect(res.status).toBe(404);
    const body = apiErrorSchema.parse(await res.json());
    expect(body.error.code).toBe('NOT_FOUND');
    expect(body.error.requestId).toBe(res.headers.get('X-Request-Id'));
    expect(res.headers.get('X-Request-Id')).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('gives each request its own id', async () => {
    const a = await app.request('/api/x');
    const b = await app.request('/api/x');
    expect(a.headers.get('X-Request-Id')).not.toBe(b.headers.get('X-Request-Id'));
  });
});
