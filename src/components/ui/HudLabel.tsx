import type { ReactNode } from 'react';
import { ScrambleText } from './ScrambleText';
import './HudLabel.css';

interface HudLabelProps {
  as?: 'p' | 'h2' | 'h3' | 'h4' | 'span';
  /** Plain string labels decode in when scrolled into view (set false to skip). */
  scramble?: boolean;
  tone?: 'red' | 'muted';
  className?: string;
  children: ReactNode;
}

/** Small uppercase label with a corner tick: panel titles, footer headings, eyebrows. */
export function HudLabel({ as: Tag = 'p', scramble = true, tone = 'red', className = '', children }: HudLabelProps) {
  return (
    <Tag className={`hud-label hud-label--${tone} ${className}`}>
      {scramble && typeof children === 'string' ? <ScrambleText text={children} /> : children}
    </Tag>
  );
}
