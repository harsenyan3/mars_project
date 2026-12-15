import type { ReactNode } from 'react';
import { HudLabel } from './HudLabel';
import './SectionTitle.css';

interface SectionTitleProps {
  as?: 'h2' | 'h3';
  /** Small decoding label above the heading, e.g. "02 // On tour" */
  eyebrow?: string;
  subtitle?: string;
  align?: 'center' | 'left';
  className?: string;
  children: ReactNode;
}

/** Section heading: decoding eyebrow, then the title wipes up into view (inside an AnimatedSection). */
export function SectionTitle({
  as: Tag = 'h2',
  eyebrow,
  subtitle,
  align = 'center',
  className = '',
  children,
}: SectionTitleProps) {
  return (
    <div className={`section-heading section-heading--${align} ${className}`}>
      {eyebrow && <HudLabel className="section-eyebrow">{eyebrow}</HudLabel>}
      <Tag className={Tag === 'h2' ? 'section-title' : 'section-title section-title--sub'}>
        <span className="section-title-text">{children}</span>
      </Tag>
      {subtitle && <p className="section-subtitle">{subtitle}</p>}
    </div>
  );
}
