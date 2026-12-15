import { useId, useState, type ReactNode } from 'react';
import { ArrowUp } from 'lucide-react';
import logoInverted from '../../assets/images/site/logo-inverted.png';
import { CONTACT_EMAIL, contactMethods } from '../../data/contact';
import { NAV_ITEMS } from '../../data/navigation';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { Concert, SectionKey } from '../../types';
import { formatConcertDate } from '../../utils/concertDates';
import { SocialLinks } from '../common/SocialLinks';
import { Brackets } from '../ui/Brackets';
import { Button } from '../ui/Button';
import { HudLabel } from '../ui/HudLabel';
import { ScrambleText } from '../ui/ScrambleText';
import './Footer.css';

interface FooterProps {
  /** Soonest upcoming show, if any */
  nextConcert?: Concert;
  onNavigate: (section: SectionKey) => void;
}

const COORDS = '33.7490°N 84.3880°W';
const phone = contactMethods.find((m) => m.key === 'phone');

interface FooterGroupProps {
  title: string;
  /** One-line summary shown on the closed phone row */
  peek?: string;
  collapsible: boolean;
  children: ReactNode;
}

/** A footer column on desktop; a tap-to-open row on phones. */
function FooterGroup({ title, peek, collapsible, children }: FooterGroupProps) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();

  if (!collapsible) {
    return (
      <div className="ft-group">
        <HudLabel as="h3" className="ft-heading">
          {title}
        </HudLabel>
        {children}
      </div>
    );
  }

  return (
    <div className={`ft-acc ${open ? 'is-open' : ''}`}>
      <h3 className="ft-acc-heading">
        <button className="ft-acc-toggle" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((o) => !o)}>
          <span className="ft-acc-title">{title}</span>
          {peek && <span className="ft-acc-peek">{peek}</span>}
          <span className="ft-acc-icon" aria-hidden="true" />
        </button>
      </h3>
      <div id={bodyId} className="ft-acc-body" role="region" aria-label={title} inert={!open}>
        <div className="ft-acc-inner">{children}</div>
      </div>
    </div>
  );
}

function NextShowCard({ concert }: { concert?: Concert }) {
  if (!concert) {
    return (
      <p className="ft-empty">
        No dates announced yet.{' '}
        <a href="https://instagram.com/marsprojectatl" target="_blank" rel="noopener noreferrer">
          Follow @marsprojectatl
        </a>
      </p>
    );
  }
  const { monthDay } = formatConcertDate(concert.date);
  return (
    <div className="ft-next reveal is-inview">
      <Brackets />
      <span className="ft-next-date">{monthDay}</span>
      <span className="ft-next-city">{concert.location}</span>
      <span className="ft-next-venue">{concert.venue}</span>
    </div>
  );
}

export function Footer({ nextConcert, onNavigate }: FooterProps) {
  const isPhone = useMediaQuery('(max-width: 768px)');
  const year = new Date().getFullYear();
  const peek = nextConcert
    ? `${formatConcertDate(nextConcert.date).monthDay} · ${nextConcert.location.split(',')[0]}`
    : 'TBA';

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="ft-grid">
          <div className="ft-brand">
            <div className="ft-brand-row">
              <img src={logoInverted} alt="Mars Project" className="ft-logo" loading="lazy" />
              <Button size="sm" onClick={() => onNavigate('contact')} className="ft-book">
                Book the band
              </Button>
            </div>
            <p className="ft-blurb">Live band from Atlanta, GA. Resident band at BarSouth Buckhead.</p>
          </div>

          <FooterGroup title="Next show" peek={peek} collapsible={isPhone}>
            <NextShowCard concert={nextConcert} />
          </FooterGroup>

          <FooterGroup title="Explore" collapsible={isPhone}>
            <ul className="ft-links">
              {NAV_ITEMS.map((section) => (
                <li key={section}>
                  <button className="ft-link" onClick={() => onNavigate(section)}>
                    {section}
                  </button>
                </li>
              ))}
            </ul>
          </FooterGroup>

          <FooterGroup title="Contact" collapsible={isPhone}>
            <ul className="ft-links">
              <li>
                <a className="ft-link" href={`mailto:${CONTACT_EMAIL}`}>
                  {CONTACT_EMAIL}
                </a>
              </li>
              {phone && (
                <li>
                  <a className="ft-link" href={phone.href}>
                    {phone.value}
                  </a>
                </li>
              )}
            </ul>
            {!isPhone && (
              <>
                <HudLabel as="h3" className="ft-heading ft-heading--follow">
                  Follow
                </HudLabel>
                <SocialLinks variant="icons" />
              </>
            )}
          </FooterGroup>

          {isPhone && (
            <div className="ft-social-row">
              <SocialLinks variant="icons" />
              <button className="ft-top" onClick={() => onNavigate('home')}>
                Top <ArrowUp aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <div className="ft-bar">
          <p className="ft-copy">
            <ScrambleText text={`© ${year} MARS PROJECT · ATLANTA, GA${isPhone ? '' : ` · ${COORDS}`}`} duration={900} />
          </p>
          {!isPhone && (
            <button className="ft-top ft-top--bar" onClick={() => onNavigate('home')}>
              Back to top <ArrowUp aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
