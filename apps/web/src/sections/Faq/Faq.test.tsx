import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { FAQ } from '../../content/faq';
import Faq from './Faq';

describe('Faq', () => {
  it('has eight questions as buttons wired to labelled regions', () => {
    render(<Faq />);
    expect(FAQ).toHaveLength(8);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(8);
    for (const b of buttons) expect(b).toHaveAttribute('aria-controls');
    expect(screen.getAllByRole('region')).toHaveLength(9); // 8 answers + the section
    expect(screen.getByRole('region', { name: FAQ[0]!.q })).toBeInTheDocument();
  });

  it('opens one item at a time with the keyboard', async () => {
    const user = userEvent.setup();
    render(<Faq />);
    const [first, second] = screen.getAllByRole('button');
    expect(first).toHaveAttribute('aria-expanded', 'true');
    first!.focus();
    await user.keyboard('{ArrowDown}');
    expect(second).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(second).toHaveAttribute('aria-expanded', 'true');
    expect(first).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard('{Enter}');
    expect(second).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard('{End}');
    expect(screen.getAllByRole('button')[7]).toHaveFocus();
  });
});
