import { useEffect, useState } from 'react';
import { useInView } from '../../hooks/useInView';
import { prefersReducedMotion } from '../../hooks/useMediaQuery';
import { scrambleFrame } from '../../utils/scramble';

interface ScrambleTextProps {
  text: string;
  /** Total decode time in ms */
  duration?: number;
  /** Wait before decoding starts, in ms */
  delay?: number;
  className?: string;
}

/**
 * Decodes from random glyphs into `text` the first time it scrolls into view.
 * Screen readers get the real text only; the animated glyphs are aria-hidden.
 * Use on short labels only, never body copy or dates.
 */
export function ScrambleText({ text, duration = 700, delay = 150, className = '' }: ScrambleTextProps) {
  const [ref, inView] = useInView<HTMLSpanElement>({ once: true, threshold: 0.6, rootMargin: '0px' });
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (!inView || prefersReducedMotion()) {
      setDisplay(text);
      return;
    }
    let frame = 0;
    let start = 0;
    const timeout = window.setTimeout(() => {
      const tick = (now: number) => {
        if (!start) start = now;
        const progress = (now - start) / duration;
        setDisplay(scrambleFrame(text, progress));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, delay);
    setDisplay(scrambleFrame(text, 0));
    return () => {
      window.clearTimeout(timeout);
      cancelAnimationFrame(frame);
    };
  }, [inView, text, duration, delay]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{display}</span>
    </span>
  );
}
