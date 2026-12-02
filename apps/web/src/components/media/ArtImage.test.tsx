import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ArtImage } from './ArtImage';

const props = {
  base: '/art/cabins/meridian',
  widths: [1600, 800],
  width: 1600,
  height: 2000,
  alt: 'Meridian Suite with a wall-height window onto Earth',
} as const;

describe('ArtImage', () => {
  it('offers AVIF then WebP sources ordered by width', () => {
    const { container } = render(<ArtImage {...props} />);
    const sources = container.querySelectorAll('source');
    expect(sources[0]).toHaveAttribute('type', 'image/avif');
    expect(sources[0]).toHaveAttribute(
      'srcset',
      '/art/cabins/meridian-800.avif 800w, /art/cabins/meridian-1600.avif 1600w',
    );
    expect(sources[1]).toHaveAttribute('type', 'image/webp');
  });

  it('always sets explicit dimensions and an aspect-ratio box (CLS 0)', () => {
    const { container } = render(<ArtImage {...props} />);
    const img = container.querySelector('img') as HTMLImageElement;
    expect(img).toHaveAttribute('width', '1600');
    expect(img).toHaveAttribute('height', '2000');
    expect(img.style.aspectRatio).toBe('1600 / 2000');
    expect(img).toHaveAttribute('src', '/art/cabins/meridian-1600.webp');
  });

  it('is lazy and async by default, eager and high priority on request', () => {
    const lazy = render(<ArtImage {...props} />).container.querySelector('img');
    expect(lazy).toHaveAttribute('loading', 'lazy');
    expect(lazy).toHaveAttribute('decoding', 'async');
    const hero = render(<ArtImage {...props} priority />).container.querySelector('img');
    expect(hero).toHaveAttribute('loading', 'eager');
    expect(hero).toHaveAttribute('fetchpriority', 'high');
  });

  it('can be marked low priority for early but quiet preloads', () => {
    const img = render(<ArtImage {...props} lowPriority />).container.querySelector('img');
    expect(img).toHaveAttribute('fetchpriority', 'low');
  });

  it('hides decorative art from assistive tech and keeps alt on meaningful art', () => {
    const deco = render(<ArtImage {...props} alt="" />).container.querySelector('img');
    expect(deco).toHaveAttribute('aria-hidden', 'true');
    const real = render(<ArtImage {...props} />).container.querySelector('img');
    expect(real).toHaveAttribute('alt', expect.stringContaining('Meridian'));
    expect(real).not.toHaveAttribute('aria-hidden');
  });
});
