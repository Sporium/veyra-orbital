import type { ComponentPropsWithoutRef } from 'react';
import { Link as RouterLink } from 'react-router';
import { cn } from '../../lib/cn';

export type LinkProps = { to: string; className?: string } & Omit<
  ComponentPropsWithoutRef<'a'>,
  'href' | 'className'
>;

const isExternal = (to: string) => /^(https?:)?\/\//.test(to) || to.startsWith('mailto:');

/** Text link with a hairline underline that brightens on hover. Internal paths use the router. */
export function Link({ to, className, children, ...rest }: LinkProps) {
  const cls = cn(
    'underline decoration-line-strong decoration-1 underline-offset-[0.28em] text-bone',
    'transition-[text-decoration-color,color] duration-(--dur-ui) ease-(--ease-ui) hover:decoration-bone',
    className,
  );
  if (isExternal(to)) {
    return (
      <a href={to} className={cls} target="_blank" rel="noreferrer noopener" {...rest}>
        {children}
      </a>
    );
  }
  if (to.startsWith('#')) {
    return (
      <a href={to} className={cls} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <RouterLink to={to} className={cls} {...rest}>
      {children}
    </RouterLink>
  );
}
