/** Veyra Credits (VC) are virtual coins. Money is always an integer count of minor units. */
export const CURRENCY = 'VC' as const;
export type Currency = typeof CURRENCY;

/** 100 minor units per VC. */
export const MINOR_PER_CREDIT = 100;

export function creditsToMinor(credits: number): number {
  return Math.round(credits * MINOR_PER_CREDIT);
}

/** `380000000` -> `VC 3,800,000`. Fractional credits are shown only when present. */
export function formatCredits(minor: number): string {
  if (!Number.isSafeInteger(minor)) {
    throw new RangeError('minor units must be a safe integer');
  }
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(minor);
  const whole = Math.floor(abs / MINOR_PER_CREDIT);
  const fraction = abs % MINOR_PER_CREDIT;
  const grouped = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const tail = fraction === 0 ? '' : `.${fraction.toString().padStart(2, '0')}`;
  return `${sign}${CURRENCY} ${grouped}${tail}`;
}

/** `245000000` -> `VC 2.45M`, for marketing copy. */
export function formatCreditsCompact(minor: number): string {
  const credits = minor / MINOR_PER_CREDIT;
  if (credits >= 1_000_000) {
    return `${CURRENCY} ${Number((credits / 1_000_000).toFixed(2))}M`;
  }
  if (credits >= 1_000) {
    return `${CURRENCY} ${Number((credits / 1_000).toFixed(1))}K`;
  }
  return `${CURRENCY} ${credits}`;
}
