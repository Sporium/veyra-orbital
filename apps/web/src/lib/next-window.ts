import { SITE } from '../content/site';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** `2031-03-14` -> `14 MAR 2031`, by string, never through Date (no timezone shifts). */
export function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1] ?? ''} ${y}`;
}

export interface NextWindowInput {
  code: string;
  launchDate: string;
  status: string;
  cabins: ReadonlyArray<{ cabinsRemaining: number }>;
}

/** The mono tag under the final CTA. Falls back to the static first-flight date when the API is down. */
export function nextWindowTag(departures: readonly NextWindowInput[] | null): {
  label: string;
  left: number | null;
} {
  const open = departures?.find((d) => d.status === 'open');
  if (!open) return { label: `NEXT WINDOW · ${shortDate(SITE.launchDate)}`, left: null };
  const left = open.cabins.reduce((n, c) => n + c.cabinsRemaining, 0);
  return { label: `NEXT WINDOW · ${open.code} · ${shortDate(open.launchDate)}`, left };
}
