import { useEffect } from 'react';
import { SectionKey } from '../../types';
import { SocialLinks } from '../common/SocialLinks';
import { Brackets } from '../ui/Brackets';
import { NavLinks } from './NavLinks';
import './MobileMenu.css';

interface MobileMenuProps {
  activeSection: SectionKey;
  onNavigate: (section: SectionKey) => void;
  onClose: () => void;
}

/** Phone menu: a panel that opens from the menu icon's corner. The navbar's icon doubles as its close button. */
export function MobileMenu({ activeSection, onNavigate, onClose }: MobileMenuProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="mobile-menu-overlay" onClick={onClose}>
      <div
        id="mobile-menu"
        className="mobile-menu reveal is-inview"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Menu"
      >
        <Brackets />
        <p className="mobile-menu-meta">NAV // 33.7490°N 84.3880°W</p>
        <NavLinks
          className="mobile-menu-links"
          orientation="column"
          stagger
          activeSection={activeSection}
          onNavigate={onNavigate}
        />
        <SocialLinks variant="icons" className="mobile-menu-socials" />
      </div>
    </div>
  );
}
