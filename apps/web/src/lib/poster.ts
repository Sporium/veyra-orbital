import type { CSSProperties } from 'react';

/**
 * Font size for a poster word of `chars` characters, resolved on the element itself. (The
 * `text-display-poster` token reads `--chars` at :root, so a per-element --chars never reaches it.)
 */
export function posterStyle(chars: number, min = '4.5rem'): CSSProperties {
  return { fontSize: `clamp(${min}, min(34vw, calc(178vw / ${chars})), 30rem)` };
}
