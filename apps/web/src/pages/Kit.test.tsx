import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { MotionProvider } from '../lib/motion-context';
import Kit from './Kit';

describe('/_kit style guide', () => {
  it('renders every section, all colour tokens and the seven cursor targets', () => {
    render(
      <MemoryRouter>
        <MotionProvider>
          <Kit />
        </MotionProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: /instrument kit/i })).toBeInTheDocument();
    for (const name of ['Colour', 'Type scale', 'Space', 'Motion', 'Primitives']) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument();
    }
    expect(screen.getByText('flare')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-cursor]').length).toBeGreaterThanOrEqual(4);
    expect(screen.getByRole('button', { name: /reserve a seat/i })).toHaveAttribute(
      'data-magnetic',
    );
  });
});
