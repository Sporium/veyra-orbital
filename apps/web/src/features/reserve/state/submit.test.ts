import { describe, expect, it, vi } from 'vitest';
import { ApiError, type CreateReservationResult } from '../../../lib/api';
import { emptyDraft, type Draft } from './draftStorage';
import { submitReservation } from './submit';

const parsed = { departureId: 'd', cabin: 'meridian', guests: 1, website: '' };
const ok = {
  replayed: false,
  reservation: { reference: 'VO-31-AAAAAA' },
} as CreateReservationResult;

const err = (
  code: ApiError['code'],
  extra: Partial<ConstructorParameters<typeof ApiError>[0]> = {},
) => new ApiError({ code, message: code, ...extra });

function run(send: () => Promise<CreateReservationResult>, draft: Draft = emptyDraft()) {
  const saved: Draft[] = [];
  const promise = submitReservation(parsed, draft, {
    send: send as never,
    makeKey: () => 'new-key',
    save: (d) => saved.push(d),
  });
  return { promise, saved };
}

describe('submitReservation', () => {
  it('persists the key as unknown BEFORE the request leaves', async () => {
    let atSend: Draft | undefined;
    const { promise, saved } = run(() => {
      atSend = saved.at(-1);
      return Promise.resolve(ok);
    });
    await promise;
    expect(atSend?.key).toMatchObject({ idempotencyKey: 'new-key', lastOutcome: 'unknown' });
  });

  it('returns success and sends the generated key', async () => {
    const send = vi.fn().mockResolvedValue(ok);
    const r = await submitReservation(parsed, emptyDraft(), {
      send,
      makeKey: () => 'k1',
      save: () => {},
    });
    expect(r.outcome.kind).toBe('success');
    expect(send).toHaveBeenCalledWith(parsed, 'k1');
  });

  it('network failure is an unknown outcome and keeps the key', async () => {
    const { promise } = run(() => Promise.reject(err('NETWORK', { outcomeUnknown: true })));
    const r = await promise;
    expect(r.outcome.kind).toBe('unknown');
    expect(r.key).toMatchObject({ idempotencyKey: 'new-key', lastOutcome: 'unknown' });
  });

  it('5xx is unknown, a definitive 4xx is rejected', async () => {
    const a = await run(() =>
      Promise.reject(err('INTERNAL', { status: 500, outcomeUnknown: true })),
    ).promise;
    expect(a.key.lastOutcome).toBe('unknown');
    const b = await run(() => Promise.reject(err('DUPLICATE_RESERVATION', { status: 409 })))
      .promise;
    expect(b.outcome.kind).toBe('duplicate');
    expect(b.key.lastOutcome).toBe('rejected');
  });

  it('retry after unknown reuses the same key even if the body is edited (Q7 A)', async () => {
    const first = await run(() => Promise.reject(err('NETWORK', { outcomeUnknown: true }))).promise;
    const draft: Draft = { ...emptyDraft(), key: first.key };
    const send = vi.fn().mockResolvedValue(ok);
    await submitReservation({ ...parsed, cabin: 'zenith' }, draft, {
      send,
      makeKey: () => 'other',
      save: () => {},
    });
    expect(send).toHaveBeenCalledWith(expect.anything(), 'new-key');
  });

  it('rotates the key after a rejection when the body changed', async () => {
    const rejected = await run(() =>
      Promise.reject(err('CABIN_SOLD_OUT', { status: 409, body: { cabins: [] } as never })),
    ).promise;
    const draft: Draft = { ...emptyDraft(), key: rejected.key };
    const send = vi.fn().mockResolvedValue(ok);
    await submitReservation({ ...parsed, cabin: 'zenith' }, draft, {
      send,
      makeKey: () => 'rotated',
      save: () => {},
    });
    expect(send).toHaveBeenCalledWith(expect.anything(), 'rotated');
  });

  it('maps sold out with the fresh counts from the body', async () => {
    const body = {
      code: 'CABIN_SOLD_OUT',
      departureId: 'd',
      cabin: 'zenith',
      cabins: [{ cabin: 'zenith', cabinsRemaining: 0 }],
    };
    const r = await run(() =>
      Promise.reject(err('CABIN_SOLD_OUT', { status: 409, body: body as never })),
    ).promise;
    expect(r.outcome).toMatchObject({ kind: 'sold_out', cabin: 'zenith' });
  });

  it('maps 422 to already_held, keeps the key, 429 to rate_limited, 400 to validation', async () => {
    const existing = { reference: 'VO-31-7K2Q9M' };
    const held = await run(() =>
      Promise.reject(err('IDEMPOTENCY_KEY_REUSED', { status: 422, body: { existing } as never })),
    ).promise;
    expect(held.outcome).toMatchObject({ kind: 'already_held', existing });
    expect(held.key.lastOutcome).toBe('unknown');

    const limited = await run(() =>
      Promise.reject(err('RATE_LIMITED', { status: 429, retryAfterSeconds: 42 })),
    ).promise;
    expect(limited.outcome).toEqual({ kind: 'rate_limited', retryAfterSeconds: 42 });

    const details = [{ path: 'lead.dateOfBirth', message: 'too young' }];
    const bad = await run(() =>
      Promise.reject(err('VALIDATION_FAILED', { status: 400, body: { details } as never })),
    ).promise;
    expect(bad.outcome).toEqual({ kind: 'validation', details });
  });
});
