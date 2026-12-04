import { useFormContext } from 'react-hook-form';
import { cn } from '../../../lib/cn';
import { Button } from '../../../components/ui/Button';
import type { DepartureAvailability } from '../../../lib/api';
import { formatDate, nightsBetween } from '../state/format';
import type { FormValues } from '../form/values';

interface Props {
  status: 'idle' | 'loading' | 'ready' | 'error';
  departures: readonly DepartureAvailability[];
  onRetry: () => void;
}

function Pips({ dep }: { dep: DepartureAvailability }) {
  const total = dep.cabins.reduce((n, c) => n + c.cabinsTotal, 0);
  const left = dep.cabins.reduce((n, c) => n + c.cabinsRemaining, 0);
  return (
    <span
      className="flex flex-wrap items-center gap-1"
      role="img"
      aria-label={`${left} of ${total} cabins left`}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className="rf-pip"
          style={{ ['--i' as string]: i }}
          data-on={i < left ? '' : undefined}
        />
      ))}
    </span>
  );
}

export function StepDeparture({ status, departures, onRetry }: Props) {
  const { register, watch, formState } = useFormContext<FormValues>();
  const selected = watch('departureId');
  const error = formState.errors.departureId?.message;

  if (status === 'loading' || status === 'idle') {
    return (
      <div aria-busy="true" aria-label="Loading departures" className="grid gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rf-skel h-[104px] rounded-input" />
        ))}
      </div>
    );
  }
  if (status === 'error') {
    return (
      <div role="alert" className="rounded-input border border-line p-6">
        <p className="text-body text-bone">We could not load the departures.</p>
        <p className="mt-1 text-small text-mist">Check your connection and try again.</p>
        <Button variant="ghost" className="mt-5" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <fieldset className="grid gap-3">
      <legend className="sr-only">Mission date</legend>
      {departures.map((dep) => {
        const disabled = dep.status !== 'open';
        return (
          <label
            key={dep.id}
            className="rf-option p-5 md:p-6"
            data-disabled={disabled ? '' : undefined}
          >
            <input
              type="radio"
              value={dep.id}
              disabled={disabled}
              aria-describedby={`dep-${dep.id}`}
              {...register('departureId')}
            />
            <span className="flex items-start justify-between gap-6">
              <span>
                <span className="block font-display text-title font-light text-bone">
                  {formatDate(dep.launchDate)}
                </span>
                <span
                  id={`dep-${dep.id}`}
                  className="mt-1 block font-mono text-mono-xs tracking-mono text-mist uppercase"
                >
                  {dep.code} · Back {formatDate(dep.returnDate)} ·{' '}
                  {nightsBetween(dep.launchDate, dep.returnDate)} nights
                </span>
              </span>
              <span className="flex flex-col items-end gap-2 text-right">
                {disabled ? (
                  <span className="font-mono text-mono-xs tracking-mono text-dust uppercase">
                    {dep.status === 'closed' ? 'Closed' : 'Waitlist soon'}
                  </span>
                ) : (
                  <Pips dep={dep} />
                )}
                <span
                  className={cn(
                    'font-mono text-mono-xs tracking-mono uppercase',
                    selected === dep.id ? 'text-terminator' : 'text-transparent',
                  )}
                  aria-hidden="true"
                >
                  Selected
                </span>
              </span>
            </span>
          </label>
        );
      })}
      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
