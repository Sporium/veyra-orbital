/**
 * Pure scroll policy for the nav (storyboard "Nav behaviour"):
 *  - transparent over the hero, solid (void/70 + hairline) once past 80 vh;
 *  - hides when scrolling down, reveals when scrolling up;
 *  - never hidden near the top of the page.
 * Exported separately so the thresholds are unit-tested without a DOM.
 */
export interface NavScroll {
  solid: boolean;
  hidden: boolean;
  /** Last scrollY the policy saw, used for direction. */
  y: number;
}

export const NAV_SOLID_AT = 0.8; // of the viewport height
export const NAV_HIDE_AFTER = 160; // px from the top before hiding is allowed
export const NAV_DELTA = 6; // px of travel before direction counts (kills trackpad jitter)

export const initialNavScroll = (y = 0): NavScroll => ({ solid: false, hidden: false, y });

export function nextNavScroll(prev: NavScroll, y: number, viewportH: number): NavScroll {
  const solid = y > viewportH * NAV_SOLID_AT;
  const dy = y - prev.y;
  if (y <= NAV_HIDE_AFTER) return { solid, hidden: false, y };
  // Ignore sub-threshold travel but keep the old anchor, so slow drags still accumulate.
  if (Math.abs(dy) < NAV_DELTA) return { solid, hidden: prev.hidden, y: prev.y };
  return { solid, hidden: dy > 0, y };
}
