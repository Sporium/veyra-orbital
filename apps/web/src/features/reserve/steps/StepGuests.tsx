import { COUNTRY_CODES } from '@veyra/shared';
import { useMemo } from 'react';
import { useFormContext } from 'react-hook-form';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { Checkbox, Field, Input, Select, Textarea } from '../ui/Field';
import type { FormValues } from '../form/values';

function useCountries() {
  return useMemo(() => {
    const names =
      typeof Intl.DisplayNames === 'function'
        ? new Intl.DisplayNames(['en'], { type: 'region' })
        : null;
    return COUNTRY_CODES.map((code) => ({ code, name: names?.of(code) ?? code })).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, []);
}

export function StepGuests({ launchDate }: { launchDate: string | undefined }) {
  const { register, watch, formState } = useFormContext<FormValues>();
  const e = formState.errors;
  const guests = watch('guests');
  const notes = watch('notes') ?? '';
  const countries = useCountries();
  const dobHint = launchDate ? 'Guests must be 18 to 75 on launch day.' : undefined;

  return (
    <div className="grid gap-10">
      <fieldset className="grid gap-5 md:grid-cols-2">
        <legend className="mb-5 font-mono text-mono-xs tracking-mono text-mist uppercase md:col-span-2">
          Lead guest
        </legend>
        <Field label="First name" error={e.lead?.firstName?.message}>
          {(a) => <Input autoComplete="given-name" {...a} {...register('lead.firstName')} />}
        </Field>
        <Field label="Last name" error={e.lead?.lastName?.message}>
          {(a) => <Input autoComplete="family-name" {...a} {...register('lead.lastName')} />}
        </Field>
        <Field label="Email" error={e.lead?.email?.message} className="md:col-span-2">
          {(a) => (
            <Input
              type="email"
              autoComplete="email"
              inputMode="email"
              {...a}
              {...register('lead.email')}
            />
          )}
        </Field>
        <Field
          label="Phone"
          optional
          hint="International format, e.g. +46701234567."
          error={e.lead?.phone?.message}
        >
          {(a) => (
            <Input
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              {...a}
              {...register('lead.phone')}
            />
          )}
        </Field>
        <Field label="Country" error={e.lead?.country?.message}>
          {(a) => (
            <Select autoComplete="country" {...a} {...register('lead.country')}>
              <option value="">Choose a country</option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Date of birth" hint={dobHint} error={e.lead?.dateOfBirth?.message}>
          {(a) => (
            <Input type="date" autoComplete="bday" {...a} {...register('lead.dateOfBirth')} />
          )}
        </Field>
      </fieldset>

      <AnimatePresence initial={false}>
        {guests === 2 ? (
          <m.fieldset
            key="companion"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <legend className="mb-5 font-mono text-mono-xs tracking-mono text-mist uppercase">
              Companion
            </legend>
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="First name" error={e.companion?.firstName?.message}>
                {(a) => <Input autoComplete="off" {...a} {...register('companion.firstName')} />}
              </Field>
              <Field label="Last name" error={e.companion?.lastName?.message}>
                {(a) => <Input autoComplete="off" {...a} {...register('companion.lastName')} />}
              </Field>
              <Field label="Date of birth" hint={dobHint} error={e.companion?.dateOfBirth?.message}>
                {(a) => (
                  <Input
                    type="date"
                    autoComplete="off"
                    {...a}
                    {...register('companion.dateOfBirth')}
                  />
                )}
              </Field>
            </div>
          </m.fieldset>
        ) : null}
      </AnimatePresence>

      <Field label="Notes" optional hint={`${notes.length} / 500`} error={e.notes?.message}>
        {(a) => <Textarea maxLength={600} {...a} {...register('notes')} />}
      </Field>

      <fieldset>
        <legend className="sr-only">Consent</legend>
        <Checkbox
          label="I accept the terms of reservation."
          error={e.consent?.terms?.message}
          {...register('consent.terms')}
        />
        <Checkbox
          label="I agree to the medical screening before flight."
          error={e.consent?.medicalScreening?.message}
          {...register('consent.medicalScreening')}
        />
      </fieldset>

      {/* Honeypot: off screen, inert (not focusable, hidden from assistive tech). */}
      <div className="rf-honeypot" aria-hidden="true" inert>
        <label>
          Website
          <input type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
        </label>
      </div>
    </div>
  );
}
