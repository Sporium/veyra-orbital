import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TextReveal } from './TextReveal';

describe('TextReveal', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is one heading whose accessible name is the lines joined by spaces', () => {
    render(<TextReveal as="h2" lines={['Seven days', 'above', 'everything.']} immediate />);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Seven days above everything.' }),
    ).toBeVisible();
  });

  it('staggers lines through the --i custom property', () => {
    const { container } = render(<TextReveal lines={['a', 'b', 'c']} stagger={80} immediate />);
    const inners = container.querySelectorAll<HTMLElement>('.text-reveal__inner');
    expect([...inners].map((n) => n.style.getPropertyValue('--i'))).toEqual(['0', '1', '2']);
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--stagger')).toBe(
      '80ms',
    );
  });

  it('waits for the viewport trigger unless immediate', () => {
    let cb: (e: Array<{ isIntersecting: boolean }>) => void = () => {};
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(c: typeof cb) {
          cb = c;
        }
        observe() {}
        disconnect() {}
      },
    );
    render(<TextReveal as="h3" lines={['Orbit.']} />);
    const h = screen.getByRole('heading', { level: 3 });
    expect(h).not.toHaveAttribute('data-in');
    act(() => cb([{ isIntersecting: true }]));
    expect(h).toHaveAttribute('data-in');
  });
});
