import { CABINS, formatCredits } from '@veyra/shared';
import { totalFor } from '../state/total';
import type { DepartureAvailability } from '../../../lib/api';
import type { FormValues } from '../form/values';
import { cabinName, formatDate } from '../state/format';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-t border-line py-3">
      <dt className="font-mono text-mono-xs tracking-mono text-dust uppercase">{label}</dt>
      <dd className="text-right text-small text-bone">{value || '—'}</dd>
    </div>
  );
}

export function Summary({
  values,
  departure,
}: {
  values: FormValues;
  departure: DepartureAvailability | undefined;
}) {
  const total = totalFor(values, departure);
  return (
    <aside
      aria-label="Reservation summary"
      className="rounded-input border border-line bg-deep p-6 md:p-8"
    >
      <p className="font-mono text-mono-xs tracking-mono text-mist uppercase">Your seat</p>
      <dl className="mt-5">
        <Row
          label="Departure"
          value={departure ? `${formatDate(departure.launchDate)} · ${departure.code}` : ''}
        />
        <Row label="Cabin" value={cabinName(values.cabin)} />
        <Row
          label="Guests"
          value={
            values.cabin
              ? `${values.guests}${CABINS[values.cabin].capacityGuests < 2 ? '' : ''}`
              : ''
          }
        />
      </dl>
      <div className="mt-4 border-t border-line pt-5">
        <p className="font-mono text-mono-xs tracking-mono text-dust uppercase">Total</p>
        <p
          aria-live="polite"
          className="mt-2 font-mono text-[1.625rem] tracking-[-0.01em] text-bone tnum"
        >
          {total ? formatCredits(total) : 'VC —'}
        </p>
      </div>
    </aside>
  );
}
