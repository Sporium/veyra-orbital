import { randomCrockford } from './crockford';

/** `VO-31-7K2Q9M`: launch year, then six Crockford characters. Also used for the honeypot fake. */
export function generateReference(launchDate: string): string {
  return `VO-${launchDate.slice(2, 4)}-${randomCrockford(6)}`;
}
