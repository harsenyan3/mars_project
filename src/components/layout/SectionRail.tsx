import { useEffect, useRef } from 'react';
import { NAV_ITEMS } from '../../data/navigation';
import { SectionKey } from '../../types';
import './SectionRail.css';

interface SectionRailProps {
  activeSection: SectionKey;
  onNavigate: (section: SectionKey) => void;
}

/**
 * Desktop-only HUD rail on the right edge: "02 / 04", the section name, and
 * one tick per section with a vermilion progress line. Scroll progress is
 * written straight to a CSS variable, so scrolling never re-renders React.
 */
export function SectionRail({ activeSection, onNavigate }: SectionRailProps) {
  const railRef = useRef<HTMLElement>(null);
  const index = NAV_ITEMS.indexOf(activeSection);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
        railRef.current?.style.setProperty('--progress', progress.toFixed(4));
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <nav ref={railRef} className="section-rail" aria-label="Sections">
      <p className="section-rail-count" aria-hidden="true">
        <span className="section-rail-current">0{index + 1}</span>
        <span className="section-rail-total">/ 0{NAV_ITEMS.length}</span>
      </p>
      <ol className="section-rail-ticks">
        {NAV_ITEMS.map((section) => (
          <li key={section}>
            <button
              className={`section-rail-tick ${section === activeSection ? 'is-active' : ''}`}
              onClick={() => onNavigate(section)}
              aria-label={`Go to ${section}`}
              aria-current={section === activeSection ? 'true' : undefined}
            >
              <span className="section-rail-name">{section}</span>
            </button>
          </li>
        ))}
      </ol>
      <span className="section-rail-progress" aria-hidden="true" />
    </nav>
  );
}
