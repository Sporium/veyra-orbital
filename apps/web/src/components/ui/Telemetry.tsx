import type { Ref } from 'react';
import { cn } from '../../lib/cn';

export interface TelemetryProps {
  label: string;
  value: string | number;
  unit?: string;
  size?: 'xs' | 's';
  /** For HUDs that write the number imperatively on the ticker (no React re-render per frame). */
  valueRef?: Ref<HTMLSpanElement>;
  className?: string;
}

/**
 * Instrument readout: `ALT 408 KM`. Geist Mono, uppercase, tabular slashed-zero figures so a
 * changing number never shifts its neighbours. The label is dimmer than the value.
 */
export function Telemetry({ label, value, unit, size = 's', valueRef, className }: TelemetryProps) {
  return (
    <span
      className={cn(
        'inline-flex items-baseline gap-[0.7em] font-mono font-[450] tracking-mono uppercase tnum',
        size === 's' ? 'text-mono-s' : 'text-mono-xs',
        className,
      )}
    >
      <span className="text-dust">{label}</span>
      <span ref={valueRef} className="text-bone">
        {value}
      </span>
      {unit ? <span className="text-mist">{unit}</span> : null}
    </span>
  );
}

/** Several readouts on one line, as in the manifesto: `ALT 408 KM · VEL 7.66 KM/S`. */
export function TelemetryRow({
  items,
  size,
  className,
}: {
  items: ReadonlyArray<{ label: string; value: string | number; unit?: string }>;
  size?: 'xs' | 's';
  className?: string;
}) {
  return (
    <p className={cn('flex flex-wrap gap-x-[1.6em] gap-y-2', className)}>
      {items.map((it) => (
        <Telemetry key={it.label} size={size ?? 's'} {...it} />
      ))}
    </p>
  );
}
