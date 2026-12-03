import { describe, expect, it } from 'vitest';
import { makeResolver } from './resolver';
import { EMPTY_VALUES, type FormValues } from './values';

const LAUNCH = '2031-03-14';
const valid = (over: Partial<FormValues> = {}): FormValues => ({
  ...EMPTY_VALUES,
  departureId: '8d1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b',
  cabin: 'meridian',
  lead: {
    firstName: 'Ada',
    lastName: 'Lind',
    email: 'ada@lind.se',
    phone: '',
    country: 'SE',
    dateOfBirth: '1980-04-02',
  },
  consent: { terms: true, medicalScreening: true },
  ...over,
});

const errorsFor = async (step: 1 | 2 | 3 | 4, values: FormValues) => {
  const res = await makeResolver(step, LAUNCH)(values, undefined, {
    fields: {},
    shouldUseNativeValidation: false,
    criteriaMode: 'firstError',
  } as never);
  return res.errors as Record<string, { message?: string }>;
};

describe('step resolver', () => {
  it('step 1 requires a departure', async () => {
    expect(Object.keys(await errorsFor(1, EMPTY_VALUES))).toContain('departureId');
    expect(await errorsFor(1, valid())).toEqual({});
  });

  it('step 2 requires a cabin and fits guests to capacity', async () => {
    expect(Object.keys(await errorsFor(2, EMPTY_VALUES))).toContain('cabin');
    const tooMany = await errorsFor(2, valid({ cabin: 'horizon', guests: 2 }));
    expect(tooMany.guests?.message).toMatch(/fits 1 guest/);
  });

  it('step 3 passes for a valid single guest', async () => {
    expect(await errorsFor(3, valid())).toEqual({});
  });

  it('step 3 age rule: 18th birthday on launch day passes, the day after fails', async () => {
    const onDay = valid({ lead: { ...valid().lead, dateOfBirth: '2013-03-14' } });
    expect(await errorsFor(3, onDay)).toEqual({});
    const dayAfter = valid({ lead: { ...valid().lead, dateOfBirth: '2013-03-15' } });
    const errs = (await errorsFor(3, dayAfter)) as {
      lead?: { dateOfBirth?: { message?: string } };
    };
    expect(errs.lead?.dateOfBirth?.message).toMatch(/18 or older/);
  });

  it('step 3 age rule: 75 passes, 76 fails', async () => {
    const at75 = valid({ lead: { ...valid().lead, dateOfBirth: '1956-03-14' } });
    expect(await errorsFor(3, at75)).toEqual({});
    const at76 = valid({ lead: { ...valid().lead, dateOfBirth: '1955-03-14' } });
    const errs = (await errorsFor(3, at76)) as { lead?: { dateOfBirth?: { message?: string } } };
    expect(errs.lead?.dateOfBirth?.message).toMatch(/75 or younger/);
  });

  it('companion fields are validated only when guests = 2', async () => {
    expect(await errorsFor(3, valid({ guests: 1 }))).toEqual({});
    const errs = (await errorsFor(3, valid({ guests: 2 }))) as { companion?: unknown };
    expect(errs.companion).toBeDefined();
  });

  it('consents must be accepted', async () => {
    const errs = (await errorsFor(
      3,
      valid({ consent: { terms: false, medicalScreening: true } }),
    )) as { consent?: { terms?: unknown } };
    expect(errs.consent?.terms).toBeDefined();
  });

  it('step 4 validates the whole request', async () => {
    expect(await errorsFor(4, valid())).toEqual({});
    expect(Object.keys(await errorsFor(4, valid({ cabin: '' })))).toContain('cabin');
  });
});
