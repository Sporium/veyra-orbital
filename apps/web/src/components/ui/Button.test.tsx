import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { Button, ButtonLink } from './Button';
import { buttonClasses } from './button-classes';
import { Link } from './Link';

describe('Button', () => {
  it('is a real button, type=button by default, and fires onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Reserve a seat</Button>);
    const b = screen.getByRole('button', { name: 'Reserve a seat' });
    expect(b).toHaveAttribute('type', 'button');
    await userEvent.click(b);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('marks magnetic buttons for the fx chunk and wraps the label for inner parallax', () => {
    render(<Button magnetic>Go</Button>);
    const b = screen.getByRole('button');
    expect(b).toHaveAttribute('data-magnetic');
    expect(b.querySelector('[data-magnetic-label]')).toHaveTextContent('Go');
  });

  it('does not mark non-magnetic buttons', () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole('button')).not.toHaveAttribute('data-magnetic');
  });

  it('does not fire when disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Go
      </Button>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('has a press-scale and a 44px touch target in its recipe', () => {
    const cls = buttonClasses({ variant: 'primary', size: 'md' });
    expect(cls).toContain('active:scale-[0.97]');
    expect(cls).toContain('min-h-11');
    expect(buttonClasses({ size: 'lg' })).toContain('min-h-13');
  });
});

describe('ButtonLink and Link', () => {
  it('ButtonLink routes to a path and keeps the button recipe', () => {
    render(
      <MemoryRouter>
        <ButtonLink to="/reserve" magnetic>
          Reserve
        </ButtonLink>
      </MemoryRouter>,
    );
    const a = screen.getByRole('link', { name: 'Reserve' });
    expect(a).toHaveAttribute('href', '/reserve');
    expect(a).toHaveClass('rounded-pill');
    expect(a).toHaveAttribute('data-magnetic');
  });

  it('ButtonLink uses a plain anchor for in-page targets', () => {
    render(
      <MemoryRouter>
        <ButtonLink to="#journey" variant="ghost">
          See the journey
        </ButtonLink>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link')).toHaveAttribute('href', '#journey');
  });

  it('Link opens external URLs safely', () => {
    render(
      <MemoryRouter>
        <Link to="https://images.nasa.gov">NASA</Link>
      </MemoryRouter>,
    );
    const a = screen.getByRole('link', { name: 'NASA' });
    expect(a).toHaveAttribute('target', '_blank');
    expect(a).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });
});
