import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ART, artFiles, artProps } from './art';

const pub = path.resolve(process.cwd(), 'public');

describe('art manifest', () => {
  it('lists only files that exist and are not empty', () => {
    for (const f of artFiles()) {
      const p = path.join(pub, f);
      expect(existsSync(p), f).toBe(true);
      expect(statSync(p).size, f).toBeGreaterThan(500);
    }
  });

  it('has alt text, ascending widths and a dominant colour for every entry', () => {
    for (const e of Object.values(ART)) {
      expect(e.alt.length).toBeGreaterThan(10);
      expect([...e.widths]).toEqual([...e.widths].sort((a, b) => a - b));
      expect(e.width).toBe(Math.max(...e.widths));
      expect(e.dominant).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('adapts to ArtImage props', () => {
    const p = artProps('sunrise-limb');
    expect(p.base).toBe('/art/sunrise-limb');
    expect(p.widths).toContain(p.width);
  });
});
