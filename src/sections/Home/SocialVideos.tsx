import { useEffect, useState, type ComponentType } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { Brackets } from '../../components/ui/Brackets';
import { InstagramIcon, TikTokIcon } from '../../components/common/SocialIcons';
import { featuredVideos } from '../../data/featuredVideos';
import { SOCIAL } from '../../data/site';
import { instagramEmbedUrl, tiktokPlayerUrl } from '../../utils/socialEmbeds';
import './SocialVideos.css';

/** Where the videos replace the landing's IG/TikTok buttons; keep in step with Home.css and SocialVideos.css. */
export const VIDEOS_QUERY = '(min-width: 1200px) and (min-height: 620px)';

/** Instagram's and TikTok's players weigh 1–2 MB, so they start only after the landing has finished loading. */
const LOAD_DELAY_MS = 1500;

function useAfterPageLoad(enabled: boolean): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!enabled || ready) return;
    let timer: number | undefined;
    const start = () => {
      timer = window.setTimeout(() => setReady(true), LOAD_DELAY_MS);
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      window.removeEventListener('load', start);
      window.clearTimeout(timer);
    };
  }, [enabled, ready]);
  return ready;
}

interface VideoPanelProps {
  platform: 'Instagram' | 'TikTok';
  caption: string;
  Icon: ComponentType<{ className?: string }>;
  src: string;
  profile: { handle: string; href: string };
  ready: boolean;
}

function VideoPanel({ platform, caption, Icon, src, profile, ready }: VideoPanelProps) {
  const key = platform.toLowerCase();
  return (
    <div className={`home-video home-video--${key} reveal is-inview`}>
      <p className="home-video-label">
        <Icon className="home-video-icon" />
        <span>{platform}</span>
        <span className="home-video-caption">// {caption}</span>
      </p>
      <div className="home-video-frame">
        <Brackets />
        {ready ? (
          <iframe
            src={src}
            title={`MARS Project's latest ${platform} video`}
            className="home-video-embed"
            loading="lazy"
            scrolling="no"
            allow="encrypted-media; fullscreen; picture-in-picture; clipboard-write"
            allowFullScreen
          />
        ) : (
          <span className="home-video-loading" aria-hidden="true">
            Loading feed
          </span>
        )}
      </div>
      <a
        className="home-video-link"
        href={profile.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`MARS Project on ${platform}`}
      >
        {profile.handle}
        <ArrowUpRight className="home-video-link-icon" aria-hidden="true" />
      </a>
    </div>
  );
}

/**
 * Desktop only: the band's latest Instagram reel left of the logo and latest TikTok right of it,
 * each with a link to the profile. Smaller screens get the IG/TikTok buttons under the tagline.
 */
export function SocialVideos() {
  const desktop = useMediaQuery(VIDEOS_QUERY);
  const ready = useAfterPageLoad(desktop);
  if (!desktop) return null;
  return (
    <>
      <VideoPanel
        platform="Instagram"
        caption="Latest reel"
        Icon={InstagramIcon}
        src={instagramEmbedUrl(featuredVideos.instagram)}
        profile={SOCIAL.instagram}
        ready={ready}
      />
      <VideoPanel
        platform="TikTok"
        caption="Latest video"
        Icon={TikTokIcon}
        src={tiktokPlayerUrl(featuredVideos.tiktok)}
        profile={SOCIAL.tiktok}
        ready={ready}
      />
    </>
  );
}
