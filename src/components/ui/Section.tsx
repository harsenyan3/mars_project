import type { ReactNode, Ref } from 'react';
import { useInView } from '../../hooks/useInView';
import './Section.css';

interface SectionProps {
  ref?: Ref<HTMLElement>;
  id: string;
  /** 'image' sections get a full-bleed photo that fades into its neighbors;
   *  'plain' sections get the ambient grid, glow and orbit graphics instead. */
  variant: 'image' | 'plain';
  backgroundImage?: string;
  /** Optional photo used instead on phones (≤768px), e.g. a portrait crop.
   *  Served via <picture>, so each device downloads only its own photo. */
  mobileBackgroundImage?: string;
  /** CSS object-position for the background photo, e.g. "center 30%" */
  backgroundPosition?: string;
  /** Extra layer painted over the photo, under the grain and edge fades (image variant only) */
  bgOverlay?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Orbit-line graphic for plain sections: thin ellipses turning very slowly. */
function Orbits() {
  return (
    <svg className="section-orbits" viewBox="0 0 800 800" aria-hidden="true" focusable="false">
      <g className="section-orbit section-orbit--a">
        <ellipse cx="400" cy="400" rx="390" ry="150" />
        <circle cx="790" cy="400" r="4" className="section-orbit-body" />
      </g>
      <g className="section-orbit section-orbit--b">
        <ellipse cx="400" cy="400" rx="300" ry="300" strokeDasharray="2 10" />
        <circle cx="400" cy="100" r="3" className="section-orbit-body" />
      </g>
      <g className="section-orbit section-orbit--c">
        <ellipse cx="400" cy="400" rx="220" ry="90" />
      </g>
    </svg>
  );
}

/** One full-screen page section: fills the viewport, clears the fixed nav, snaps into place. */
export function Section({
  ref,
  id,
  variant,
  backgroundImage,
  mobileBackgroundImage,
  backgroundPosition,
  bgOverlay,
  className = '',
  children,
}: SectionProps) {
  // Ambient loops (photo zoom, glows, orbits) pause while the section is off-screen
  const [innerRef, live] = useInView({ threshold: 0, rootMargin: '0px' });

  return (
    <section ref={ref} id={id} className={`section section--${variant} ${live ? 'is-live' : ''} ${className}`}>
      {variant === 'image' && backgroundImage && (
        <div className="section-bg" aria-hidden="true">
          <picture>
            {mobileBackgroundImage && <source media="(max-width: 768px)" srcSet={mobileBackgroundImage} />}
            <img src={backgroundImage} alt="" className="section-bg-img" style={{ objectPosition: backgroundPosition }} />
          </picture>
          {bgOverlay}
          <div className="section-grain" />
        </div>
      )}
      {variant === 'plain' && (
        <div className="section-ambient" aria-hidden="true">
          <div className="section-grid" />
          <Orbits />
        </div>
      )}
      <div ref={innerRef} className="section-inner">
        {children}
      </div>
    </section>
  );
}
