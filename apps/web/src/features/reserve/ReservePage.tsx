import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { FormProvider, useForm, type Path, type Resolver } from 'react-hook-form';
import { useSearchParams } from 'react-router';
import { AnimatePresence, LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import * as m from 'motion/react-m';
import {
  CABINS,
  isCabinCode,
  makeReservationSchema,
  stepForPath,
  type CabinCode,
} from '@veyra/shared';
import { ApiError } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { useMotionLevel } from '../../lib/motion-context';
import { OutcomePanel } from './panels/Panels';
import { Success } from './panels/Success';
import { makeResolver } from './form/resolver';
import { toSchemaInput, type FormValues } from './form/values';
import { StepCabin } from './steps/StepCabin';
import { StepDeparture } from './steps/StepDeparture';
import { StepGuests } from './steps/StepGuests';
import { StepReview } from './steps/StepReview';
import { applyCabinCounts, loadAvailability, useAvailability } from './state/availabilityStore';
import {
  clearDraft,
  emptyDraft,
  loadDraft,
  saveDraft,
  type StepNumber,
} from './state/draftStorage';
import type { KeyState } from './state/idempotency';
import { initialState, reserveReducer, type SuccessData } from './state/reserveReducer';
import { submitReservation, type SubmitOutcome } from './state/submit';
import { Stepper } from './ui/Stepper';
import { Summary } from './ui/Summary';
import './reserve.css';

const TITLES: Record<StepNumber, string> = {
  1: 'Choose your mission date',
  2: 'Choose your cabin',
  3: 'Who is travelling',
  4: 'Review and reserve',
};

export default function ReservePage() {
  const [draft] = useState(() => loadDraft() ?? emptyDraft());
  const [params] = useSearchParams();
  const availability = useAvailability();
  const motionLevel = useMotionLevel();

  const deepCabin = params.get('cabin');
  const initial = useMemo<FormValues>(() => {
    const values = structuredClone(draft.values);
    if (isCabinCode(deepCabin) && !values.cabin) {
      values.cabin = deepCabin as CabinCode;
      if (CABINS[deepCabin as CabinCode].capacityGuests < 2) values.guests = 1;
    }
    return values;
  }, [draft, deepCabin]);

  const [state, dispatch] = useReducer(reserveReducer, draft.step, initialState);
  const keyRef = useRef<KeyState>(draft.key);
  const [reached, setReached] = useState<StepNumber>(draft.step);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [announce, setAnnounce] = useState('');

  // One stable resolver: it reads the current step and launch date from refs updated each render.
  const stepRef = useRef<StepNumber>(draft.step);
  const launchRef = useRef<string | undefined>(undefined);
  const resolver = useCallback<Resolver<FormValues>>(
    (values, context, options) =>
      makeResolver(stepRef.current, launchRef.current)(values, context, options),
    [],
  );
  const form = useForm<FormValues>({
    defaultValues: initial,
    mode: 'onTouched',
    resolver,
  });
  // Subscribe to errors up front, so errors set before a step mounts (server validation) render.
  void form.formState.errors;
  const departureId = form.watch('departureId');
  const departure = availability.data?.departures.find((d) => d.id === departureId);
  const launchDate = departure?.launchDate;
  launchRef.current = launchDate;
  stepRef.current = state.step;

  const persist = useCallback(
    (step: StepNumber) => {
      saveDraft({ v: 1, step, values: form.getValues(), key: keyRef.current });
    },
    [form],
  );
  useEffect(() => {
    const sub = form.watch(() => persist(stateRef.current.step));
    return () => sub.unsubscribe();
  }, [form, persist]);
  const stateRef = useRef(state);
  stateRef.current = state;

  // A new launch date changes the age rule: revalidate what the guest already typed.
  useEffect(() => {
    if (state.step === 3 && launchDate && form.formState.isSubmitted === false) {
      void form.trigger(
        ['lead.dateOfBirth', 'companion.dateOfBirth'].filter(
          (n) => form.getFieldState(n as Path<FormValues>).isTouched,
        ) as Path<FormValues>[],
      );
    }
  }, [launchDate, state.step, form]);

  // Focus moves to the step heading on every step change; a live region announces it.
  useEffect(() => {
    if (state.phase.kind === 'success') return;
    setAnnounce(`Step ${state.step} of 4: ${TITLES[state.step]}`);
    headingRef.current?.focus({ preventScroll: false });
  }, [state.step, state.phase.kind]);

  const go = useCallback(
    (step: StepNumber) => {
      dispatch({ type: 'goto', step });
      setReached((r) => (step > r ? step : r));
      persist(step);
    },
    [persist],
  );

  const next = async () => {
    const ok = await form.trigger();
    if (!ok) {
      // Errors render on the next frame; then the first invalid control takes focus.
      requestAnimationFrame(() => {
        document.querySelector<HTMLElement>('form [aria-invalid="true"]')?.focus();
      });
      return;
    }
    go((state.step + 1) as StepNumber);
  };

  const finishSuccess = (data: SuccessData) => {
    clearDraft();
    keyRef.current = { lastOutcome: 'none' };
    dispatch({ type: 'success', data });
  };

  const handleOutcome = (outcome: SubmitOutcome) => {
    switch (outcome.kind) {
      case 'success': {
        const r = outcome.result.reservation;
        finishSuccess({
          reference: r.reference,
          departureCode: r.departure.code,
          launchDate: r.departure.launchDate,
          cabin: r.cabin,
          guests: r.guests,
          totalMinor: r.totalMinor,
        });
        return;
      }
      case 'sold_out':
        if (outcome.departureId) applyCabinCounts(outcome.departureId, outcome.cabins);
        void loadAvailability({ force: true });
        form.setValue('cabin', '');
        dispatch({ type: 'panel', outcome });
        return;
      case 'validation': {
        for (const d of outcome.details) {
          form.setError(d.path as Path<FormValues>, { type: 'server', message: d.message });
        }
        const first = outcome.details[0];
        go(first ? stepForPath(first.path) : 3);
        return;
      }
      case 'departure_unavailable':
        void loadAvailability({ force: true });
        dispatch({ type: 'panel', outcome });
        return;
      default:
        dispatch({ type: 'panel', outcome });
    }
  };

  const submit = async () => {
    const values = form.getValues();
    const schema = makeReservationSchema({ launchDate: launchDate ?? '2031-01-01' });
    const parsed = schema.safeParse(toSchemaInput(values));
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      for (const issue of parsed.error.issues) {
        form.setError(issue.path.join('.') as Path<FormValues>, {
          type: 'validate',
          message: issue.message,
        });
      }
      go(first ? stepForPath(first.path) : 1);
      return;
    }
    dispatch({ type: 'submitStart' });
    try {
      const res = await submitReservation(parsed.data as Record<string, unknown>, {
        v: 1,
        step: 4,
        values,
        key: keyRef.current,
      });
      keyRef.current = res.key;
      handleOutcome(res.outcome);
    } catch (e) {
      // Anything that is not an ApiError (missing crypto, failed chunk import) must not leave the
      // page on "Reserving…": show the retryable unknown panel.
      handleOutcome({
        kind: 'unknown',
        error: new ApiError({
          code: 'NETWORK',
          message: e instanceof Error ? e.message : 'Unexpected error',
          outcomeUnknown: true,
        }),
      });
    }
  };

  const submitting = state.phase.kind === 'submitting';
  const outcome = state.phase.kind === 'panel' ? state.phase.outcome : null;
  const values = form.watch();

  const keepExisting = () => {
    if (outcome?.kind !== 'already_held') return;
    const e = outcome.existing;
    finishSuccess({
      reference: e.reference,
      departureCode: e.departureCode,
      launchDate: e.launchDate,
      cabin: e.cabin,
      guests: e.guests,
    });
  };

  const body =
    state.step === 1 ? (
      <StepDeparture
        status={availability.status}
        departures={availability.data?.departures ?? []}
        onRetry={() => void availability.refetch()}
      />
    ) : state.step === 2 ? (
      <StepCabin departure={departure} />
    ) : state.step === 3 ? (
      <StepGuests launchDate={launchDate} />
    ) : (
      <StepReview
        values={values}
        departure={departure}
        submitting={submitting}
        onEdit={(s) => go(s)}
        onSubmit={() => void submit()}
        panel={
          outcome ? (
            <OutcomePanel
              outcome={outcome}
              actions={{ retry: () => void submit(), goto: (s) => go(s), keepExisting }}
            />
          ) : null
        }
      />
    );

  if (state.phase.kind === 'success') {
    return (
      <section className="mx-auto w-full max-w-content px-margin py-section">
        <Success data={state.phase.data} />
      </section>
    );
  }

  const exitX = 16 * -state.dir;
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion={motionLevel.isReduced ? 'always' : 'never'}>
        <section
          aria-labelledby="reserve-title"
          className="mx-auto w-full max-w-content px-margin pt-28 pb-section"
        >
          <p
            className="inline-flex items-center rounded-pill border border-line-strong px-4 py-2 font-mono text-mono-xs tracking-mono text-terminator uppercase"
            style={{ viewTransitionName: 'reserve-cta' }}
          >
            Reserve a seat
          </p>
          <div className="mt-10 grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7 lg:col-start-6 lg:row-start-1">
              <Stepper step={state.step} reached={reached} onGo={go} />
              <form
                noValidate
                className="mt-10"
                aria-busy={submitting}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (state.step === 4) void submit();
                  else void next();
                }}
              >
                <h1
                  id="reserve-title"
                  ref={headingRef}
                  tabIndex={-1}
                  className="font-display text-display-m font-light text-bone outline-none"
                >
                  {TITLES[state.step]}
                </h1>
                <FormProvider {...form}>
                  <AnimatePresence mode="wait" initial={false} custom={state.dir}>
                    <m.div
                      key={state.step}
                      className="mt-8"
                      initial={{ opacity: 0, x: 16 * state.dir }}
                      animate={{
                        opacity: 1,
                        x: 0,
                        transition: { duration: 0.32, ease: [0.16, 1, 0.3, 1] },
                      }}
                      exit={{
                        opacity: 0,
                        x: exitX,
                        transition: { duration: 0.18, ease: [0.4, 0, 1, 1] },
                      }}
                    >
                      {body}
                    </m.div>
                  </AnimatePresence>
                </FormProvider>
                {state.step < 4 ? (
                  <div className="mt-10 flex items-center justify-between gap-4">
                    {state.step > 1 ? (
                      <Button variant="quiet" onClick={() => go((state.step - 1) as StepNumber)}>
                        Back
                      </Button>
                    ) : (
                      <span />
                    )}
                    <Button type="submit" size="lg">
                      Continue
                    </Button>
                  </div>
                ) : (
                  <div className="mt-10 flex items-center justify-between gap-4">
                    <Button variant="quiet" onClick={() => go(3)} disabled={submitting}>
                      Back
                    </Button>
                  </div>
                )}
              </form>
            </div>
            <div className="lg:col-span-4 lg:col-start-1 lg:row-start-1">
              <div className="lg:sticky lg:top-28">
                <Summary values={values} departure={departure} />
              </div>
            </div>
          </div>
          <p className="sr-only" role="status" aria-live="polite">
            {announce}
          </p>
        </section>
      </MotionConfig>
    </LazyMotion>
  );
}
