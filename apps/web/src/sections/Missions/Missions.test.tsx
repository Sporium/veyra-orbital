import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { MotionProvider } from '../../lib/motion-context';
import Missions from './Missions';

describe('Missions', () => {
  it('shows three tiers with catalog prices and reserve links', () => {
    render(
      <MemoryRouter>
        <MotionProvider>
          <Missions />
        </MotionProvider>
      </MemoryRouter>,
    );
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3);
    expect(screen.getByText('VC 3,800,000', { selector: '.sr-only' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Reserve Zenith' })).toHaveAttribute(
      'href',
      '/reserve?cabin=zenith',
    );
    expect(screen.getByText('Most chosen')).toBeInTheDocument();
  });
});
