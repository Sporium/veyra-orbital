/**
 * Motion level: the one switch every effect reads. design-v3 §9.1.
 *
 *   full     everything on
 *   calm     the calm version of every effect (no cursor, magnetic, scramble, weight, flood peak 0.12)
 *   reduced  final frames only, no pins or scrubs, 200 ms fades
 *
 * `resolveMotionLevel` is pure (all inputs are passed in) so the resolution order is unit-tested.
 * The store below applies the result to <html data-motion> and lets React and plain code subscribe.
 * The inline head script in index.html applies steps 1-3 before first paint, with the same keys.
 */

export type MotionLevel = 'full' | 'calm' | 'reduced';

export const MOTION_LEVELS: readonly MotionLevel[] = ['full', 'calm', 'reduced'];
/** Higher rank = less motion. A downgrade may only move up this ladder. */
const RANK: Record<MotionLevel, number> = { full: 0, calm: 1, reduced: 2 };

export const STORAGE = {
  /** sessionStorage: level forced by ?motion= (step 1). */
  sessionMotion: 'veyra.motion',
  /** sessionStorage: '1' once ?calm=1 was seen (step 3). */
  sessionCalm: 'veyra.calm',
  /** localStorage: the footer toggle choice, 'full' | 'calm' (step 4). */
  preference: 'veyra.motionPref',
} as const;

export interface MotionSignals {
  /** window.location.search, with or without the leading "?". */
  search: string;
  prefersReducedMotion: boolean;
  sessionMotion: MotionLevel | null;
  sessionCalm: boolean;
  preference: 'full' | 'calm' | null;
  saveData: boolean;
  deviceMemory?: number | undefined;
  hardwareConcurrency?: number | undefined;
  gpuTier?: number | undefined;
}

export const isMotionLevel = (v: unknown): v is MotionLevel =>
  typeof v === 'string' && (MOTION_LEVELS as readonly string[]).includes(v);

/** Resolution order, first match wins. */
export function resolveMotionLevel(s: MotionSignals): MotionLevel {
  const params = new URLSearchParams(s.search);
  // 1. ?motion=full|calm|reduced (testing). A value persisted earlier in the session counts too.
  const q = params.get('motion');
  if (isMotionLevel(q)) return q;
  if (s.sessionMotion) return s.sessionMotion;
  // 2. The OS asks for less motion.
  if (s.prefersReducedMotion) return 'reduced';
  // 3. ?calm=1 (reviewer, recording). Persisted for the session.
  if (params.get('calm') === '1' || s.sessionCalm) return 'calm';
  // 4. The footer Motion toggle.
  if (s.preference) return s.preference;
  // 5. Weak device or data saver.
  if (
    s.saveData ||
    (s.deviceMemory !== undefined && s.deviceMemory < 4) ||
    (s.hardwareConcurrency !== undefined && s.hardwareConcurrency <= 4) ||
    (s.gpuTier !== undefined && s.gpuTier < 1)
  ) {
    return 'calm';
  }
  // 6. Otherwise full.
  return 'full';
}

/** The stricter of two levels. Used so that automatic downgrades never upgrade. */
export const stricter = (a: MotionLevel, b: MotionLevel): MotionLevel =>
  RANK[a] >= RANK[b] ? a : b;

// ---------------------------------------------------------------------------------------------
// Browser glue
// ---------------------------------------------------------------------------------------------

interface NavigatorExtras {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

function safeGet(storage: Storage | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null; // Safari private mode, blocked storage.
  }
}

function safeSet(storage: Storage | undefined, key: string, value: string | null) {
  try {
    if (value === null) storage?.removeItem(key);
    else storage?.setItem(key, value);
  } catch {
    /* storage unavailable: the choice just does not persist */
  }
}

/** Reads every input from the real environment and persists ?motion= / ?calm=1 for the session. */
export function readSignals(win: Window = window, gpuTier?: number): MotionSignals {
  const params = new URLSearchParams(win.location.search);
  const q = params.get('motion');
  if (isMotionLevel(q)) safeSet(win.sessionStorage, STORAGE.sessionMotion, q);
  if (params.get('calm') === '1') safeSet(win.sessionStorage, STORAGE.sessionCalm, '1');

  const storedSession = safeGet(win.sessionStorage, STORAGE.sessionMotion);
  const pref = safeGet(win.localStorage, STORAGE.preference);
  const nav = win.navigator as Navigator & NavigatorExtras;
  return {
    search: win.location.search,
    prefersReducedMotion: win.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    sessionMotion: isMotionLevel(storedSession) ? storedSession : null,
    sessionCalm: safeGet(win.sessionStorage, STORAGE.sessionCalm) === '1',
    preference: pref === 'full' || pref === 'calm' ? pref : null,
    saveData: nav.connection?.saveData === true,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    gpuTier,
  };
}

type Listener = () => void;

let current: MotionLevel | null = null;
/** Downgrade floor set by the watchdog or GPU check. Resets on reload, never persisted. */
let floor: MotionLevel = 'full';
let gpuTier: number | undefined;
const listeners = new Set<Listener>();

function compute(): MotionLevel {
  if (typeof window === 'undefined') return 'full';
  return stricter(resolveMotionLevel(readSignals(window, gpuTier)), floor);
}

function commit(next: MotionLevel) {
  if (next === current) return;
  current = next;
  if (typeof document !== 'undefined') document.documentElement.dataset.motion = next;
  listeners.forEach((l) => l());
}

/** Current level. Resolves (and applies data-motion) on first call. */
export function getMotionLevel(): MotionLevel {
  if (current === null) commit(compute());
  return current ?? 'full';
}

export function subscribeMotionLevel(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Re-resolve from the environment, e.g. after the OS reduced-motion setting changes. */
export function refreshMotionLevel(): MotionLevel {
  commit(compute());
  return getMotionLevel();
}

/** The footer toggle. `null` clears the choice and falls back to automatic resolution. */
export function setMotionPreference(pref: 'full' | 'calm' | null): MotionLevel {
  safeSet(window.localStorage, STORAGE.preference, pref);
  // A deliberate choice to see full motion lifts an automatic downgrade made earlier.
  if (pref === 'full') floor = 'full';
  return refreshMotionLevel();
}

/**
 * Automatic downgrade (frame watchdog, weak GPU). It never upgrades and is not persisted.
 * Returns true if the level actually changed.
 */
export function downgradeMotion(to: MotionLevel, reason: string): boolean {
  const before = getMotionLevel();
  floor = stricter(floor, to);
  const after = refreshMotionLevel();
  if (after !== before && import.meta.env.DEV) console.info('motion_downgrade', { reason, after });
  return after !== before;
}

export function setGpuTier(tier: number) {
  gpuTier = tier;
  refreshMotionLevel();
}

/** Test helper: forget all module state. */
export function __resetMotionLevel() {
  current = null;
  floor = 'full';
  gpuTier = undefined;
  listeners.clear();
}
