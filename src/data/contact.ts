import type { ComponentType } from 'react';
import { Mail } from 'lucide-react';
import { InstagramIcon } from '../components/common/SocialIcons';
import { CONTACT_EMAIL, SOCIAL } from './site';

export { CONTACT_EMAIL };

export interface ContactMethod {
  key: string;
  label: string;
  value: string;
  href: string;
  external?: boolean;
  Icon: ComponentType<{ className?: string }>;
}

export const contactMethods: ContactMethod[] = [
  { key: 'email', label: 'Email', value: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}`, Icon: Mail },
  {
    key: 'instagram',
    label: 'Instagram',
    value: SOCIAL.instagram.handle,
    href: SOCIAL.instagram.href,
    external: true,
    Icon: InstagramIcon,
  },
];
