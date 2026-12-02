import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import { buttonClasses, type ButtonSize, type ButtonVariant } from './button-classes';

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /**
   * Magnetic pull toward the pointer (desktop, motion level `full` only; hover colour otherwise).
   * Use on "Reserve a seat" and the tier CTAs only. The pull itself is applied by the fx chunk
   * through event delegation on [data-magnetic], so this prop only marks the element.
   */
  magnetic?: boolean;
  className?: string;
  children: ReactNode;
}

const magneticProps = (on: boolean | undefined) => (on ? { 'data-magnetic': '' } : {});

/** The label is wrapped so the magnetic effect can move it an extra 0.5x (inner parallax). */
const Label = ({ children }: { children: ReactNode }) => (
  <span data-magnetic-label className="relative inline-flex items-center gap-3">
    {children}
  </span>
);

export type ButtonProps = CommonProps & Omit<ComponentPropsWithoutRef<'button'>, keyof CommonProps>;

export function Button({
  variant,
  size,
  magnetic,
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, className })}
      {...magneticProps(magnetic)}
      {...rest}
    >
      <Label>{children}</Label>
    </button>
  );
}

export type ButtonLinkProps = CommonProps & {
  /** Router path ("/reserve") or in-page anchor ("#journey"). */
  to: string;
  /** Opt into the route view transition (landing <-> /reserve). */
  viewTransition?: boolean;
} & Omit<ComponentPropsWithoutRef<'a'>, keyof CommonProps | 'href'>;

/** An anchor that looks like a Button. Routes through the router unless `to` is an in-page anchor. */
export function ButtonLink({
  variant,
  size,
  magnetic,
  className,
  to,
  viewTransition,
  children,
  ...rest
}: ButtonLinkProps) {
  const cls = buttonClasses({ variant, size, className });
  if (to.startsWith('#')) {
    return (
      <a href={to} className={cls} {...magneticProps(magnetic)} {...rest}>
        <Label>{children}</Label>
      </a>
    );
  }
  return (
    <RouterLink
      to={to}
      className={cls}
      {...(viewTransition ? { viewTransition: true } : {})}
      {...magneticProps(magnetic)}
      {...rest}
    >
      <Label>{children}</Label>
    </RouterLink>
  );
}
