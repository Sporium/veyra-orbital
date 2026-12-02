/**
 * The reservation draft lives in sessionStorage: it survives a refresh and a duplicated tab, and
 * dies with the tab. The idempotency state is persisted *before* the fetch (see submit.ts), so a
 * crash mid-request still reuses the key.
 */
import { EMPTY_VALUES, type FormValues } from '../form/values';
import { EMPTY_KEY_STATE, type KeyState } from './idempotency';

export const DRAFT_KEY = 'veyra.reserve.draft';
const VERSION = 1;

export type StepNumber = 1 | 2 | 3 | 4;

export interface Draft {
  v: typeof VERSION;
  step: StepNumber;
  values: FormValues;
  key: KeyState;
}

export const emptyDraft = (): Draft => ({
  v: VERSION,
  step: 1,
  values: structuredClone(EMPTY_VALUES),
  key: { ...EMPTY_KEY_STATE },
});

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Overwrite `target` fields with same-typed stored ones; anything else keeps the empty default. */
function pick<T extends object>(target: T, source: unknown): T {
  if (!isRecord(source)) return target;
  for (const k of Object.keys(target) as Array<keyof T>) {
    const incoming = source[k as string];
    if (typeof incoming === typeof target[k]) target[k] = incoming as T[keyof T];
  }
  return target;
}

/** Merge stored values over the empty shape, so a draft from an older shape never crashes the form. */
function mergeValues(stored: unknown): FormValues {
  const base = structuredClone(EMPTY_VALUES);
  if (!isRecord(stored)) return base;
  pick(base.lead, stored.lead);
  pick(base.companion, stored.companion);
  pick(base.consent, stored.consent);
  const cabin = typeof stored.cabin === 'string' ? stored.cabin : '';
  return {
    ...base,
    departureId: typeof stored.departureId === 'string' ? stored.departureId : '',
    cabin: cabin === 'horizon' || cabin === 'meridian' || cabin === 'zenith' ? cabin : '',
    guests: stored.guests === 2 ? 2 : 1,
    notes: typeof stored.notes === 'string' ? stored.notes : '',
  };
}

export function loadDraft(): Draft | null {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.v !== VERSION) return null;
    const key = isRecord(parsed.key) ? parsed.key : {};
    const step = parsed.step;
    return {
      v: VERSION,
      step: step === 2 || step === 3 || step === 4 ? step : 1,
      values: mergeValues(parsed.values),
      key: {
        idempotencyKey: typeof key.idempotencyKey === 'string' ? key.idempotencyKey : undefined,
        bodyHash: typeof key.bodyHash === 'string' ? key.bodyHash : undefined,
        lastOutcome:
          key.lastOutcome === 'unknown' || key.lastOutcome === 'rejected'
            ? key.lastOutcome
            : 'none',
      },
    };
  } catch {
    return null;
  }
}

export function saveDraft(draft: Draft): void {
  try {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* storage full or blocked: the flow still works, it just does not survive a refresh */
  }
}

export function clearDraft(): void {
  try {
    window.sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    /* nothing to clear */
  }
}
