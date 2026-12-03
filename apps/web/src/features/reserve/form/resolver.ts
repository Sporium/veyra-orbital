/**
 * The form's resolver: one zodResolver per step, built from the chosen departure's launch date so
 * the 18-75 age rule on launch day fires on the details step. Step 4 validates the full request.
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { makeReservationSchema, makeReservationSteps } from '@veyra/shared';
import type { FieldValues, Resolver } from 'react-hook-form';
import type { StepNumber } from '../state/draftStorage';
import { toSchemaInput, type FormValues } from './values';

/** Placeholder until a departure is chosen; step 1 never reads it. */
const FALLBACK_LAUNCH = '2031-01-01';

export function schemaForStep(step: StepNumber, launchDate: string | undefined) {
  const launch = launchDate ?? FALLBACK_LAUNCH;
  if (step === 4) return makeReservationSchema({ launchDate: launch });
  const steps = makeReservationSteps({ launchDate: launch });
  return step === 1 ? steps.departure : step === 2 ? steps.cabin : steps.details;
}

export function makeResolver(step: StepNumber, launchDate: string | undefined) {
  const inner = zodResolver(
    schemaForStep(step, launchDate) as never,
  ) as unknown as Resolver<FieldValues>;
  const resolver: Resolver<FormValues> = (values, context, options) =>
    inner(toSchemaInput(values) as FieldValues, context, options as never) as ReturnType<
      Resolver<FormValues>
    >;
  return resolver;
}
