import { SocialLinks } from '../../components/common/SocialLinks';
import { HudLabel } from '../../components/ui/HudLabel';
import { Panel } from '../../components/ui/Panel';
import { contactMethods } from '../../data/contact';
import './ContactMethods.css';

/** Email / phone / Instagram — a list on desktop, a row of icon buttons on mobile. */
export function ContactMethods() {
  return (
    <Panel className="contact-methods">
      <HudLabel as="h3" className="contact-panel-label">
        Reach out
      </HudLabel>
      <ul className="contact-methods-list">
        {contactMethods.map(({ key, label, value, href, external, Icon }) => (
          <li key={key}>
            <a
              href={href}
              className="contact-method"
              aria-label={`${label}: ${value}`}
              {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              <span className="contact-method-icon">
                <Icon className="contact-method-svg" />
              </span>
              <span className="contact-method-text">
                <span className="contact-method-label">{label}</span>
                <span className="contact-method-value">{value}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <div className="contact-methods-follow">
        <HudLabel tone="muted" className="contact-methods-follow-label">
          Follow along
        </HudLabel>
        <SocialLinks variant="icons" />
      </div>
    </Panel>
  );
}
