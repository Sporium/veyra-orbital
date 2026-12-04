import { gsap } from 'gsap';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFrameWatchdog } from './watchdog';
import { ticker } from './ticker';

describe('ticker hub (own rAF before GSAP loads)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('runs subscribers by priority on one loop and stops the loop when empty', () => {
    const order: string[] = [];
    const raf = vi.spyOn(globalThis, 'requestAnimationFrame');
    const offB = ticker.add(() => order.push('b'), 5);
    const offA = ticker.add(() => order.push('a'), -1);
    expect(raf).toHaveBeenCalledTimes(1); // one loop for two subscribers
    vi.advanceTimersByTime(40);
    expect(order.slice(0, 2)).toEqual(['a', 'b']);
    offA();
    offB();
    expect(ticker.size).toBe(0);
    const n = order.length;
    vi.advanceTimersByTime(100);
    expect(order.length).toBe(n);
  });

  it('isolates a throwing subscriber so the others still run', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let ok = 0;
    const offBad = ticker.add(() => {
      throw new Error('boom');
    }, -1);
    const offOk = ticker.add(() => ok++, 0);
    vi.advanceTimersByTime(40);
    expect(ok).toBeGreaterThan(0);
    offBad();
    offOk();
  });

  it('lets a subscriber unsubscribe itself mid-frame', () => {
    let calls = 0;
    const off = ticker.add(() => {
      calls++;
      off();
    });
    vi.advanceTimersByTime(100);
    expect(calls).toBe(1);
  });
});

describe('ticker hub (adopted by gsap.ticker)', () => {
  it('moves onto gsap.ticker without a second loop and detaches when empty', () => {
    const calls: number[] = [];
    const off = ticker.add(() => calls.push(1));
    ticker.adoptGsap(gsap.ticker);
    gsap.ticker.tick();
    expect(calls.length).toBeGreaterThanOrEqual(1);
    off();
    const n = calls.length;
    gsap.ticker.tick();
    expect(calls.length).toBe(n);
  });
});

describe('frame watchdog', () => {
  const run = (dt: number, n: number, opts = {}) => {
    const w = createFrameWatchdog({ frames: 120, ...opts });
    let v = w.sample(dt);
    for (let i = 1; i < n; i++) v = w.sample(dt);
    return v;
  };
  it('keeps collecting until it has enough frames', () => {
    expect(run(16, 60)).toBe('collecting');
  });
  it('passes a steady 60 fps scene', () => {
    expect(run(16.7, 130)).toBe('ok');
  });
  it('flags a scene whose p95 frame is over 24 ms', () => {
    const w = createFrameWatchdog({ frames: 100 });
    let v = w.sample(16);
    for (let i = 1; i < 102; i++) v = w.sample(i % 5 === 0 ? 40 : 16);
    expect(v).toBe('downgrade');
  });
  it('ignores a single hitch at mount', () => {
    const w = createFrameWatchdog({ frames: 100 });
    w.sample(200);
    w.sample(90);
    let v = 'collecting';
    for (let i = 0; i < 100; i++) v = w.sample(16);
    expect(v).toBe('ok');
  });
  it('keeps its verdict once decided', () => {
    const w = createFrameWatchdog({ frames: 10 });
    for (let i = 0; i < 12; i++) w.sample(16);
    expect(w.sample(500)).toBe('ok');
  });
});
