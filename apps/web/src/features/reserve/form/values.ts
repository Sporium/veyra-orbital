import type { CabinCode } from '@veyra/shared';

export interface GuestFields {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  dateOfBirth: string;
}

export interface CompanionFields {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
}

/** What the form holds. Strings stay strings (empty = untouched); the schema normalises them. */
export interface FormValues {
  departureId: string;
  cabin: CabinCode | '';
  guests: 1 | 2;
  lead: GuestFields;
  companion: CompanionFields;
  notes: string;
  consent: { terms: boolean; medicalScreening: boolean };
  /** Honeypot. Real users never see it. */
  website: string;
}

export const EMPTY_VALUES: FormValues = {
  departureId: '',
  cabin: '',
  guests: 1,
  lead: { firstName: '', lastName: '', email: '', phone: '', country: '', dateOfBirth: '' },
  companion: { firstName: '', lastName: '', dateOfBirth: '' },
  notes: '',
  consent: { terms: false, medicalScreening: false },
  website: '',
};

/**
 * The shape the shared schemas expect: no companion unless there are two guests. Everything else
 * is passed through untouched, so zod's trimming and normalisation stay the single source of truth.
 */
export function toSchemaInput(values: FormValues): Record<string, unknown> {
  const { companion, ...rest } = values;
  return values.guests === 2 ? { ...rest, companion } : rest;
}
