import { describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { silentLogger } from '../lib/logger';
import { testEnv } from './helpers';

const app = createApp({ env: testEnv(), logger: silentLogger });
const origin = 'http://localhost:5173';

describe('CORS', () => {
  it('answers a preflight for the Idempotency-Key header from an allowed origin', async () => {
    const res = await app.request('/api/reservations', {
      method: 'OPTIONS',
      headers: {
        Origin: origin,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type,idempotency-key',
      },
    });
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(origin);
    expect(res.headers.get('Access-Control-Allow-Methods')).toBe('GET,POST,OPTIONS');
    expect(res.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type,Idempotency-Key');
    expect(res.headers.get('Access-Control-Max-Age')).toBe('600');
    expect(res.headers.get('Access-Control-Allow-Credentials')).toBeNull();
  });

  it('exposes Retry-After, Idempotent-Replayed and X-Request-Id on real responses', async () => {
    const res = await app.request('/api/nope', { headers: { Origin: origin } });
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(origin);
    expect(res.headers.get('Access-Control-Expose-Headers')).toBe(
      'Retry-After,Idempotent-Replayed,X-Request-Id',
    );
  });

  it('does not grant access to an origin outside the allowlist', async () => {
    const res = await app.request('/api/nope', { headers: { Origin: 'https://evil.example' } });
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
});
