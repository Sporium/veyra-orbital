import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  STORAGE,
  __resetMotionLevel,
  downgradeMotion,
  getMotionLevel,
  readSignals,
  refreshMotionLevel,
  resolveMotionLevel,
  setMotionPreference,
  subscribeMotionLevel,
  type MotionSignals,
} from './motion-level';
import { mockMatchMedia } from '../test/media';

const base: MotionSignals = {
  search: '',
  prefersReducedMotion: false,
  sessionMotion: null,
  sessionCalm: false,
  preference: null,
  saveData: false,
};
const r = (o: Partial<MotionSignals>) => resolveMotionLevel({ ...base, ...o });

describe('resolveMotionLevel order', () => {
  it('defaults to full', () => expect(r({})).toBe('full'));

  it('1. ?motion wins over everything, including prefers-reduced-motion', () => {
    expect(r({ search: '?motion=full', prefersReducedMotion: true })).toBe('full');
    expect(r({ search: 'motion=reduced', preference: 'full' })).toBe('reduced');
    expect(r({ search: '?motion=calm&calm=1', saveData: true })).toBe('calm');
  });
  it('1. ignores an invalid ?motion value', () => {
    expect(r({ search: '?motion=turbo' })).toBe('full');
  });
  it('1. a session-persisted ?motion counts as step 1', () => {
    expect(r({ sessionMotion: 'full', prefersReducedMotion: true })).toBe('full');
  });
  it('2. prefers-reduced-motion beats ?calm=1 and the stored preference', () => {
    expect(r({ prefersReducedMotion: true, search: '?calm=1', preference: 'full' })).toBe(
      'reduced',
    );
  });
  it('3. ?calm=1 (or the session flag) beats the stored preference and device hints', () => {
    expect(r({ search: '?calm=1', preference: 'full' })).toBe('calm');
    expect(r({ sessionCalm: true })).toBe('calm');
  });
  it('3. only the exact value 1 counts', () => {
    expect(r({ search: '?calm=0' })).toBe('full');
  });
  it('4. the footer toggle beats device hints', () => {
    expect(r({ preference: 'full', saveData: true, hardwareConcurrency: 2 })).toBe('full');
    expect(r({ preference: 'calm' })).toBe('calm');
  });
  it('5. weak device signals give calm', () => {
    expect(r({ saveData: true })).toBe('calm');
    expect(r({ deviceMemory: 2 })).toBe('calm');
    expect(r({ hardwareConcurrency: 4 })).toBe('calm');
    expect(r({ gpuTier: 0 })).toBe('calm');
  });
  it('5. strong or unknown device signals stay full', () => {
    expect(r({ deviceMemory: 8, hardwareConcurrency: 10, gpuTier: 2 })).toBe('full');
    expect(r({ deviceMemory: undefined, hardwareConcurrency: undefined })).toBe('full');
  });
});

describe('motion level store', () => {
  beforeEach(() => {
    __resetMotionLevel();
    mockMatchMedia([]);
    window.history.replaceState({}, '', '/');
  });
  afterEach(() => window.history.replaceState({}, '', '/'));

  it('writes data-motion on <html> and persists ?calm=1 for the session', () => {
    window.history.replaceState({}, '', '/?calm=1');
    expect(getMotionLevel()).toBe('calm');
    expect(document.documentElement.dataset.motion).toBe('calm');
    expect(window.sessionStorage.getItem(STORAGE.sessionCalm)).toBe('1');
    // Later navigation without the query keeps calm.
    window.history.replaceState({}, '', '/reserve');
    expect(refreshMotionLevel()).toBe('calm');
  });

  it('persists ?motion= for the session', () => {
    window.history.replaceState({}, '', '/?motion=reduced');
    expect(getMotionLevel()).toBe('reduced');
    expect(readSignals().sessionMotion).toBe('reduced');
  });

  it('reads the OS preference', () => {
    mockMatchMedia(['prefers-reduced-motion']);
    expect(getMotionLevel()).toBe('reduced');
  });

  it('footer toggle persists and notifies subscribers', () => {
    expect(getMotionLevel()).toBe('full');
    let calls = 0;
    const off = subscribeMotionLevel(() => calls++);
    expect(setMotionPreference('calm')).toBe('calm');
    expect(window.localStorage.getItem(STORAGE.preference)).toBe('calm');
    expect(calls).toBe(1);
    expect(setMotionPreference(null)).toBe('full');
    off();
  });

  it('automatic downgrades never upgrade, and an explicit full choice lifts them', () => {
    expect(getMotionLevel()).toBe('full');
    expect(downgradeMotion('calm', 'test')).toBe(true);
    expect(getMotionLevel()).toBe('calm');
    expect(downgradeMotion('calm', 'again')).toBe(false);
    refreshMotionLevel();
    expect(getMotionLevel()).toBe('calm');
    expect(setMotionPreference('full')).toBe('full');
  });
});
