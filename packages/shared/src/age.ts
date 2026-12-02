/**
 * Dates are `YYYY-MM-DD` strings end to end. Nothing here builds a `Date`, so the 18/75 boundary
 * cannot shift with the machine's timezone.
 */
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export type IsoDate = string;

interface Ymd {
  y: number;
  m: number;
  d: number;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

function parse(value: string): Ymd | null {
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (y < 1 || m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) return null;
  return { y, m, d };
}

/** True for a real calendar date written as `YYYY-MM-DD`. */
export function isIsoDate(value: string): boolean {
  return parse(value) !== null;
}

/**
 * Whole years completed on `onDate`. A Feb 29 birthday counts as Mar 1 in non-leap years.
 * Throws on malformed input, callers validate with `isIsoDate` first.
 */
export function ageOn(dateOfBirth: IsoDate, onDate: IsoDate): number {
  const dob = parse(dateOfBirth);
  const on = parse(onDate);
  if (!dob || !on) throw new RangeError('ageOn expects YYYY-MM-DD dates');

  const birthdayMonth = dob.m === 2 && dob.d === 29 && !isLeapYear(on.y) ? 3 : dob.m;
  const birthdayDay = dob.m === 2 && dob.d === 29 && !isLeapYear(on.y) ? 1 : dob.d;
  const hadBirthday = on.m > birthdayMonth || (on.m === birthdayMonth && on.d >= birthdayDay);
  return on.y - dob.y - (hadBirthday ? 0 : 1);
}
