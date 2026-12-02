import { cn } from '../../lib/cn';
import { useInView } from '../../lib/use-in-view';

export interface SectionLabelProps {
  /** Section number, shown zero-padded: 2 -> "02". */
  index: number;
  /** "THE STATION". Rendered uppercase; pass the words as they should be read. */
  children: string;
  /** Pins the label in the left margin column while its section scrolls (desktop), top: 96px. */
  sticky?: boolean;
  className?: string;
}

/**
 * `02 / THE STATION`: the hairline-and-mono label that opens every section. The hairline draws in
 * from the centre when the label enters the viewport (scaleX, transform only). At motion level
 * `reduced` it simply fades (see primitives.css).
 */
export function SectionLabel({ index, children, sticky, className }: SectionLabelProps) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const num = String(index).padStart(2, '0');
  return (
    <div
      ref={ref}
      data-in={inView ? '' : undefined}
      className={cn(
        'section-label font-mono text-mono-s font-[450] tracking-mono text-mist uppercase tnum',
        sticky && 'md:sticky md:top-24',
        className,
      )}
    >
      <span className="section-label__rule block h-px w-full bg-line-strong" aria-hidden="true" />
      <p className="mt-4 flex gap-[0.6em]">
        <span className="text-terminator">{num}</span>
        <span aria-hidden="true">/</span>
        <span>{children}</span>
      </p>
    </div>
  );
}
