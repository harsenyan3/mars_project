import './Brackets.css';

interface BracketsProps {
  /** 'reveal' (default): lock on when the surrounding AnimatedSection enters view.
   *  'hover': lock on while the parent `.has-brackets` is hovered, focused or active. */
  trigger?: 'reveal' | 'hover';
  className?: string;
}

/**
 * The site's signature graphic: two vermilion corner brackets (top-left and
 * bottom-right) that "lock on" like a targeting reticle. Place inside any
 * positioned element.
 */
export function Brackets({ trigger = 'reveal', className = '' }: BracketsProps) {
  return (
    <>
      <span className={`brk brk--tl brk--${trigger} ${className}`} aria-hidden="true" />
      <span className={`brk brk--br brk--${trigger} ${className}`} aria-hidden="true" />
    </>
  );
}
