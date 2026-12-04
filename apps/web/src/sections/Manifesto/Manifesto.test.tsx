import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MANIFESTO, MARQUEE } from '../../content/copy';
import { MotionProvider } from '../../lib/motion-context';
import { STORAGE, __resetMotionLevel } from '../../lib/motion-level';
import Manifesto from './Manifesto';

vi.mock('./manifestoScroll', () => ({ mountManifesto: () => () => {} }));

const setup = (level: 'full' | 'reduced') => {
  __resetMotionLevel();
  window.sessionStorage.setItem(STORAGE.sessionMotion, level);
  return render(
    <MotionProvider>
      <Manifesto />
    </MotionProvider>,
  );
};

describe('Manifesto', () => {
  it('is a labelled section whose paragraph reads as the full text', () => {
    const { container } = setup('full');
    expect(screen.getByRole('region', { name: /why veyra orbital/i })).toBeInTheDocument();
    const p = container.querySelector('[data-m-text]');
    expect(p?.textContent?.replace(/\s+/g, ' ').trim()).toBe(MANIFESTO.text);
  });
  it('rests with the poster word filled and the telemetry at its final values', () => {
    const { container } = setup('reduced');
    const w = container.querySelector<HTMLElement>('.poster');
    expect(w?.style.getPropertyValue('--fill')).toBe('1');
    expect(container.querySelector('.poster__fill')).toHaveTextContent(MANIFESTO.poster);
    expect(screen.getByText('7.66')).toBeInTheDocument();
  });
  it('hides the decorative outline copy from assistive tech', () => {
    const { container } = setup('full');
    expect(container.querySelector('.poster__outline')).toHaveAttribute('aria-hidden', 'true');
  });
  it('has a marquee that can be paused with a real button', () => {
    setup('full');
    const group = screen.getByRole('group', { name: /seven days/i });
    expect(group).toBeInTheDocument();
    expect(MARQUEE.text).toContain('408 KM');
    expect(screen.getByRole('button', { name: /pause/i })).toHaveAttribute('aria-pressed', 'false');
  });
});
