import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import './Button.css';

interface ButtonStyleProps {
  variant?: 'primary' | 'outline';
  size?: 'md' | 'sm';
  /** Trailing arrow that nudges forward on hover. 'external' points up-right. */
  arrow?: 'right' | 'external' | false;
  /** Shows the "transmitting" sweep and disables the button. */
  busy?: boolean;
  children?: ReactNode;
}

function buttonClass({ variant = 'primary', size = 'md', busy }: ButtonStyleProps, className = '') {
  return `btn btn--${variant} btn--${size} ${busy ? 'is-busy' : ''} ${className}`;
}

function ButtonContent({ arrow, children }: Pick<ButtonStyleProps, 'arrow' | 'children'>) {
  const Icon = arrow === 'external' ? ArrowUpRight : ArrowRight;
  return (
    <>
      <span className="btn-label">{children}</span>
      {arrow && <Icon className="btn-arrow" aria-hidden="true" />}
    </>
  );
}

/** Mission-control button: clipped corners, light sweep on hover. */
export function Button({
  variant,
  size,
  arrow = 'right',
  busy,
  className,
  type = 'button',
  disabled,
  children,
  ...rest
}: ButtonStyleProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={buttonClass({ variant, size, busy }, className)}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...rest}
    >
      <ButtonContent arrow={arrow}>{children}</ButtonContent>
    </button>
  );
}

/** Same look as Button, rendered as a link. */
export function ButtonLink({
  variant,
  size,
  arrow = 'right',
  className,
  children,
  ...rest
}: Omit<ButtonStyleProps, 'busy'> & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={buttonClass({ variant, size }, className)} {...rest}>
      <ButtonContent arrow={arrow}>{children}</ButtonContent>
    </a>
  );
}
