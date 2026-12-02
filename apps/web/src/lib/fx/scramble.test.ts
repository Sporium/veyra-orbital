import { describe, expect, it } from 'vitest';
import { SCRAMBLE_CHARS, scrambleDuration, scrambleFrame } from './scramble';

const rand = () => 0; // always the first glyph, "0"

describe('scrambleFrame', () => {
  it('scrambles everything at the start and keeps the length (mono widths never shift)', () => {
    const out = scrambleFrame('JOURNEY', 0, rand);
    expect(out).toHaveLength(7);
    expect(out).toBe('0000000');
  });
  it('resolves left to right', () => {
    const early = scrambleFrame('JOURNEY', 140, rand);
    expect(early.startsWith('J')).toBe(true);
    expect(early.endsWith('0')).toBe(true);
  });
  it('is the final text once the duration has passed, in at most 320 ms', () => {
    expect(scrambleFrame('JOURNEY', scrambleDuration('JOURNEY'), rand)).toBe('JOURNEY');
    expect(scrambleDuration('VEYRA ORBITAL')).toBeLessThanOrEqual(320);
  });
  it('never scrambles spaces and only uses the allowed glyphs', () => {
    const out = scrambleFrame('VEYRA ORBITAL', 0, Math.random);
    expect(out[5]).toBe(' ');
    for (const ch of out.replace(' ', '')) expect(SCRAMBLE_CHARS).toContain(ch);
  });
});
