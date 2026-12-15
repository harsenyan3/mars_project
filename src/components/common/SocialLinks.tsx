import { socialLinks } from '../../data/socials';
import './SocialLinks.css';

interface SocialLinksProps {
  /** 'icons': square chamfered icon buttons. 'pills': icon + handle. */
  variant: 'icons' | 'pills';
  /** Only these links (by key, e.g. ['instagram', 'tiktok']); all of them by default */
  only?: string[];
  className?: string;
}

export function SocialLinks({ variant, only, className = '' }: SocialLinksProps) {
  const links = only ? socialLinks.filter((link) => only.includes(link.key)) : socialLinks;
  return (
    <ul className={`social-links social-links--${variant} ${className}`}>
      {links.map(({ key, label, handle, href, Icon }) => (
        <li key={key}>
          <a href={href} target="_blank" rel="noopener noreferrer" className="social-link" aria-label={label}>
            <Icon className="social-link-icon" />
            {variant === 'pills' && <span>{handle}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}
