import logoInverted from '../../assets/images/site/logo-inverted-sm.png';
import { SectionKey } from '../../types';
import { NavLinks } from './NavLinks';
import './Navbar.css';

interface NavbarProps {
  activeSection: SectionKey;
  onNavigate: (section: SectionKey) => void;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
}

export function Navbar({ activeSection, onNavigate, mobileMenuOpen, onToggleMobileMenu }: NavbarProps) {
  // On Home the big centered logo is the only one on screen; the nav logo fades
  // in once you scroll past it. Its slot keeps its width so nothing shifts.
  // While the phone menu is open, the menu panel shows its own logo instead.
  const logoHidden = activeSection === 'home' || mobileMenuOpen;

  return (
    <nav className={`navbar ${mobileMenuOpen ? 'is-menu-open' : ''}`} aria-label="Main">
      <div className="navbar-content">
        <button
          className={`navbar-logo ${logoHidden ? 'is-hidden' : ''}`}
          onClick={() => onNavigate('home')}
          aria-label="Back to top"
          aria-hidden={logoHidden || undefined}
          tabIndex={logoHidden ? -1 : undefined}
        >
          <img src={logoInverted} alt="Mars Project" className="navbar-logo-img" />
        </button>
        <NavLinks className="navbar-links" activeSection={activeSection} onNavigate={onNavigate} />
        <button
          className="mobile-menu-btn"
          onClick={onToggleMobileMenu}
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-menu"
        >
          <span className="menu-icon" aria-hidden="true">
            <span className="menu-icon-line" />
            <span className="menu-icon-line" />
          </span>
        </button>
      </div>
    </nav>
  );
}
