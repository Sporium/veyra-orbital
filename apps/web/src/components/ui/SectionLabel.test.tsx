import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SectionLabel } from './SectionLabel';
import { Telemetry, TelemetryRow } from './Telemetry';

type IOCallback = (entries: Array<Partial<IntersectionObserverEntry>>) => void;

function mockIntersectionObserver() {
  let cb: IOCallback = () => {};
  class IO {
    constructor(c: IOCallback) {
      cb = c;
    }
    observe() {}
    disconnect() {}
    unobserve() {}
  }
  vi.stubGlobal('IntersectionObserver', IO);
  return { fire: (isIntersecting: boolean) => cb([{ isIntersecting }]) };
}

describe('SectionLabel', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('zero-pads the index and renders the title', () => {
    render(<SectionLabel index={2}>The Station</SectionLabel>);
    expect(screen.getByText('02')).toBeInTheDocument();
    expect(screen.getByText('The Station')).toBeInTheDocument();
  });

  it('draws the rule in when it enters the viewport and keeps it drawn', () => {
    const io = mockIntersectionObserver();
    const { container } = render(<SectionLabel index={3}>Earth</SectionLabel>);
    const root = container.firstElementChild as HTMLElement;
    expect(root).not.toHaveAttribute('data-in');
    act(() => io.fire(true));
    expect(root).toHaveAttribute('data-in');
    act(() => io.fire(false));
    expect(root).toHaveAttribute('data-in');
  });

  it('can stick in the margin column', () => {
    const { container } = render(
      <SectionLabel index={2} sticky>
        The Station
      </SectionLabel>,
    );
    expect(container.firstElementChild).toHaveClass('md:sticky');
  });
});

describe('Telemetry', () => {
  it('shows label, value and unit in tabular mono', () => {
    const { container } = render(<Telemetry label="ALT" value={408} unit="KM" />);
    expect(container.firstElementChild).toHaveTextContent('ALT408KM');
    expect(container.firstElementChild).toHaveClass('tnum', 'font-mono');
  });

  it('exposes the value node for imperative updates', () => {
    const ref = { current: null as HTMLSpanElement | null };
    render(<Telemetry label="VEL" value="0.00" valueRef={ref} />);
    expect(ref.current).toHaveTextContent('0.00');
  });

  it('TelemetryRow renders one readout per item', () => {
    render(
      <TelemetryRow
        items={[
          { label: 'ALT', value: '408', unit: 'KM' },
          { label: 'GUESTS', value: '12' },
        ]}
      />,
    );
    expect(screen.getByText('GUESTS')).toBeInTheDocument();
    expect(screen.getByText('408')).toBeInTheDocument();
  });
});
