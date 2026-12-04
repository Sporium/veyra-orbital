/**
 * Availability cache for the reserve flow: one in-memory copy, 15 s stale time, every fetch is
 * `no-store` (lib/api.ts). A CABIN_SOLD_OUT body writes its fresh counts straight in
 * (`applyCabinCounts`) and then a forced refetch confirms them, so the guest never sees a stale seat.
 */
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { deriveDepartureStatus, type CabinCode } from '@veyra/shared';
import { getAvailabilityStrict, type ApiError, type AvailabilityResponse } from '../../../lib/api';

export const STALE_MS = 15_000;

export interface AvailabilityState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  data: AvailabilityResponse | null;
  error: ApiError | null;
  fetchedAt: number;
}

const INITIAL: AvailabilityState = { status: 'idle', data: null, error: null, fetchedAt: 0 };

let state: AvailabilityState = INITIAL;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

let seq = 0;
const set = (next: AvailabilityState) => {
  state = next;
  listeners.forEach((l) => l());
};

export const getAvailabilityState = (): AvailabilityState => state;

/** Test helper. */
export function resetAvailability(): void {
  inflight = null;
  seq++;
  set(INITIAL);
}

/** Fetch unless a fresh copy exists. `force` always hits the network (after a sold-out). */
export function loadAvailability(opts: { force?: boolean } = {}): Promise<void> {
  const fresh = state.status === 'ready' && Date.now() - state.fetchedAt < STALE_MS;
  if (fresh && !opts.force) return Promise.resolve();
  if (inflight && !opts.force) return inflight;
  // Responses older than the last forced fetch or applyCabinCounts must not overwrite fresher data.
  const mine = ++seq;
  // Keep showing the old data while revalidating; only a first load shows the skeleton.
  set({ ...state, status: state.data ? 'ready' : 'loading', error: null });
  const p: Promise<void> = getAvailabilityStrict()
    .then((data) => {
      if (mine === seq) set({ status: 'ready', data, error: null, fetchedAt: Date.now() });
    })
    .catch((error: ApiError) => {
      if (mine === seq) set({ ...state, status: state.data ? 'ready' : 'error', error });
    })
    .finally(() => {
      if (inflight === p) inflight = null;
    });
  inflight = p;
  return p;
}

/** Write the fresh per-cabin counts from a CABIN_SOLD_OUT body into the cache immediately. */
export function applyCabinCounts(
  departureId: string,
  counts: ReadonlyArray<{ cabin: CabinCode; cabinsRemaining: number }>,
): void {
  if (!state.data) return;
  seq++;
  const departures = state.data.departures.map((d) => {
    if (d.id !== departureId) return d;
    const cabins = d.cabins.map((c) => {
      const fresh = counts.find((n) => n.cabin === c.cabin);
      return fresh ? { ...c, cabinsRemaining: fresh.cabinsRemaining } : c;
    });
    const stored = d.status === 'closed' ? 'closed' : 'open';
    return { ...d, cabins, status: deriveDepartureStatus(stored, cabins) };
  });
  set({ ...state, data: { ...state.data, departures } });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useAvailability() {
  const snapshot = useSyncExternalStore(subscribe, getAvailabilityState, getAvailabilityState);
  useEffect(() => {
    void loadAvailability();
  }, []);
  const refetch = useCallback(() => loadAvailability({ force: true }), []);
  return { ...snapshot, refetch };
}
