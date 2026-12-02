import type { ComponentPropsWithoutRef, CSSProperties, ElementType, ReactNode } from 'react';
import { cn } from '../../lib/cn';

type Polymorphic<T extends ElementType> = {
  as?: T;
  children?: ReactNode;
  className?: string;
} & Omit<ComponentPropsWithoutRef<T>, 'as' | 'className' | 'children'>;

/** Page content column: max 1440, side margin clamp(20px, 5vw, 96px). */
export function Container<T extends ElementType = 'div'>({
  as,
  className,
  ...rest
}: Polymorphic<T>) {
  const Tag: ElementType = as ?? 'div';
  return <Tag className={cn('mx-auto w-full max-w-content px-margin', className)} {...rest} />;
}

/**
 * The 12-column grid (4 columns below 768px) with the fluid gutter.
 * Children place themselves with <Col>.
 */
export function Grid<T extends ElementType = 'div'>({ as, className, ...rest }: Polymorphic<T>) {
  const Tag: ElementType = as ?? 'div';
  return (
    <Tag className={cn('grid grid-cols-4 gap-x-gutter md:grid-cols-12', className)} {...rest} />
  );
}

export interface ColProps {
  /** Desktop (md+) 1-based start column on the 12-col grid. */
  start?: number;
  /** Desktop span in columns. Default 12 (the full row). */
  span?: number;
  /** Mobile start/span on the 4-col grid. Default: full width. */
  mobileStart?: number;
  mobileSpan?: number;
  as?: ElementType;
  className?: string;
  children?: ReactNode;
}

/** A grid child positioned in columns. Asymmetry is the default: text in 1-5 or 2-6. */
export function Col({
  start = 1,
  span = 12,
  mobileStart = 1,
  mobileSpan = 4,
  as,
  className,
  children,
}: ColProps) {
  const Tag: ElementType = as ?? 'div';
  const style = {
    '--col-m': `${mobileStart} / span ${mobileSpan}`,
    '--col-d': `${start} / span ${span}`,
  } as CSSProperties;
  return (
    <Tag className={cn('col', className)} style={style}>
      {children}
    </Tag>
  );
}
