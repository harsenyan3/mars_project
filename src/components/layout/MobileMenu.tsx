import { useEffect } from 'react';
import logoInverted from '../../assets/images/site/logo-inverted-sm.png';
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
        {/* Sits in the panel's top bar, level with the navbar's close icon */}
        <button className="mobile-menu-logo" onClick={() => onNavigate('home')} aria-label="Back to top">
          <img src={logoInverted} alt="" className="mobile-menu-logo-img" />
        </button>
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
