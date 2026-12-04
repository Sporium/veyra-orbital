import { describe, expect, it } from 'vitest';
import { nextWindowTag, shortDate } from './next-window';

describe('next window tag', () => {
  it('formats dates without timezone drift', () => {
    expect(shortDate('2031-03-14')).toBe('14 MAR 2031');
    expect(shortDate('2031-12-01')).toBe('1 DEC 2031');
  });
  it('uses the first open departure and sums seats left', () => {
    const t = nextWindowTag([
      { code: 'VO-31-01', launchDate: '2031-01-10', status: 'closed', cabins: [] },
      {
        code: 'VO-31-03',
        launchDate: '2031-03-14',
        status: 'open',
        cabins: [{ cabinsRemaining: 2 }, { cabinsRemaining: 0 }, { cabinsRemaining: 1 }],
      },
    ]);
    expect(t).toEqual({ label: 'NEXT WINDOW · VO-31-03 · 14 MAR 2031', left: 3 });
  });
  it('degrades to the static date when the API is down', () => {
    expect(nextWindowTag(null)).toEqual({ label: 'NEXT WINDOW · 14 MAR 2031', left: null });
  });
});
