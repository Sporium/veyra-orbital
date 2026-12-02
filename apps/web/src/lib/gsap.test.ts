import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockMatchMedia } from '../test/media';
import { __resetMotionLevel, setMotionPreference } from './motion-level';
import { ScrollTrigger, motionScope } from './gsap';

describe('gsap registration', () => {
  it('registers ScrollTrigger once', () => {
    expect(ScrollTrigger.version).toMatch(/^\d+\./);
    expect(ScrollTrigger.isTouch).toBeDefined();
  });
});

describe('motionScope', () => {
  beforeEach(() => {
    __resetMotionLevel();
    mockMatchMedia([]);
    window.history.replaceState({}, '', '/');
  });

  it('runs setup with the motion level and re-runs on level change, cleaning up first', () => {
    const cleanup = vi.fn();
    const seen: string[] = [];
    const dispose = motionScope(({ level }) => {
      seen.push(level);
      return cleanup;
    });
    expect(seen).toEqual(['full']);
    setMotionPreference('calm');
    expect(seen).toEqual(['full', 'calm']);
    expect(cleanup).toHaveBeenCalledTimes(1);
    dispose();
    expect(cleanup).toHaveBeenCalledTimes(2);
    setMotionPreference('full');
    expect(seen).toEqual(['full', 'calm']);
  });

  it('reports the input class from the media queries', () => {
    mockMatchMedia(['hover: none']);
    let touch: boolean | undefined;
    const dispose = motionScope((c) => {
      touch = c.touch;
    });
    expect(touch).toBe(true);
    dispose();
  });
});
