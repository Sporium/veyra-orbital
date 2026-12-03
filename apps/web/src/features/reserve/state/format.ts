import { CABINS, type CabinCode } from '@veyra/shared';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `2031-03-14` -> `14 Mar 2031`. String maths only, so no timezone can shift the day. */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  const month = MONTHS[Number(m) - 1];
  return y && m && d && month ? `${Number(d)} ${month} ${y}` : iso;
}

export function nightsBetween(launch: string, back: string): number {
  const t = (s: string) => Date.parse(`${s}T00:00:00Z`);
  return Math.round((t(back) - t(launch)) / 86_400_000);
}

export const cabinName = (cabin: CabinCode | ''): string => (cabin ? CABINS[cabin].name : '');
