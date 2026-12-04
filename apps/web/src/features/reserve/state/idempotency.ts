/**
 * Client side of the idempotency-key lifecycle (docs/plan.md §4, Q7 option A).
 *
 *  - Created lazily at the first Submit on the review step, never earlier.
 *  - Reused while the normalised body is unchanged (retry, double click, refresh, second tab).
 *  - Reused after an *unknown* outcome even if the guest edited the body: the server then answers
 *    201 (the first attempt never landed) or 422 with the stored reservation, never a second seat.
 *  - Rotated only when the body changed and nothing may have been stored under the old key.
 *
 * `pending` is persisted as `unknown` before the fetch (see submit.ts), so a refresh or crash
 * mid-request keeps the key. `rejected` is a definitive 4xx: nothing was stored.
 */
import { canonicalJson } from '@veyra/shared';

export type LastOutcome = 'none' | 'unknown' | 'rejected';

export interface KeyState {
  idempotencyKey?: string | undefined;
  bodyHash?: string | undefined;
  lastOutcome: LastOutcome;
}

export const EMPTY_KEY_STATE: KeyState = { lastOutcome: 'none' };

/** The honeypot never takes part in the hash: the server hashes the body without it too. */
function hashInput(parsed: Record<string, unknown>): string {
  const rest = { ...parsed };
  delete rest.website;
  return canonicalJson(rest);
}

/** 53-bit FNV-style fallback for insecure contexts without crypto.subtle (equality only). */
function fallbackHash(input: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `f-${(4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16)}`;
}

/** sha256 of the canonical JSON of the zod-normalised request, minus the honeypot. */
export async function bodyHashOf(parsed: Record<string, unknown>): Promise<string> {
  const input = hashInput(parsed);
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return fallbackHash(input);
  const digest = await subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export interface KeyDecision {
  key: string;
  rotated: boolean;
}

/** `crypto.randomUUID` is secure-context only: plain-http LAN origins fall back to getRandomValues. */
export function defaultMakeKey(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Decide which key a submit with `bodyHash` uses. Pure; `makeKey` is injectable for tests. */
export function keyFor(
  state: KeyState,
  bodyHash: string,
  makeKey: () => string = defaultMakeKey,
): KeyDecision {
  const { idempotencyKey, bodyHash: previous, lastOutcome } = state;
  if (!idempotencyKey) return { key: makeKey(), rotated: false };
  if (previous === bodyHash) return { key: idempotencyKey, rotated: false };
  if (lastOutcome === 'unknown') return { key: idempotencyKey, rotated: false };
  return { key: makeKey(), rotated: true };
}
