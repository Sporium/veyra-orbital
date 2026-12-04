/** Site-wide facts and routes. Pure data and pure functions: also read by the build-time prerender. */

/** Placeholder origin used when VITE_SITE_URL is not set. */
export const SITE_URL_DEFAULT = 'https://veyra-orbital.example';

/** Fictional contact addresses (the `.example` TLD is reserved and never resolves). One place to change them. */
export const CONTACT = {
  press: 'press@veyra-orbital.example',
  careers: 'careers@veyra-orbital.example',
  general: 'hello@veyra-orbital.example',
  reservations: 'reservations@veyra-orbital.example',
} as const;

export const SITE = {
  name: 'Veyra Orbital',
  wordmark: 'VEYRA ORBITAL',
  /** Public origin, for canonical and OG tags. Override at build time with VITE_SITE_URL. */
  // `import.meta.env` is undefined when this file is loaded by the vite config (node), hence `?.`.
  url: import.meta.env?.VITE_SITE_URL || SITE_URL_DEFAULT,
  description: 'A private station, 408 km up. Week-long stays from 2031.',
  /** First flights. The launch moment is 06:00 UTC (success countdown counts to it). */
  launchDate: '2031-03-14',
  launchTimeUtc: '06:00',
  altitudeKm: 408,
  velocityKmS: 7.66,
  orbitMinutes: 92,
} as const;

export const ROUTES = {
  landing: '/',
  reserve: '/reserve',
} as const;

/** In-page anchors. The altitude ruler and the nav both read this list, in page order. */
export const SECTIONS = [
  { id: 'hero', label: 'Hero', ruler: 'HERO' },
  { id: 'journey', label: 'Journey', ruler: 'JOURNEY' },
  { id: 'station', label: 'Station', ruler: 'STATION' },
  { id: 'earth', label: 'Earth', ruler: 'EARTH' },
  { id: 'missions', label: 'Missions', ruler: 'MISSIONS' },
  { id: 'faq', label: 'FAQ', ruler: 'FAQ' },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

/** Calendar difference in whole years and remaining days, UTC, no timezone drift. */
export function countdownParts(from: Date, to: string = SITE.launchDate) {
  const [ty, tm, td] = to.split('-').map(Number) as [number, number, number];
  const fy = from.getUTCFullYear();
  const fm = from.getUTCMonth();
  const fd = from.getUTCDate();
  const target = Date.UTC(ty, tm - 1, td);
  let years = ty - fy;
  // Step back a year while the anniversary lands after the target.
  while (years > 0 && Date.UTC(fy + years, fm, fd) > target) years--;
  const anchor = Date.UTC(fy + Math.max(years, 0), fm, fd);
  const days = Math.max(0, Math.round((target - anchor) / 86_400_000));
  return { years: Math.max(years, 0), days };
}

/** `T− 4Y 103D`, with the typographic minus the instruments use. */
export function countdownLabel(from: Date, to: string = SITE.launchDate): string {
  const { years, days } = countdownParts(from, to);
  return `T− ${years}Y ${days}D`;
}
