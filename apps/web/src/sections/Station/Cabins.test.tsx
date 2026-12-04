import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import Cabins from './Cabins';

describe('Cabins', () => {
  it('renders three cabins with catalog from-prices and reserve links', () => {
    render(
      <MemoryRouter>
        <Cabins />
      </MemoryRouter>,
    );
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Horizon',
      'Meridian',
      'Zenith',
    ]);
    expect(screen.getByText('From VC 3.8M')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Reserve Horizon' })).toHaveAttribute(
      'href',
      '/reserve?cabin=horizon',
    );
    expect(screen.getAllByRole('img').length).toBe(3);
  });
});
