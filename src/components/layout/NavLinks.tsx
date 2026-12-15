import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { NAV_ITEMS } from '../../data/navigation';
import { SectionKey } from '../../types';
import './NavLinks.css';

interface NavLinksProps {
  activeSection: SectionKey;
  onNavigate: (section: SectionKey) => void;
  orientation?: 'row' | 'column';
  className?: string;
  /** Column only: stagger the items in (mobile menu opening) */
  stagger?: boolean;
}

/**
 * Section links shared by the desktop navbar and the mobile menu. In the row
 * layout a vermilion bracket marker slides to whichever section is active.
 */
export function NavLinks({
  activeSection,
  onNavigate,
  orientation = 'row',
  className = '',
  stagger = false,
}: NavLinksProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [marker, setMarker] = useState<{ x: number; w: number } | null>(null);

  useLayoutEffect(() => {
    if (orientation !== 'row') return;
    const measure = () => {
      const el = containerRef.current?.querySelector<HTMLElement>('.nav-link.is-active');
      if (el) setMarker({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    // Web fonts change the item widths once they load
    document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [activeSection, orientation]);

  return (
    <div ref={containerRef} className={`nav-links nav-links--${orientation} ${className}`}>
      {NAV_ITEMS.map((section, idx) => {
        const active = activeSection === section;
        return (
          <button
            key={section}
            onClick={() => onNavigate(section)}
            className={`nav-link ${active ? 'is-active' : ''} ${stagger ? 'nav-link--stagger' : ''}`}
            aria-current={active ? 'true' : undefined}
            style={{ '--i': idx } as CSSProperties}
          >
            {orientation === 'column' && <span className="nav-link-index">0{idx + 1}</span>}
            <span className="nav-link-text">{section}</span>
          </button>
        );
      })}
      {orientation === 'row' && marker && (
        <span
          className="nav-marker"
          aria-hidden="true"
          style={{ transform: `translateX(${marker.x}px)`, width: marker.w }}
        />
      )}
    </div>
  );
}
