import { describe, expect, it } from 'vitest';
import {
  countrySchema,
  emailSchema,
  isoDateSchema,
  nameSchema,
  notesSchema,
  phoneSchema,
} from './fields';

describe('field schemas', () => {
  it('trims names and allows letters, spaces, hyphens, apostrophes and accents', () => {
    expect(nameSchema.parse('  Anne-Marie ')).toBe('Anne-Marie');
    expect(nameSchema.parse("O'Brien")).toBe("O'Brien");
    expect(nameSchema.parse('Zoë Çelik')).toBe('Zoë Çelik');
  });

  it('rejects empty, digit and over-long names', () => {
    expect(nameSchema.safeParse('   ').success).toBe(false);
    expect(nameSchema.safeParse('R2D2').success).toBe(false);
    expect(nameSchema.safeParse('a'.repeat(61)).success).toBe(false);
    expect(nameSchema.safeParse('a'.repeat(60)).success).toBe(true);
  });

  it('trims and lower-cases emails, then validates them', () => {
    expect(emailSchema.parse('  Ada@Lind.SE ')).toBe('ada@lind.se');
    expect(emailSchema.safeParse('ada@').success).toBe(false);
    expect(emailSchema.safeParse('not an email').success).toBe(false);
  });

  it('accepts E.164 phones, and treats empty as absent', () => {
    expect(phoneSchema.parse('+46701234567')).toBe('+46701234567');
    expect(phoneSchema.parse('')).toBeUndefined();
    expect(phoneSchema.parse(undefined)).toBeUndefined();
    expect(phoneSchema.safeParse('0701234567').success).toBe(false);
    expect(phoneSchema.safeParse('+0701234567').success).toBe(false);
  });

  it('upper-cases and checks country codes', () => {
    expect(countrySchema.parse('se')).toBe('SE');
    expect(countrySchema.safeParse('ZZ').success).toBe(false);
  });

  it('caps notes at 500 characters and treats empty as absent', () => {
    expect(notesSchema.parse('Vegetarian.')).toBe('Vegetarian.');
    expect(notesSchema.parse('  ')).toBeUndefined();
    expect(notesSchema.safeParse('x'.repeat(501)).success).toBe(false);
    expect(notesSchema.safeParse('x'.repeat(500)).success).toBe(true);
  });

  it('accepts real calendar dates only', () => {
    expect(isoDateSchema.safeParse('2031-03-14').success).toBe(true);
    expect(isoDateSchema.safeParse('2031-02-30').success).toBe(false);
  });
});
