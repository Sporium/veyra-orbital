import { encodeCrockford, randomCrockford } from './crockford';

/** 26-character sortable id: 48-bit millisecond time plus 80 random bits. */
export function ulid(now: number = Date.now()): string {
  return encodeCrockford(now, 10) + randomCrockford(16);
}
