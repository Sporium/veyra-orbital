import type { CSSProperties } from 'react';

/**
 * Width of each poster word in em at its heaviest weight (wght 420, letter-spacing -0.045em),
 * measured in the display face. Used to fit a word to the content width on phones.
 */
const WORD_EM: Record<string, number> = {
  'Look.': 2.35,
  'Seen.': 2.17,
  'Launch.': 3.3,
  'Orbit.': 2.41,
  'Station.': 3.14,
  'Return.': 3.05,
};
const FALLBACK_EM_PER_CHAR = 0.47;

/** Phone font size: the heaviest weight of the word fills 95% of the content width. */
export function posterFitSize(text: string): string {
  const em = WORD_EM[text] ?? text.length * FALLBACK_EM_PER_CHAR;
  return `calc((100vw - 2 * var(--spacing-margin)) * 0.95 / ${em})`;
}

/**
 * Font size for a poster word of `chars` characters, resolved on the element itself. (The
 * `text-display-poster` token reads `--chars` at :root, so a per-element --chars never reaches it.)
 * Apply with the `poster-fit` class; pass `fitText` to fill the content width below 768 px.
 */
export function posterStyle(chars: number, min = '4.5rem', fitText?: string): CSSProperties {
  return {
    '--poster-fs': `clamp(${min}, min(34vw, calc(178vw / ${chars})), 30rem)`,
    ...(fitText ? { '--poster-fs-m': posterFitSize(fitText) } : {}),
  } as CSSProperties;
}
