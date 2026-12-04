import { SITE } from '../content/site';

export interface LaunchCountdown {
  years: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** True once the launch moment has passed. */
  done: boolean;
}

/** Launch moment in epoch ms: launchDate at launchTimeUtc, UTC. */
export function launchEpoch(date: string = SITE.launchDate, time: string = SITE.launchTimeUtc) {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const [hh, mm] = time.split(':').map(Number) as [number, number];
  return Date.UTC(y, m - 1, d, hh, mm);
}

/** Whole calendar years, then days, hours, minutes, seconds until `target` (UTC, no DST). */
export function launchCountdown(now: Date, target: number = launchEpoch()): LaunchCountdown {
  const t = now.getTime();
  if (t >= target) return { years: 0, days: 0, hours: 0, minutes: 0, seconds: 0, done: true };
  let years = new Date(target).getUTCFullYear() - now.getUTCFullYear();
  const anniversary = (y: number) =>
    Date.UTC(
      now.getUTCFullYear() + y,
      now.getUTCMonth(),
      now.getUTCDate(),
      now.getUTCHours(),
      now.getUTCMinutes(),
      now.getUTCSeconds(),
    );
  while (years > 0 && anniversary(years) > target) years--;
  let rest = Math.floor((target - anniversary(years)) / 1000);
  const days = Math.floor(rest / 86_400);
  rest -= days * 86_400;
  const hours = Math.floor(rest / 3600);
  rest -= hours * 3600;
  const minutes = Math.floor(rest / 60);
  return { years, days, hours, minutes, seconds: rest - minutes * 60, done: false };
}

const p2 = (n: number) => String(n).padStart(2, '0');

/** `T− 4Y 103D 07:12:44` */
export function formatCountdown(c: LaunchCountdown): string {
  return `T− ${c.years}Y ${c.days}D ${p2(c.hours)}:${p2(c.minutes)}:${p2(c.seconds)}`;
}
