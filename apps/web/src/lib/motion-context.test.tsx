import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { MotionProvider, useMotionLevel } from './motion-context';
import { __resetMotionLevel } from './motion-level';
import { classifyRenderer } from './gpu-tier';
import { mockMatchMedia } from '../test/media';

function Probe() {
  const m = useMotionLevel();
  return (
    <div>
      <output data-testid="level">{m.level}</output>
      <button onClick={() => m.setPreference('calm')}>calm</button>
      <button onClick={() => m.downgrade('reduced', 'test')}>drop</button>
    </div>
  );
}

describe('MotionProvider / useMotionLevel', () => {
  beforeEach(() => {
    __resetMotionLevel();
    mockMatchMedia([]);
    window.history.replaceState({}, '', '/');
  });

  it('exposes the level and mirrors it on <html data-motion>', () => {
    render(
      <MotionProvider>
        <Probe />
      </MotionProvider>,
    );
    expect(screen.getByTestId('level')).toHaveTextContent('full');
    expect(document.documentElement).toHaveAttribute('data-motion', 'full');
  });

  it('re-renders consumers when the toggle or the watchdog changes the level', () => {
    render(
      <MotionProvider>
        <Probe />
      </MotionProvider>,
    );
    act(() => screen.getByText('calm').click());
    expect(screen.getByTestId('level')).toHaveTextContent('calm');
    expect(document.documentElement).toHaveAttribute('data-motion', 'calm');
    act(() => screen.getByText('drop').click());
    expect(screen.getByTestId('level')).toHaveTextContent('reduced');
  });

  it('throws a clear error outside the provider', () => {
    expect(() => render(<Probe />)).toThrow(/MotionProvider/);
  });
});

describe('classifyRenderer', () => {
  it('flags software rasterisers as tier 0', () => {
    expect(classifyRenderer('Google SwiftShader')).toBe(0);
    expect(classifyRenderer('llvmpipe (LLVM 15)')).toBe(0);
    expect(classifyRenderer(null)).toBe(0);
  });
  it('accepts real GPUs', () => {
    expect(classifyRenderer('Apple M1')).toBe(2);
    expect(classifyRenderer('Mali-G57')).toBe(1);
  });
});
