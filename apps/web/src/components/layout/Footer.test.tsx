import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { MotionProvider } from '../../lib/motion-context';
import Footer from './Footer';

describe('Footer', () => {
  it('shows a Motion toggle with aria-pressed that switches to calm and back', async () => {
    const user = userEvent.setup();
    render(
      <MotionProvider>
        <MemoryRouter>
          <Footer />
        </MemoryRouter>
      </MotionProvider>,
    );
    const btn = screen.getByRole('button', { name: /motion:/i });
    expect(btn).toHaveAttribute('aria-pressed');
    const before = btn.getAttribute('aria-pressed');
    await user.click(btn);
    expect(screen.getByRole('button', { name: /motion:/i }).getAttribute('aria-pressed')).not.toBe(
      before,
    );
  });
  it('keeps the fictional-company line and the NASA credit', () => {
    render(
      <MotionProvider>
        <MemoryRouter>
          <Footer />
        </MemoryRouter>
      </MotionProvider>,
    );
    expect(screen.getByText(/fictional company/i)).toHaveTextContent(/NASA, public domain/);
  });
});
