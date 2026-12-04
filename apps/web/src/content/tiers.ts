import { CABINS, type CabinCode } from '@veyra/shared/catalog';
import { formatCredits } from '@veyra/shared/money';

/** Mission tier copy. Prices and capacity come from the shared catalog, never from here. */
export interface TierView {
  code: CabinCode;
  name: string;
  suite: string;
  priceMinor: number;
  price: string;
  duration: string;
  includes: readonly string[];
  featured: boolean;
  href: string;
}

const COPY: Record<CabinCode, { suite: string; duration: string; includes: readonly string[] }> = {
  horizon: {
    suite: 'Horizon Cabin · 1 guest',
    duration: '7 nights in orbit · 3 weeks preparation',
    includes: [
      'Launch and return',
      'All meals',
      'Daily cupola session',
      'Earth Hours photography',
      'Letters Home',
    ],
  },
  meridian: {
    suite: 'Meridian Suite · 1 to 2 guests',
    duration: '7 nights in orbit · 3 weeks preparation',
    includes: [
      'Everything in Horizon',
      'A private cupola hour daily',
      'Dinner in the Cupola',
      'A companion seat',
    ],
  },
  zenith: {
    suite: 'Zenith Suite · 1 to 2 guests',
    duration: '7 nights in orbit · 4 weeks preparation incl. EVA training',
    includes: [
      'Everything in Meridian',
      'A dedicated host',
      'A Tethered Spacewalk',
      'A private return briefing',
      'A launch-day suite at the spaceport',
    ],
  },
};

export const TIERS: readonly TierView[] = (['horizon', 'meridian', 'zenith'] as const).map(
  (code) => ({
    code,
    name: CABINS[code].name,
    ...COPY[code],
    priceMinor: CABINS[code].pricePerCabinMinor,
    price: formatCredits(CABINS[code].pricePerCabinMinor),
    featured: code === 'meridian',
    href: `/reserve?cabin=${code}`,
  }),
);
