import { describe, expect, it } from 'vitest';
import { bodyHashOf, defaultMakeKey, EMPTY_KEY_STATE, keyFor, type KeyState } from './idempotency';

const body = {
  departureId: '8d1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b',
  cabin: 'meridian',
  guests: 1,
  lead: { firstName: 'Ada', lastName: 'Lind' },
  website: '',
};

let n = 0;
const makeKey = () => `key-${++n}`;

describe('bodyHashOf', () => {
  it('is stable across key order and ignores the honeypot', async () => {
    const a = await bodyHashOf(body);
    const reordered = {
      website: 'bot',
      lead: { lastName: 'Lind', firstName: 'Ada' },
      guests: 1,
      cabin: 'meridian',
      departureId: body.departureId,
    };
    expect(await bodyHashOf(reordered)).toBe(a);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it('changes when any real field changes', async () => {
    expect(await bodyHashOf({ ...body, cabin: 'zenith' })).not.toBe(await bodyHashOf(body));
  });
});

describe('keyFor', () => {
  it('creates a key lazily on the first submit', () => {
    expect(keyFor(EMPTY_KEY_STATE, 'h1', makeKey)).toEqual({ key: 'key-1', rotated: false });
  });

  it('reuses the key when the body is unchanged, whatever the last outcome', () => {
    for (const lastOutcome of ['none', 'unknown', 'rejected'] as const) {
      const state: KeyState = { idempotencyKey: 'k', bodyHash: 'h1', lastOutcome };
      expect(keyFor(state, 'h1', makeKey)).toEqual({ key: 'k', rotated: false });
    }
  });

  it('keeps the key across an edit while the outcome is unknown (Q7 option A)', () => {
    const state: KeyState = { idempotencyKey: 'k', bodyHash: 'h1', lastOutcome: 'unknown' };
    expect(keyFor(state, 'h2', makeKey)).toEqual({ key: 'k', rotated: false });
  });

  it('rotates after a definitive rejection when the body changed', () => {
    const state: KeyState = { idempotencyKey: 'k', bodyHash: 'h1', lastOutcome: 'rejected' };
    const decision = keyFor(state, 'h2', makeKey);
    expect(decision.rotated).toBe(true);
    expect(decision.key).not.toBe('k');
  });

  it('rotates when nothing was ever sent under the old key and the body changed', () => {
    const state: KeyState = { idempotencyKey: 'k', bodyHash: 'h1', lastOutcome: 'none' };
    expect(keyFor(state, 'h2', makeKey).rotated).toBe(true);
  });
});

describe('defaultMakeKey', () => {
  it('falls back to a v4 UUID without crypto.randomUUID', () => {
    const orig = crypto.randomUUID;
    Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true });
    try {
      expect(defaultMakeKey()).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
    } finally {
      Object.defineProperty(crypto, 'randomUUID', { value: orig, configurable: true });
    }
  });
});
