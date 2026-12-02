import { describe, expect, it } from 'vitest';
import { initialNavScroll, nextNavScroll, NAV_HIDE_AFTER } from './nav-state';

const VH = 800;

describe('nextNavScroll', () => {
  it('stays transparent and visible over the hero', () => {
    const s = nextNavScroll(initialNavScroll(), 300, VH);
    expect(s).toMatchObject({ solid: false });
  });
  it('turns solid after 80% of the viewport height', () => {
    expect(nextNavScroll(initialNavScroll(600), 640, VH).solid).toBe(false);
    expect(nextNavScroll(initialNavScroll(600), 700, VH).solid).toBe(true);
  });
  it('hides on scroll down and reveals on scroll up', () => {
    const down = nextNavScroll(initialNavScroll(1000), 1100, VH);
    expect(down.hidden).toBe(true);
    const up = nextNavScroll(down, 1050, VH);
    expect(up.hidden).toBe(false);
  });
  it('never hides near the top', () => {
    expect(nextNavScroll(initialNavScroll(0), NAV_HIDE_AFTER, VH).hidden).toBe(false);
  });
  it('ignores tiny movements and keeps the direction anchor', () => {
    const hidden = nextNavScroll(initialNavScroll(1000), 1100, VH);
    const jitter = nextNavScroll(hidden, 1102, VH);
    expect(jitter.hidden).toBe(true);
    expect(jitter.y).toBe(1100);
  });
  it('shows again when returning to the top', () => {
    const hidden = nextNavScroll(initialNavScroll(1000), 1100, VH);
    expect(nextNavScroll(hidden, 20, VH).hidden).toBe(false);
  });
});
