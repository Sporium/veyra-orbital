import { afterEach, describe, expect, it, vi } from 'vitest';
import { easeInOutExpo, easeOutExpo, scrollToTarget, shouldUseLenis } from './scroll';

describe('shouldUseLenis', () => {
  it('runs on desktop at full and calm', () => {
    expect(shouldUseLenis('full', false)).toBe(true);
    expect(shouldUseLenis('calm', false)).toBe(true);
  });
  it('is off at reduced and on touch (native scroll)', () => {
    expect(shouldUseLenis('reduced', false)).toBe(false);
    expect(shouldUseLenis('full', true)).toBe(false);
  });
});

describe('easings', () => {
  it('pin their endpoints', () => {
    expect(easeInOutExpo(0)).toBe(0);
    expect(easeInOutExpo(1)).toBe(1);
    expect(easeOutExpo(0)).toBeCloseTo(0, 2);
    expect(easeOutExpo(1)).toBe(1);
  });
});

describe('scrollToTarget without Lenis', () => {
  afterEach(() => vi.restoreAllMocks());
  it('falls back to a native smooth scroll', () => {
    const spy = vi.fn();
    window.scrollTo = spy as unknown as typeof window.scrollTo;
    scrollToTarget(500, { offset: -10 });
    expect(spy).toHaveBeenCalledWith({ top: 490, behavior: 'smooth' });
    scrollToTarget(0, { immediate: true });
    expect(spy).toHaveBeenLastCalledWith({ top: 0, behavior: 'auto' });
  });
});
