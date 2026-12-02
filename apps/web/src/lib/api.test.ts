import { describe, expect, it, vi } from 'vitest';
import type { ApiError } from './api';
import { createReservation, getAvailability, getHealth, isApiError } from './api';

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });

const availability = {
  generatedAt: '2026-12-08T10:00:00.000Z',
  currency: 'VC',
  departures: [
    {
      id: '8d1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b',
      code: 'VO-31-03',
      launchDate: '2031-03-14',
      returnDate: '2031-03-21',
      status: 'open',
      cabins: [
        { cabin: 'meridian', cabinsTotal: 2, cabinsRemaining: 1, pricePerCabinMinor: 380000000 },
      ],
    },
  ],
};

describe('getAvailability', () => {
  it('fetches with cache no-store and returns the parsed body', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(200, availability));
    const data = await getAvailability({ fetchImpl });
    expect(data.departures[0]?.cabins[0]?.pricePerCabinMinor).toBe(380000000);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/availability$/);
    expect(init.cache).toBe('no-store');
    expect(init.method).toBe('GET');
  });

  it('maps an API error body, including 429 Retry-After', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      json(
        429,
        {
          error: {
            code: 'RATE_LIMITED',
            message: 'Too many attempts.',
            retryAfterSeconds: 42,
            requestId: 'r1',
          },
        },
        { 'Retry-After': '42' },
      ),
    );
    const err = await getAvailability({ fetchImpl }).catch((e: unknown) => e);
    expect(isApiError(err)).toBe(true);
    const e = err as ApiError;
    expect(e.code).toBe('RATE_LIMITED');
    expect(e.status).toBe(429);
    expect(e.retryAfterSeconds).toBe(42);
    expect(e.requestId).toBe('r1');
    expect(e.outcomeUnknown).toBe(false);
  });

  it('turns a network failure into NETWORK', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(getAvailability({ fetchImpl })).rejects.toMatchObject({ code: 'NETWORK' });
  });
});

describe('createReservation', () => {
  const body = { departureId: 'd1', cabin: 'meridian', guests: 2 };
  const created = {
    reservation: {
      id: '3c9e1a2b-4c5d-4e6f-8a9b-0c1d2e3f4a5b',
      reference: 'VO-31-7K2Q9M',
      status: 'held',
      departure: { code: 'VO-31-03', launchDate: '2031-03-14', returnDate: '2031-03-21' },
      cabin: 'meridian',
      guests: 2,
      totalMinor: 380000000,
      currency: 'VC',
      leadEmail: 'ada@lind.se',
      createdAt: '2026-12-08T10:01:12.345Z',
    },
  };

  it('sends JSON with the Idempotency-Key and reports a fresh 201 as not replayed', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(201, created));
    const res = await createReservation(body, 'key-1', { fetchImpl });
    expect(res.replayed).toBe(false);
    expect(res.reservation.reference).toBe('VO-31-7K2Q9M');
    const [, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['Idempotency-Key']).toBe('key-1');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual(body);
  });

  it('reports a 200 replay', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(json(200, created, { 'Idempotent-Replayed': 'true' }));
    expect((await createReservation(body, 'key-1', { fetchImpl })).replayed).toBe(true);
  });

  it('keeps the CABIN_SOLD_OUT payload and treats a definitive 409 as a known outcome', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      json(409, {
        error: {
          code: 'CABIN_SOLD_OUT',
          message: 'That cabin just sold out.',
          requestId: 'r2',
          departureId: 'd1',
          cabin: 'meridian',
          cabins: [{ cabin: 'horizon', cabinsRemaining: 2 }],
        },
      }),
    );
    const e = (await createReservation(body, 'k', { fetchImpl }).catch(
      (x: unknown) => x,
    )) as ApiError;
    expect(e.code).toBe('CABIN_SOLD_OUT');
    expect(e.body?.cabins?.[0]?.cabinsRemaining).toBe(2);
    expect(e.outcomeUnknown).toBe(false);
  });

  it('marks network errors and 5xx on POST as outcome unknown', async () => {
    const net = (await createReservation(body, 'k', {
      fetchImpl: vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
    }).catch((x: unknown) => x)) as ApiError;
    expect(net.outcomeUnknown).toBe(true);
    const five = (await createReservation(body, 'k', {
      fetchImpl: vi
        .fn()
        .mockResolvedValue(json(503, { error: { code: 'SERVICE_UNAVAILABLE', message: 'down' } })),
    }).catch((x: unknown) => x)) as ApiError;
    expect(five.code).toBe('SERVICE_UNAVAILABLE');
    expect(five.outcomeUnknown).toBe(true);
  });

  it('times out as TIMEOUT with an unknown outcome', async () => {
    const fetchImpl = vi.fn(
      (_u: string, init: RequestInit) =>
        new Promise<Response>((_res, rej) =>
          init.signal?.addEventListener('abort', () => rej(init.signal?.reason)),
        ),
    );
    const e = (await createReservation(body, 'k', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      timeoutMs: 5,
    } as never).catch((x: unknown) => x)) as ApiError;
    expect(e.code).toBe('TIMEOUT');
    expect(e.outcomeUnknown).toBe(true);
  });
});

describe('getHealth', () => {
  it('returns the degraded body of a 503 instead of throwing', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(503, { status: 'degraded', db: 'down' }));
    expect((await getHealth({ fetchImpl })).db).toBe('down');
  });
});
