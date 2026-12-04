import { formatCredits } from '@veyra/shared';
import type { ReactNode } from 'react';
import { Button } from '../../../components/ui/Button';
import type { DepartureAvailability } from '../../../lib/api';
import type { FormValues } from '../form/values';
import { cabinName, formatDate } from '../state/format';
import { totalFor } from '../state/total';

function Block({
  title,
  onEdit,
  disabled,
  children,
}: {
  title: string;
  onEdit: () => void;
  disabled: boolean;
  children: ReactNode;
}) {
  return (
    <div className="border-t border-line py-5">
      <div className="flex items-baseline justify-between">
        <h3 className="font-mono text-mono-xs tracking-mono text-dust uppercase">{title}</h3>
        <button
          type="button"
          onClick={onEdit}
          disabled={disabled}
          className="min-h-11 px-2 text-small text-mist underline underline-offset-4 hover:text-bone disabled:opacity-40"
        >
          Edit<span className="sr-only"> {title}</span>
        </button>
      </div>
      <div className="mt-1 text-body text-bone">{children}</div>
    </div>
  );
}

interface Props {
  values: FormValues;
  departure: DepartureAvailability | undefined;
  submitting: boolean;
  onEdit: (step: 1 | 2 | 3) => void;
  onSubmit: () => void;
  panel: ReactNode;
}

export function StepReview({ values, departure, submitting, onEdit, onSubmit, panel }: Props) {
  const total = totalFor(values, departure);
  const guestsLine = [
    values.lead.firstName + ' ' + values.lead.lastName,
    values.guests === 2 ? values.companion.firstName + ' ' + values.companion.lastName : null,
  ]
    .filter(Boolean)
    .join(' and ');
  return (
    <div>
      <Block title="Departure" onEdit={() => onEdit(1)} disabled={submitting}>
        {departure ? `${formatDate(departure.launchDate)} · ${departure.code}` : '—'}
      </Block>
      <Block title="Cabin" onEdit={() => onEdit(2)} disabled={submitting}>
        {cabinName(values.cabin)}, {values.guests} {values.guests === 1 ? 'guest' : 'guests'}
      </Block>
      <Block title="Guests" onEdit={() => onEdit(3)} disabled={submitting}>
        <span className="block">{guestsLine}</span>
        <span className="block text-small text-mist">{values.lead.email}</span>
      </Block>
      <div className="flex items-baseline justify-between border-t border-line py-5">
        <span className="font-mono text-mono-xs tracking-mono text-dust uppercase">Total</span>
        <span className="font-mono text-[1.375rem] text-bone tnum">
          {total ? formatCredits(total) : '—'}
        </span>
      </div>
      <p className="text-small text-dust">
        Nothing is charged online. A specialist contacts you about screening and payment.
      </p>
      <div className="mt-6" aria-live="polite">
        {panel}
      </div>
      <Button
        size="lg"
        className="mt-6 w-full sm:w-auto"
        onClick={onSubmit}
        disabled={submitting}
        aria-busy={submitting}
      >
        {submitting ? 'Reserving…' : 'Reserve my seat'}
      </Button>
    </div>
  );
}
