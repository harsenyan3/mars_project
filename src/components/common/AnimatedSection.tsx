import { useEffect, useState, ReactNode, CSSProperties } from 'react';
import { useInView } from '../../hooks/useInView';
import './AnimatedSection.css';

type Direction = 'up' | 'down' | 'left' | 'right' | 'fade';

interface AnimatedSectionProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: Direction;
  style?: CSSProperties;
}

// Tracks scroll direction globally so sections can exit toward wherever the
// user is scrolling (down when scrolling down, up when scrolling up).
// Deliberately a module-level singleton (see AGENTS.md); keep it that way.
let lastScrollY = window.scrollY;
let scrollDirection: 'up' | 'down' = 'down';
window.addEventListener(
  'scroll',
  () => {
    scrollDirection = window.scrollY > lastScrollY ? 'down' : 'up';
    lastScrollY = window.scrollY;
  },
  { passive: true }
);

const transforms: Record<Direction, string> = {
  up: 'translateY(45px)',
  down: 'translateY(-45px)',
  left: 'translateX(-45px)',
  right: 'translateX(45px)',
  fade: 'scale(0.96)',
};

/**
 * Scroll-reveal wrapper. Besides fading/sliding itself in, it marks itself
 * `.reveal.is-inview`, which descendants key off: corner brackets lock on,
 * section titles wipe up, `.reveal-stagger` children enter one by one.
 */
export function AnimatedSection({
  children,
  className = '',
  delay = 0,
  direction = 'up',
  style,
}: AnimatedSectionProps) {
  const [ref, inView] = useInView();
  const [exitDir, setExitDir] = useState<Direction>(direction);

  useEffect(() => {
    if (!inView) {
      if (direction === 'left' || direction === 'right') {
        setExitDir(direction);
      } else {
        setExitDir(scrollDirection === 'down' ? 'down' : 'up');
      }
    }
  }, [inView, direction]);

  return (
    <div
      ref={ref}
      className={`reveal ${inView ? 'is-inview' : ''} ${className}`}
      style={{
        ...style,
        opacity: inView ? 1 : 0,
        transform: inView ? 'none' : transforms[exitDir],
        transition: inView
          ? `opacity 0.65s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s, transform 0.65s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s`
          : `opacity 0.4s cubic-bezier(0.4, 0, 1, 1) 0s, transform 0.4s cubic-bezier(0.4, 0, 1, 1) 0s`,
        ['--reveal-delay' as string]: `${delay}s`,
      }}
    >
      {children}
    </div>
  );
}
