import { describe, expect, it } from 'vitest';
import { ERROR_STATUS, apiErrorSchema, isErrorCode } from './errors';

const requestId = '01JE0000000000000000000000';

describe('apiErrorSchema', () => {
  it('parses a validation failure with details', () => {
    const parsed = apiErrorSchema.parse({
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Some fields need attention.',
        details: [
          { path: 'lead.dateOfBirth', message: 'Guests must be 18 or older on launch day.' },
        ],
        requestId,
      },
    });
    expect(parsed.error.code).toBe('VALIDATION_FAILED');
  });

  it('requires retryAfterSeconds on RATE_LIMITED', () => {
    const ok = { code: 'RATE_LIMITED', message: 'Slow down.', requestId, retryAfterSeconds: 42 };
    expect(apiErrorSchema.safeParse({ error: ok }).success).toBe(true);
    expect(
      apiErrorSchema.safeParse({ error: { ...ok, retryAfterSeconds: undefined } }).success,
    ).toBe(false);
  });

  it('carries fresh counts on CABIN_SOLD_OUT', () => {
    const body = {
      code: 'CABIN_SOLD_OUT',
      message: 'That cabin just sold out.',
      requestId,
      departureId: '8d1f6f3e-5b1a-4c55-9a53-0d6f3c9d2e11',
      cabin: 'zenith',
      cabins: [
        { cabin: 'horizon', cabinsRemaining: 2 },
        { cabin: 'zenith', cabinsRemaining: 0 },
      ],
    };
    expect(apiErrorSchema.safeParse({ error: body }).success).toBe(true);
    expect(apiErrorSchema.safeParse({ error: { ...body, cabins: undefined } }).success).toBe(false);
  });

  it('carries the non-PII existing reservation on IDEMPOTENCY_KEY_REUSED', () => {
    const body = {
      code: 'IDEMPOTENCY_KEY_REUSED',
      message: 'This request was already completed with different details.',
      requestId,
      existing: {
        reference: 'VO-31-7K2Q9M',
        status: 'held',
        departureCode: 'VO-31-03',
        launchDate: '2031-03-14',
        cabin: 'meridian',
        guests: 2,
      },
    };
    expect(apiErrorSchema.safeParse({ error: body }).success).toBe(true);
    expect(apiErrorSchema.safeParse({ error: { ...body, existing: undefined } }).success).toBe(
      false,
    );
  });

  it('parses plain codes and rejects unknown ones', () => {
    for (const code of ['DEPARTURE_CLOSED', 'DUPLICATE_RESERVATION', 'INTERNAL'] as const) {
      expect(apiErrorSchema.safeParse({ error: { code, message: 'x', requestId } }).success).toBe(
        true,
      );
    }
    expect(
      apiErrorSchema.safeParse({ error: { code: 'TEAPOT', message: 'x', requestId } }).success,
    ).toBe(false);
  });
});

describe('ERROR_STATUS', () => {
  it('maps codes to the contract statuses', () => {
    expect(ERROR_STATUS.CABIN_SOLD_OUT).toBe(409);
    expect(ERROR_STATUS.IDEMPOTENCY_KEY_REUSED).toBe(422);
    expect(ERROR_STATUS.RATE_LIMITED).toBe(429);
    expect(isErrorCode('NOT_FOUND')).toBe(true);
    expect(isErrorCode('nope')).toBe(false);
  });
});
