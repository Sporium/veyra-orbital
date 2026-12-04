import { quoteTotalMinor } from '@veyra/shared';
import type { DepartureAvailability } from '../../../lib/api';
import type { FormValues } from '../form/values';

/** Total in minor units for the current selection, or null until a cabin and departure are chosen. */
export function totalFor(
  values: Pick<FormValues, 'cabin' | 'guests'>,
  dep: DepartureAvailability | undefined,
) {
  if (!values.cabin || !dep) return null;
  const price = dep.cabins.find((c) => c.cabin === values.cabin)?.pricePerCabinMinor;
  return price ? quoteTotalMinor({ pricePerCabinMinor: price, guests: values.guests }) : null;
}
