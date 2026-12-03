/**
 * One submit attempt, end to end: hash the normalised body, pick the idempotency key, persist the
 * draft *before* the fetch (as `unknown`, so a refresh mid-request keeps the key), send, then map
 * the answer to a closed set of outcomes the UI renders. No React in here, so it is unit-tested.
 */
import type { CabinCode, ExistingReservation, ValidationDetail } from '@veyra/shared';
import {
  createReservation,
  isApiError,
  type ApiError,
  type CreateReservationResult,
} from '../../../lib/api';
import { saveDraft, type Draft } from './draftStorage';
import { bodyHashOf, keyFor, type KeyState, type LastOutcome } from './idempotency';

export type SubmitOutcome =
  | { kind: 'success'; result: CreateReservationResult }
  | {
      kind: 'sold_out';
      departureId: string | undefined;
      cabin: CabinCode | undefined;
      cabins: ReadonlyArray<{ cabin: CabinCode; cabinsRemaining: number }>;
    }
  | { kind: 'duplicate' }
  | { kind: 'already_held'; existing: ExistingReservation }
  | { kind: 'rate_limited'; retryAfterSeconds: number }
  | { kind: 'validation'; details: readonly ValidationDetail[] }
  | { kind: 'departure_unavailable'; closed: boolean }
  | { kind: 'unknown'; error: ApiError }
  | { kind: 'rejected'; error: ApiError };

export interface SubmitDeps {
  send?: typeof createReservation;
  makeKey?: () => string;
  save?: (draft: Draft) => void;
}

export interface SubmitResult {
  outcome: SubmitOutcome;
  /** The key state now persisted in the draft. */
  key: KeyState;
}

const asKey = (key: string, bodyHash: string, lastOutcome: LastOutcome): KeyState => ({
  idempotencyKey: key,
  bodyHash,
  lastOutcome,
});

export function classify(error: ApiError): SubmitOutcome {
  if (error.outcomeUnknown) return { kind: 'unknown', error };
  const body = error.body;
  switch (error.code) {
    case 'CABIN_SOLD_OUT':
      return {
        kind: 'sold_out',
        departureId: body?.departureId,
        cabin: body?.cabin,
        cabins: body?.cabins ?? [],
      };
    case 'DUPLICATE_RESERVATION':
      return { kind: 'duplicate' };
    case 'IDEMPOTENCY_KEY_REUSED':
      return body?.existing
        ? { kind: 'already_held', existing: body.existing as ExistingReservation }
        : { kind: 'rejected', error };
    case 'RATE_LIMITED':
      return { kind: 'rate_limited', retryAfterSeconds: error.retryAfterSeconds ?? 30 };
    case 'VALIDATION_FAILED':
      return { kind: 'validation', details: body?.details ?? [] };
    case 'DEPARTURE_CLOSED':
    case 'DEPARTURE_NOT_FOUND':
      return { kind: 'departure_unavailable', closed: error.code === 'DEPARTURE_CLOSED' };
    default:
      return { kind: 'rejected', error };
  }
}

export async function submitReservation(
  parsed: Record<string, unknown>,
  draft: Draft,
  deps: SubmitDeps = {},
): Promise<SubmitResult> {
  const send = deps.send ?? createReservation;
  const save = deps.save ?? saveDraft;
  const hash = await bodyHashOf(parsed);
  const { key } = keyFor(draft.key, hash, deps.makeKey);

  // Persist before the fetch: a refresh or crash now still reuses this key.
  save({ ...draft, key: asKey(key, hash, 'unknown') });

  try {
    const result = await send(parsed, key);
    return { outcome: { kind: 'success', result }, key: asKey(key, hash, 'none') };
  } catch (e) {
    if (!isApiError(e)) throw e;
    const outcome = classify(e);
    // 422 means the key is already stored server side: keep it, it is not a rejection.
    const lastOutcome: LastOutcome =
      outcome.kind === 'unknown' || outcome.kind === 'already_held' ? 'unknown' : 'rejected';
    const state = asKey(key, hash, lastOutcome);
    save({ ...draft, key: state });
    return { outcome, key: state };
  }
}
