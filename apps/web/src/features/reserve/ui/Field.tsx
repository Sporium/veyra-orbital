import { useId, type ComponentPropsWithRef, type ReactNode } from 'react';
import { cn } from '../../../lib/cn';

interface FieldProps {
  label: string;
  /** Error message from the form state. Linked through aria-describedby. */
  error?: string | undefined;
  hint?: string | undefined;
  optional?: boolean;
  className?: string;
  children: (a11y: {
    id: string;
    'aria-invalid': boolean | undefined;
    'aria-describedby': string | undefined;
  }) => ReactNode;
}

/** Label, control slot, hint and error. Focus draws a 1 px terminator underline (reserve.css). */
export function Field({ label, error, hint, optional, className, children }: FieldProps) {
  const uid = useId();
  const id = `f-${uid}`;
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={cn('rf-field', className)} data-invalid={error ? '' : undefined}>
      <label
        htmlFor={id}
        className="mb-2 flex items-baseline justify-between font-mono text-mono-xs tracking-mono text-mist uppercase"
      >
        <span>{label}</span>
        {optional ? <span className="text-dust">Optional</span> : null}
      </label>
      <div className="rf-control">
        {children({
          id,
          'aria-invalid': error ? true : undefined,
          'aria-describedby': describedBy || undefined,
        })}
        <span className="rf-underline" aria-hidden="true" />
      </div>
      {hint && !error ? (
        <p id={`${id}-hint`} className="mt-2 text-small text-dust">
          {hint}
        </p>
      ) : null}
      <p
        id={`${id}-err`}
        className="rf-error mt-2 flex items-start gap-2 text-small text-danger"
        hidden={!error}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          aria-hidden="true"
          className="mt-[3px] shrink-0"
        >
          <circle cx="7" cy="7" r="6" fill="none" stroke="currentColor" />
          <path d="M7 4v3.6M7 9.6v.1" stroke="currentColor" strokeLinecap="round" />
        </svg>
        {/* The native date control shows the browser's own format, so drop the ISO hint. */}
        <span>{error?.replace(/\s*\(YYYY-MM-DD\)/, '')}</span>
      </p>
    </div>
  );
}

const control =
  'block w-full rounded-input border border-line bg-hull px-4 py-3 text-body text-bone placeholder:text-dust ' +
  'transition-[border-color] duration-(--dur-ui) ease-(--ease-ui) hover:border-line-strong focus:border-line-strong focus:outline-none ' +
  'aria-[invalid=true]:border-danger/70';

export const Input = ({ className, ...rest }: ComponentPropsWithRef<'input'>) => (
  <input className={cn(control, 'min-h-12', className)} {...rest} />
);

export const Textarea = ({ className, ...rest }: ComponentPropsWithRef<'textarea'>) => (
  <textarea className={cn(control, 'min-h-28 resize-y', className)} {...rest} />
);

export const Select = ({ className, children, ...rest }: ComponentPropsWithRef<'select'>) => (
  <select className={cn(control, 'rf-select min-h-12 appearance-none pr-10', className)} {...rest}>
    {children}
  </select>
);

/** A consent checkbox: native input (keyboard and AT for free), 44 px target. */
export function Checkbox({
  label,
  error,
  ...rest
}: { label: ReactNode; error?: string | undefined } & Omit<
  ComponentPropsWithRef<'input'>,
  'type'
>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="rf-check flex min-h-11 cursor-pointer items-start gap-4 py-2">
        <input id={id} type="checkbox" aria-invalid={error ? true : undefined} {...rest} />
        <span className="rf-box mt-[2px]" aria-hidden="true">
          <svg viewBox="0 0 14 14" width="14" height="14">
            <path d="M3 7.4l2.6 2.6L11 4.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </span>
        <span className="text-small text-mist">{label}</span>
      </label>
      {error ? (
        <p role="alert" className="mt-1 pl-9 text-small text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
