import type { ElementType, ReactNode } from 'react';

/** Content for assistive tech only. Not focusable; use SkipLink for focusable hidden controls. */
export function VisuallyHidden({ as, children }: { as?: ElementType; children: ReactNode }) {
  const Tag: ElementType = as ?? 'span';
  return <Tag className="sr-only">{children}</Tag>;
}
