import { gsap } from 'gsap';
import { describe, expect, it } from 'vitest';
import { createFrameWatchdog } from './watchdog';
import { ticker } from './ticker';

describe('ticker hub', () => {
  it('runs subscribers by priority on one gsap.ticker callback and detaches when empty', () => {
    const order: string[] = [];
    const offB = ticker.add(() => order.push('b'), 5);
    const offA = ticker.add(() => order.push('a'), -1);
    gsap.ticker.tick();
    expect(order).toEqual(['a', 'b']);
    expect(ticker.size).toBe(2);
    offA();
    offB();
    expect(ticker.size).toBe(0);
    order.length = 0;
    gsap.ticker.tick();
    expect(order).toEqual([]);
  });

  it('lets a subscriber unsubscribe itself mid-frame', () => {
    let calls = 0;
    const off = ticker.add(() => {
      calls++;
      off();
    });
    gsap.ticker.tick();
    gsap.ticker.tick();
    expect(calls).toBe(1);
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
