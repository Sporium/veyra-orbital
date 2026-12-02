import { z } from 'zod';
import { isIsoDate } from '../age';
import { isCountryCode } from '../countries';

/** Real calendar date as `YYYY-MM-DD`. Kept as a string, never turned into a Date. */
export const isoDateSchema = z
  .string()
  .refine((value) => isIsoDate(value), { message: 'Enter a valid date (YYYY-MM-DD).' });

export const nameSchema = z
  .string()
  .trim()
  .min(1, 'Required.')
  .max(60, 'Use 60 characters or fewer.')
  .regex(/^[\p{L}\p{M}][\p{L}\p{M} '-]*$/u, 'Use letters, spaces, hyphens and apostrophes only.');

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, 'Use 254 characters or fewer.')
  .pipe(z.email('Enter a valid email address.'));

const e164 = z.string().regex(/^\+[1-9]\d{6,14}$/, 'Use international format, e.g. +46701234567.');

/** Optional. An empty string (an untouched form field) normalises to `undefined`. */
export const phoneSchema = z
  .union([
    z
      .string()
      .trim()
      .length(0)
      .transform(() => undefined),
    z.string().trim().pipe(e164),
  ])
  .optional();

export const countrySchema = z
  .string()
  .trim()
  .toUpperCase()
  .refine((value) => isCountryCode(value), { message: 'Choose a country.' });

export const notesSchema = z
  .string()
  .trim()
  .max(500, 'Use 500 characters or fewer.')
  .transform((value) => (value === '' ? undefined : value))
  .optional();
