import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { NAV } from '../../content/copy';
import { Nav } from './Nav';

const setup = (path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Nav />
    </MemoryRouter>,
  );

describe('Nav', () => {
  it('exposes a labelled primary navigation with the four section links', () => {
    setup();
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    for (const l of NAV.links) {
      expect(within(nav).getByRole('link', { name: l.label })).toHaveAttribute('href', `#${l.id}`);
    }
  });

  it('points section links at the landing when used from another route', () => {
    setup('/reserve');
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    expect(within(nav).getByRole('link', { name: 'FAQ' })).toHaveAttribute('href', '/#faq');
  });

  it('has a home link with an accessible name and the reserve CTA', () => {
    setup();
    expect(screen.getByRole('link', { name: /veyra orbital, home/i })).toHaveAttribute('href', '/');
    expect(screen.getAllByRole('link', { name: NAV.cta })[0]).toHaveAttribute('href', '/reserve');
  });

  it('has a menu button that controls the sheet and starts collapsed', () => {
    setup();
    const btn = screen.getByRole('button', { name: NAV.menu });
    expect(btn).toHaveAttribute('aria-expanded', 'false');
    expect(btn).toHaveAttribute('aria-controls', 'nav-sheet');
  });
});
