import type { CSSProperties } from 'react';
import { cn } from '../../lib/cn';

export interface ArtImageProps {
  /**
   * Path without width suffix and extension, e.g. "/art/journey/plate-orbit". Files are expected
   * at `${base}-${width}.avif` and `${base}-${width}.webp` for every entry of `widths`
   * (the build-art output naming).
   */
  base: string;
  /** Available pixel widths, any order. The largest also gives the fallback `src`. */
  widths: readonly number[];
  /** Intrinsic size of the LARGEST file. Always required: reserves the box, so CLS is 0. */
  width: number;
  height: number;
  /** Meaningful art needs real alt text. Pass "" for decoration (then it is aria-hidden). */
  alt: string;
  /** Layout hint for srcset selection. Default: full viewport width. */
  sizes?: string;
  /** Above the fold: eager + fetchpriority high. Everything else lazy + async decode. */
  priority?: boolean;
  /** Below-the-fold plates that preload early but must not compete with LCP. */
  lowPriority?: boolean;
  /** Format of the <img> fallback when AVIF and WebP are both unsupported. Default webp. */
  fallbackFormat?: 'webp' | 'jpg';
  className?: string;
  imgClassName?: string;
  style?: CSSProperties;
}

const srcset = (base: string, widths: readonly number[], ext: string) =>
  [...widths]
    .sort((a, b) => a - b)
    .map((w) => `${base}-${w}.${ext} ${w}w`)
    .join(', ');

/**
 * <picture> with AVIF, WebP and an <img> fallback, explicit dimensions and an aspect-ratio box.
 * Raster art is positioned and animated by its parent (transform/opacity only), never here.
 */
export function ArtImage({
  base,
  widths,
  width,
  height,
  alt,
  sizes = '100vw',
  priority,
  lowPriority,
  fallbackFormat = 'webp',
  className,
  imgClassName,
  style,
}: ArtImageProps) {
  const largest = Math.max(...widths);
  const decorative = alt === '';
  return (
    <picture className={cn('block', className)} style={style}>
      <source type="image/avif" srcSet={srcset(base, widths, 'avif')} sizes={sizes} />
      <source type="image/webp" srcSet={srcset(base, widths, 'webp')} sizes={sizes} />
      <img
        src={`${base}-${largest}.${fallbackFormat}`}
        srcSet={fallbackFormat === 'webp' ? srcset(base, widths, 'webp') : undefined}
        sizes={sizes}
        width={width}
        height={height}
        alt={alt}
        {...(decorative ? { 'aria-hidden': true } : {})}
        decoding="async"
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : lowPriority ? 'low' : 'auto'}
        draggable={false}
        className={cn('block h-auto w-full', imgClassName)}
        style={{ aspectRatio: `${width} / ${height}` }}
      />
    </picture>
  );
}
