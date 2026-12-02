import { creditsToMinor } from './money';

export const CABIN_CODES = ['horizon', 'meridian', 'zenith'] as const;
export type CabinCode = (typeof CABIN_CODES)[number];

export interface CabinTier {
  code: CabinCode;
  name: string;
  tagline: string;
  /** Price for the whole cabin, in minor units (100 per VC). */
  pricePerCabinMinor: number;
  /** Maximum guests who can share one cabin. */
  capacityGuests: 1 | 2;
  features: readonly string[];
}

export const CABINS: Readonly<Record<CabinCode, CabinTier>> = {
  horizon: {
    code: 'horizon',
    name: 'Horizon',
    tagline: 'A private cabin with a single window onto the limb.',
    pricePerCabinMinor: creditsToMinor(2_450_000),
    capacityGuests: 1,
    features: ['Single occupancy', 'Window berth', 'Shared observation lounge'],
  },
  meridian: {
    code: 'meridian',
    name: 'Meridian',
    tagline: 'Room for two, with a wide window and a quiet corner.',
    pricePerCabinMinor: creditsToMinor(3_800_000),
    capacityGuests: 2,
    features: ['Up to two guests', 'Wide window', 'Private dining alcove'],
  },
  zenith: {
    code: 'zenith',
    name: 'Zenith',
    tagline: 'The largest cabin on the station, facing the sunrise.',
    pricePerCabinMinor: creditsToMinor(6_200_000),
    capacityGuests: 2,
    features: ['Up to two guests', 'Panoramic window', 'Priority observation hours'],
  },
};

export const CABIN_LIST: readonly CabinTier[] = CABIN_CODES.map((code) => CABINS[code]);

export function isCabinCode(value: unknown): value is CabinCode {
  return typeof value === 'string' && (CABIN_CODES as readonly string[]).includes(value);
}

export interface Experience {
  id: string;
  name: string;
  summary: string;
}

export const EXPERIENCES: readonly Experience[] = [
  {
    id: 'sunrise',
    name: 'Sixteen sunrises',
    summary: 'Every day the station circles the Earth sixteen times.',
  },
  {
    id: 'weightless-dining',
    name: 'Weightless dining',
    summary: 'A tasting menu designed for microgravity.',
  },
  {
    id: 'observation-hours',
    name: 'Observation hours',
    summary: 'Quiet time at the largest window on the station.',
  },
  {
    id: 'night-passes',
    name: 'Night passes',
    summary: 'City lights across a continent, in silence.',
  },
];
