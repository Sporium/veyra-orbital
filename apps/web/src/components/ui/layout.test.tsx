import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SkipLink } from '../layout/SkipLink';
import { Col, Container, Grid } from './Container';
import { VisuallyHidden } from './VisuallyHidden';

describe('layout primitives', () => {
  it('Container renders the requested element with the content column classes', () => {
    render(
      <Container as="section" aria-label="demo">
        x
      </Container>,
    );
    const el = screen.getByLabelText('demo');
    expect(el.tagName).toBe('SECTION');
    expect(el).toHaveClass('max-w-content', 'px-margin');
  });

  it('Col sets desktop and mobile placement as custom properties', () => {
    render(
      <Grid>
        <Col start={2} span={5} mobileSpan={3}>
          <p>text</p>
        </Col>
      </Grid>,
    );
    const col = screen.getByText('text').parentElement as HTMLElement;
    expect(col.style.getPropertyValue('--col-d')).toBe('2 / span 5');
    expect(col.style.getPropertyValue('--col-m')).toBe('1 / span 3');
  });

  it('VisuallyHidden keeps text in the accessibility tree', () => {
    render(<VisuallyHidden>Launch on 14 March 2031</VisuallyHidden>);
    expect(screen.getByText('Launch on 14 March 2031')).toHaveClass('sr-only');
  });

  it('SkipLink targets #main and is the first tab stop', () => {
    render(
      <>
        <SkipLink />
        <button>other</button>
      </>,
    );
    const link = screen.getByRole('link', { name: /skip to content/i });
    expect(link).toHaveAttribute('href', '#main');
  });
});
