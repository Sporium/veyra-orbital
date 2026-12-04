import { describe, expect, it } from 'vitest';
import { transitionDirection } from './route-transition';

describe('transitionDirection', () => {
  it('plays forward into /reserve and back out of it', () => {
    expect(transitionDirection('/', '/reserve')).toBe('forward');
    expect(transitionDirection('/', '/reserve?cabin=meridian')).toBe('forward');
    expect(transitionDirection('/reserve', '/')).toBe('back');
    expect(transitionDirection('/reserve', '/#faq')).toBe('back');
  });
  it('ignores every other pair', () => {
    expect(transitionDirection('/', '/_kit')).toBeNull();
    expect(transitionDirection('/', '/')).toBeNull();
    expect(transitionDirection('/reserve', '/reserve')).toBeNull();
  });
});
