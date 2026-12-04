import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyCabinCounts,
  getAvailabilityState,
  loadAvailability,
  resetAvailability,
  STALE_MS,
} from './availabilityStore';

const DEP = '8d1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b';
const body = (remaining: number) => ({
  generatedAt: '2026-12-08T10:00:00.000Z',
  currency: 'VC',
  departures: [
    {
      id: DEP,
      code: 'VO-31-03',
      launchDate: '2031-03-14',
      returnDate: '2031-03-21',
      status: 'open',
      cabins: [
        {
          cabin: 'meridian',
          cabinsTotal: 2,
          cabinsRemaining: remaining,
          pricePerCabinMinor: 380000000,
        },
        { cabin: 'zenith', cabinsTotal: 1, cabinsRemaining: 0, pricePerCabinMinor: 620000000 },
      ],
    },
  ],
});
const ok = (b: unknown) =>
  new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } });

describe('availabilityStore', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    resetAvailability();
    fetchMock = vi.fn().mockImplementation(() => Promise.resolve(ok(body(2))));
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('a forced refetch is not overwritten by an older in-flight response', async () => {
    let releaseOld!: () => void;
    fetchMock.mockImplementationOnce(
      () => new Promise<Response>((r) => (releaseOld = () => r(ok(body(2))))),
    );
    fetchMock.mockImplementationOnce(() => Promise.resolve(ok(body(1))));
    const first = loadAvailability();
    await loadAvailability({ force: true });
    releaseOld();
    await first;
    expect(getAvailabilityState().data?.departures[0]?.cabins[0]?.cabinsRemaining).toBe(1);
  });

  it('fetches with no-store and serves the cache inside the stale window', async () => {
    await loadAvailability();
    await loadAvailability();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).cache).toBe('no-store');
    expect(getAvailabilityState().status).toBe('ready');
  });

  it('refetches when stale or forced', async () => {
    await loadAvailability();
    await loadAvailability({ force: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + STALE_MS + 1);
    await loadAvailability();
    vi.useRealTimers();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('applies fresh counts from a sold-out body and derives the departure status', async () => {
    await loadAvailability();
    applyCabinCounts(DEP, [
      { cabin: 'meridian', cabinsRemaining: 0 },
      { cabin: 'zenith', cabinsRemaining: 0 },
    ]);
    const dep = getAvailabilityState().data?.departures[0];
    expect(dep?.cabins.map((c) => c.cabinsRemaining)).toEqual([0, 0]);
    expect(dep?.status).toBe('sold_out');
  });

  it('keeps old data and reports the error when a revalidation fails', async () => {
    await loadAvailability();
    fetchMock.mockRejectedValueOnce(new TypeError('offline'));
    await loadAvailability({ force: true });
    const s = getAvailabilityState();
    expect(s.data).not.toBeNull();
    expect(s.error?.code).toBe('NETWORK');
  });

  it('shows an error state when the first load fails', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('offline'));
    await loadAvailability();
    expect(getAvailabilityState().status).toBe('error');
  });
});
