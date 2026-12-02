import { describe, expect, it } from 'vitest';
import { availabilityResponseSchema, deriveDepartureStatus } from './availability';

const sample = {
  generatedAt: '2026-12-08T10:00:00.000Z',
  currency: 'VC',
  departures: [
    {
      id: '8d1f6f3e-5b1a-4c55-9a53-0d6f3c9d2e11',
      code: 'VO-31-03',
      launchDate: '2031-03-14',
      returnDate: '2031-03-21',
      status: 'open',
      cabins: [
        { cabin: 'horizon', cabinsTotal: 4, cabinsRemaining: 2, pricePerCabinMinor: 245000000 },
        { cabin: 'meridian', cabinsTotal: 2, cabinsRemaining: 0, pricePerCabinMinor: 380000000 },
      ],
    },
  ],
};

describe('availabilityResponseSchema', () => {
  it('parses the contract example', () => {
    expect(availabilityResponseSchema.safeParse(sample).success).toBe(true);
  });

  it('rejects a non-integer price and an unknown cabin', () => {
    const bad = structuredClone(sample);
    bad.departures[0]!.cabins[0]!.pricePerCabinMinor = 1.5;
    expect(availabilityResponseSchema.safeParse(bad).success).toBe(false);
    const unknown = structuredClone(sample) as unknown as {
      departures: { cabins: { cabin: string }[] }[];
    };
    unknown.departures[0]!.cabins[0]!.cabin = 'suite';
    expect(availabilityResponseSchema.safeParse(unknown).success).toBe(false);
  });
});

describe('deriveDepartureStatus', () => {
  it('is sold_out only when open and every cabin is at zero', () => {
    expect(deriveDepartureStatus('open', [{ cabinsRemaining: 0 }, { cabinsRemaining: 0 }])).toBe(
      'sold_out',
    );
    expect(deriveDepartureStatus('open', [{ cabinsRemaining: 0 }, { cabinsRemaining: 1 }])).toBe(
      'open',
    );
  });

  it('keeps closed departures closed regardless of counts', () => {
    expect(deriveDepartureStatus('closed', [{ cabinsRemaining: 0 }])).toBe('closed');
    expect(deriveDepartureStatus('closed', [{ cabinsRemaining: 3 }])).toBe('closed');
  });
});
