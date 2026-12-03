import { describe, expect, it } from 'vitest';
import { initialState, reserveReducer } from './reserveReducer';

describe('reserveReducer', () => {
  it('tracks direction so Back plays the transition mirrored', () => {
    const s2 = reserveReducer(initialState(), { type: 'goto', step: 2 });
    expect(s2).toMatchObject({ step: 2, dir: 1 });
    expect(reserveReducer(s2, { type: 'goto', step: 1 }).dir).toBe(-1);
  });

  it('moves through submitting, panel and back to editing', () => {
    let s = initialState(4);
    s = reserveReducer(s, { type: 'submitStart' });
    expect(s.phase.kind).toBe('submitting');
    s = reserveReducer(s, { type: 'panel', outcome: { kind: 'duplicate' } });
    expect(s.phase).toEqual({ kind: 'panel', outcome: { kind: 'duplicate' } });
    expect(reserveReducer(s, { type: 'dismiss' }).phase.kind).toBe('editing');
  });

  it('leaving a step clears any open panel', () => {
    const s = reserveReducer(initialState(4), { type: 'panel', outcome: { kind: 'duplicate' } });
    expect(reserveReducer(s, { type: 'goto', step: 2 }).phase.kind).toBe('editing');
  });
});
