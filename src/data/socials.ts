import type { ComponentType } from 'react';
import { Link } from 'lucide-react';
import { InstagramIcon, TikTokIcon } from '../components/common/SocialIcons';
import { SOCIAL } from './site';

export interface SocialLink {
  key: string;
  label: string;
  handle: string;
  href: string;
  Icon: ComponentType<{ className?: string }>;
}

export const socialLinks: SocialLink[] = [
  {
    key: 'instagram',
    label: 'Instagram',
    handle: SOCIAL.instagram.handle,
    href: SOCIAL.instagram.href,
    Icon: InstagramIcon,
  },
  {
    key: 'tiktok',
    label: 'TikTok',
    handle: SOCIAL.tiktok.handle,
    href: SOCIAL.tiktok.href,
    Icon: TikTokIcon,
  },
  {
    key: 'links',
    label: 'All Links',
    handle: 'All Links',
    href: SOCIAL.linktree.href,
    Icon: Link,
  },
];
