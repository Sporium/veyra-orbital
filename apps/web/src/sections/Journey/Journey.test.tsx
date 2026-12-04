import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { JOURNEY } from '../../content/journey';
import { MotionProvider } from '../../lib/motion-context';
import { STORAGE, __resetMotionLevel } from '../../lib/motion-level';
import Journey from './Journey';

vi.mock('./journeyScroll', () => ({ mountJourney: () => () => {} }));

const renderAt = (level: 'full' | 'reduced') => {
  __resetMotionLevel();
  window.sessionStorage.setItem(STORAGE.sessionMotion, level);
  return render(
    <MotionProvider>
      <Journey />
    </MotionProvider>,
  );
};

describe('Journey structure', () => {
  it('has one section heading and four chapter headings in order', () => {
    renderAt('full');
    expect(screen.getByRole('heading', { level: 2, name: JOURNEY.title })).toBeInTheDocument();
    const h3 = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent?.trim());
    expect(h3).toHaveLength(4);
    JOURNEY.chapters.forEach((c, i) => expect(h3[i]).toContain(c.word));
  });

  it('hides the decorative stage and HUD from assistive tech', () => {
    const { container } = renderAt('full');
    expect(container.querySelector('[data-j="root"]')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.journey__hud')).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders four frozen panels at reduced motion, with no pinned stage', () => {
    const { container } = renderAt('reduced');
    expect(screen.getAllByRole('article')).toHaveLength(4);
    expect(container.querySelector('.journey__stage')).toBeNull();
    for (const c of JOURNEY.chapters) {
      expect(screen.getByText(c.body)).toBeInTheDocument();
    }
  });

  it('freezes each panel with its poster word filled', () => {
    const { container } = renderAt('reduced');
    container.querySelectorAll<HTMLElement>('.poster').forEach((w) => {
      expect(w.style.getPropertyValue('--fill')).toBe('1');
    });
  });
});
