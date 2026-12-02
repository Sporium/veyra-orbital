import { describe, expect, it } from 'vitest';
import { parseEnv } from '../env';

describe('parseEnv', () => {
  it('applies defaults and splits CORS_ORIGINS', () => {
    const env = parseEnv({
      DATABASE_URL: 'postgres://u:p@localhost:5432/db',
      CORS_ORIGINS: 'http://localhost:5173, https://veyra.example ,',
    });
    expect(env.PORT).toBe(3001);
    expect(env.TRUSTED_PROXY_HOPS).toBe(1);
    expect(env.GIT_SHA).toBe('dev');
    expect(env.NODE_ENV).toBe('development');
    expect(env.CORS_ORIGINS).toEqual(['http://localhost:5173', 'https://veyra.example']);
  });

  it('coerces numeric values', () => {
    const env = parseEnv({ DATABASE_URL: 'x', PORT: '8080', TRUSTED_PROXY_HOPS: '2' });
    expect(env.PORT).toBe(8080);
    expect(env.TRUSTED_PROXY_HOPS).toBe(2);
  });

  it('fails fast when DATABASE_URL is missing or hop count is invalid', () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
    expect(() => parseEnv({ DATABASE_URL: 'x', TRUSTED_PROXY_HOPS: '-1' })).toThrow(
      /TRUSTED_PROXY_HOPS/,
    );
  });

  it('requires CORS_ORIGINS in production', () => {
    const base = { DATABASE_URL: 'x', NODE_ENV: 'production' };
    expect(() => parseEnv(base)).toThrow(/CORS_ORIGINS: must list at least one allowed origin/);
    expect(() => parseEnv({ ...base, CORS_ORIGINS: ' , ' })).toThrow(/CORS_ORIGINS/);
    expect(parseEnv({ ...base, CORS_ORIGINS: 'https://veyra.example' }).CORS_ORIGINS).toEqual([
      'https://veyra.example',
    ]);
    expect(parseEnv({ DATABASE_URL: 'x' }).CORS_ORIGINS).toEqual([]);
  });
});
