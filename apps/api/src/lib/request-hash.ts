import { createHash } from 'node:crypto';
import { canonicalJson, type Reservation } from '@veyra/shared';

/**
 * sha256 over the canonical JSON of the zod-normalised request, honeypot excluded. Hashing the
 * normalised output (trimmed, lower-cased email) means whitespace or key order never cause a
 * false IDEMPOTENCY_KEY_REUSED.
 */
export function requestHash(data: Reservation): string {
  // canonicalJson drops undefined, so blanking the honeypot removes it from the hash input.
  return createHash('sha256')
    .update(canonicalJson({ ...data, website: undefined }))
    .digest('hex');
}
