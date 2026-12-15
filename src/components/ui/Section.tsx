import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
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
  /** The landing section: its photo loads right away at high priority. Every other section's
   *  photo is lazy and low priority, so it never competes with the landing on a slow connection. */
  priority?: boolean;
  /** Tiny (~24px) version of the photo, shown blurred until the real one arrives and fades in.
   *  Import a <4 KB file so Vite inlines it into the bundle (no extra request). */
  placeholder?: string;
  /** Phone version of the placeholder, matching mobileBackgroundImage */
  mobilePlaceholder?: string;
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
  priority = false,
  placeholder,
  mobilePlaceholder,
  bgOverlay,
  className = '',
  children,
}: SectionProps) {
  // Ambient loops (photo zoom, glows, orbits) pause while the section is off-screen
  const [innerRef, live] = useInView({ threshold: 0, rootMargin: '0px' });
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  // A cached photo can finish before React attaches onLoad
  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) setLoaded(true);
  }, []);

  const bgStyle = {
    ...(placeholder && { '--section-ph': `url("${placeholder}")` }),
    ...(mobilePlaceholder && { '--section-ph-mobile': `url("${mobilePlaceholder}")` }),
  } as CSSProperties;

  return (
    <section ref={ref} id={id} className={`section section--${variant} ${live ? 'is-live' : ''} ${className}`}>
      {variant === 'image' && backgroundImage && (
        <div className={`section-bg ${placeholder ? 'section-bg--ph' : ''}`} style={bgStyle} aria-hidden="true">
          <picture>
            {mobileBackgroundImage && <source media="(max-width: 768px)" srcSet={mobileBackgroundImage} />}
            <img
              ref={imgRef}
              src={backgroundImage}
              alt=""
              className={`section-bg-img ${loaded ? 'is-loaded' : ''}`}
              style={{ objectPosition: backgroundPosition }}
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : 'low'}
              decoding="async"
              onLoad={() => setLoaded(true)}
            />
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
