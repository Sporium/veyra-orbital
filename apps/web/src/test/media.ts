import { vi } from 'vitest';

/** Install a matchMedia stub where only the listed queries match. */
export function mockMatchMedia(matching: string[] = []) {
  const impl = (query: string) =>
    ({
      matches: query === 'all' || matching.some((m) => query.includes(m)),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
  vi.stubGlobal('matchMedia', impl);
  window.matchMedia = impl;
}
