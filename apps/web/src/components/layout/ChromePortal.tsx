import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * index.html has fixed slots around <main>: #top-root (skip link, nav) and #bottom-root (footer),
 * so landmarks stay in reading order even though the prerendered hero lives inside <main>.
 * Chrome components render through this portal. Without the slot (tests, Storybook-like pages)
 * it renders inline.
 */
export function ChromePortal({ slot, children }: { slot: 'top' | 'bottom'; children: ReactNode }) {
  const target = typeof document === 'undefined' ? null : document.getElementById(`${slot}-root`);
  return target ? createPortal(children, target) : <>{children}</>;
}
