/**
 * The one pricing rule. Price is per cabin: one or two guests share a cabin at the same price.
 * Used by the API (against the locked DB row) and by the web (against availability).
 */
export function quoteTotalMinor(input: { pricePerCabinMinor: number; guests: number }): number {
  const { pricePerCabinMinor, guests } = input;
  if (!Number.isSafeInteger(pricePerCabinMinor) || pricePerCabinMinor <= 0) {
    throw new RangeError('pricePerCabinMinor must be a positive safe integer');
  }
  if (guests !== 1 && guests !== 2) {
    throw new RangeError('guests must be 1 or 2');
  }
  return pricePerCabinMinor;
}
