import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MotionProvider } from '../../lib/motion-context';
import Experiences from './Experiences';

describe('Experiences', () => {
  it('lists the six experiences in order with indices', () => {
    render(
      <MotionProvider>
        <Experiences />
      </MotionProvider>,
    );
    const titles = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(titles).toEqual([
      'Dinner in the Cupola',
      'Earth Hours',
      'Weightless Practice',
      'The Night Pass',
      'Letters Home',
      'Tethered Spacewalk',
    ]);
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
  });
});
