import type { CSSProperties, ElementType, ReactNode } from 'react';
import { Fragment } from 'react';
import { cn } from '../../lib/cn';
import { useInView } from '../../lib/use-in-view';

export interface TextRevealProps {
  /** Heading level or any block element. Default h2. */
  as?: ElementType;
  /** One entry per visual line. Editorial control: lines are never auto-measured. */
  lines: readonly ReactNode[];
  /** Delay between lines in ms. Plan: 60-80. Default 70. */
  stagger?: number;
  /** Delay before the first line, ms. */
  delay?: number;
  /** Start revealed (above the fold, or the parent already waits for its own trigger). */
  immediate?: boolean;
  className?: string;
  lineClassName?: string;
}

/**
 * Masked line reveal: each line rises from below its own clip (translateY 110% -> 0) on
 * --ease-drift, staggered 70 ms. Transform only. Starts when the heading's top crosses 70% of the
 * viewport. At motion level `reduced` it becomes a 200 ms fade (primitives.css). The accessible
 * text is the lines joined by spaces; nothing is split per letter.
 *
 * Not for the hero h1, which is prerendered and animated by CSS keyframes (never rewritten).
 */
export function TextReveal({
  as,
  lines,
  stagger = 70,
  delay = 0,
  immediate,
  className,
  lineClassName,
}: TextRevealProps) {
  const Tag: ElementType = as ?? 'h2';
  const [ref, inView] = useInView<HTMLElement>();
  const style = { '--stagger': `${stagger}ms`, '--delay': `${delay}ms` } as CSSProperties;
  return (
    <Tag
      ref={ref}
      data-in={immediate || inView ? '' : undefined}
      className={cn('text-reveal', className)}
      style={style}
    >
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 ? ' ' : null}
          <span className={cn('text-reveal__line', lineClassName)}>
            <span className="text-reveal__inner" style={{ '--i': i } as CSSProperties}>
              {line}
            </span>
          </span>
        </Fragment>
      ))}
    </Tag>
  );
}
