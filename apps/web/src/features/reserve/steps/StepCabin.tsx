import { CABINS, CABIN_LIST, formatCredits, type CabinCode } from '@veyra/shared';
import { useFormContext } from 'react-hook-form';
import type { DepartureAvailability } from '../../../lib/api';
import type { FormValues } from '../form/values';

const WINDOWS: Record<CabinCode, string> = {
  horizon: 'M20 6a14 14 0 1 0 0.01 0z',
  meridian: 'M6 6h28v28H6z',
  zenith: 'M6 34V20a14 14 0 0 1 28 0v14z',
};

export function StepCabin({ departure }: { departure: DepartureAvailability | undefined }) {
  const { register, watch, setValue, formState } = useFormContext<FormValues>();
  const cabin = watch('cabin');
  const guests = watch('guests');
  const capacity = cabin ? CABINS[cabin].capacityGuests : 1;
  const error = formState.errors.cabin?.message ?? formState.errors.guests?.message;

  return (
    <div className="grid gap-8">
      <fieldset className="grid gap-3">
        <legend className="sr-only">Cabin</legend>
        {CABIN_LIST.map((c) => {
          const live = departure?.cabins.find((x) => x.cabin === c.code);
          const remaining = live?.cabinsRemaining ?? 0;
          const soldOut = !live || remaining === 0;
          const reg = register('cabin', {
            onChange: () => {
              if (CABINS[c.code].capacityGuests < 2) setValue('guests', 1);
            },
          });
          return (
            <label
              key={c.code}
              className="rf-option p-5 md:p-6"
              data-disabled={soldOut ? '' : undefined}
            >
              <input
                type="radio"
                value={c.code}
                disabled={soldOut}
                aria-describedby={`cab-${c.code}`}
                {...reg}
              />
              <span className="flex items-start gap-5">
                <svg
                  className="rf-window shrink-0 text-bone"
                  width="40"
                  height="40"
                  viewBox="0 0 40 40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  aria-hidden="true"
                >
                  <path className="draw" pathLength={1} d={WINDOWS[c.code]} />
                </svg>
                <span className="flex-1">
                  <span className="flex items-baseline justify-between gap-4">
                    <span className="font-display text-title font-light text-bone">{c.name}</span>
                    <span className="font-mono text-mono-s tracking-mono text-bone tnum">
                      {live ? formatCredits(live.pricePerCabinMinor) : ''}
                    </span>
                  </span>
                  <span id={`cab-${c.code}`} className="mt-1 block text-small text-mist">
                    {c.tagline}
                  </span>
                  <span className="mt-3 block font-mono text-mono-xs tracking-mono text-dust uppercase">
                    {soldOut ? 'Sold out' : `${remaining} of ${live?.cabinsTotal ?? 0} cabins left`}{' '}
                    · {c.capacityGuests === 1 ? '1 guest' : 'Up to 2 guests'} · per cabin
                  </span>
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-mono text-mono-xs tracking-mono text-mist uppercase">
          Guests
        </legend>
        <div className="flex gap-3">
          {([1, 2] as const).map((n) => (
            <label key={n} className="rf-seg">
              <input
                type="radio"
                name="guests"
                value={n}
                checked={guests === n}
                disabled={n === 2 && capacity < 2}
                onChange={() => setValue('guests', n, { shouldValidate: true })}
              />
              {n}
            </label>
          ))}
        </div>
        {cabin && capacity < 2 ? (
          <p className="mt-2 text-small text-dust">{CABINS[cabin].name} fits one guest.</p>
        ) : null}
      </fieldset>
      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
