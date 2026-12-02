/**
 * Class recipe shared by <Button>, <ButtonLink> and the prerendered hero CTAs, so the static HTML
 * and the React tree are visually identical. Pure: no hooks, safe in build-time rendering.
 *
 * Pill CTAs only (radius-pill). Press feedback is scale 0.97 on :active, on pointer-down.
 */
import { cn } from '../../lib/cn';

export type ButtonVariant = 'primary' | 'ghost' | 'quiet';
export type ButtonSize = 'md' | 'lg';

const base =
  'btn relative inline-flex select-none items-center justify-center gap-3 whitespace-nowrap rounded-pill font-sans font-medium ' +
  'transition-[transform,background-color,border-color,color] duration-(--dur-ui) ease-(--ease-ui) ' +
  'active:scale-[0.97] active:duration-(--dur-micro) ' +
  'aria-disabled:pointer-events-none aria-disabled:opacity-40 disabled:pointer-events-none disabled:opacity-40';

const variants: Record<ButtonVariant, string> = {
  // Void on terminator is above 8:1. The accent stays on the one action per viewport.
  primary:
    'bg-terminator text-void hover:bg-[color-mix(in_srgb,var(--color-terminator)_86%,var(--color-bone))]',
  ghost: 'border border-line-strong text-bone hover:border-bone/60 hover:bg-bone/8',
  quiet: 'text-mist hover:text-bone',
};

// 44 px minimum touch target at md, 52 px at lg.
const sizes: Record<ButtonSize, string> = {
  md: 'min-h-11 px-6 text-small',
  lg: 'min-h-13 px-8 text-body',
};

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string | undefined;
} = {}): string {
  return cn(
    base,
    variants[variant],
    variant === 'quiet' ? 'min-h-11 px-2 text-small' : sizes[size],
    className,
  );
}
