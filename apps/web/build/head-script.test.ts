import { beforeEach, describe, expect, it } from 'vitest';
import { resolveMotionLevel, readSignals } from '../src/lib/motion-level';
import { mockMatchMedia } from '../src/test/media';
import { HEAD_SCRIPT } from './head-script';

const run = (url: string) => {
  window.history.replaceState({}, '', url);
  // The script is an IIFE over the globals `document` and `location`.
  new Function('document', 'location', HEAD_SCRIPT)(document, window.location);
  return document.documentElement.dataset;
};

describe('inline head script', () => {
  beforeEach(() => {
    mockMatchMedia([]);
    for (const k of ['motion', 'intro', 'route']) delete document.documentElement.dataset[k];
    window.history.replaceState({}, '', '/');
  });

  it('sets nothing on a plain visit', () => {
    const d = run('/');
    expect(d.motion).toBeUndefined();
    expect(d.intro).toBeUndefined();
    expect(d.route).toBeUndefined();
  });

  it('applies ?motion= and ?calm=1 and persists them under the keys motion-level.ts reads', () => {
    expect(run('/?motion=reduced').motion).toBe('reduced');
    expect(window.sessionStorage.getItem('veyra.motion')).toBe('reduced');
    window.sessionStorage.clear();
    delete document.documentElement.dataset.motion;
    expect(run('/?calm=1').motion).toBe('calm');
    expect(window.sessionStorage.getItem('veyra.calm')).toBe('1');
  });

  it('honours prefers-reduced-motion, and ?motion=full overrides it', () => {
    mockMatchMedia(['prefers-reduced-motion']);
    expect(run('/').motion).toBe('reduced');
    delete document.documentElement.dataset.motion;
    expect(run('/?motion=full').motion).toBe('full');
  });

  it('agrees with resolveMotionLevel for steps 1 to 3', () => {
    for (const url of ['/?motion=calm', '/?calm=1', '/?motion=full&calm=1']) {
      window.sessionStorage.clear();
      delete document.documentElement.dataset.motion;
      const fromHead = run(url).motion;
      const fromLib = resolveMotionLevel(readSignals(window));
      expect(fromHead).toBe(fromLib);
    }
  });

  it('marks a repeat visit as a short intro and non-landing routes as app routes', () => {
    window.sessionStorage.setItem('veyraIntro', '1');
    const d = run('/reserve');
    expect(d.intro).toBe('short');
    expect(d.route).toBe('app');
  });
});
