import { ArrowUpRight } from 'lucide-react';
import { Brackets } from '../../components/ui/Brackets';
import { HudLabel } from '../../components/ui/HudLabel';
import { InstagramIcon, TikTokIcon } from '../../components/common/SocialIcons';
import { latestClips, type Clip } from '../../data/clips';
import { SOCIAL } from '../../data/site';
import './LatestClips.css';

const PLATFORMS = {
  instagram: { name: 'Instagram', Icon: InstagramIcon, profile: SOCIAL.instagram.href },
  tiktok: { name: 'TikTok', Icon: TikTokIcon, profile: SOCIAL.tiktok.href },
} as const;

function ClipCard({ clip }: { clip: Clip }) {
  const { name, Icon } = PLATFORMS[clip.platform];
  return (
    <a
      className="home-clip has-brackets"
      href={clip.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${clip.title}: watch on ${name}`}
    >
      <Brackets trigger="hover" />
      <span className="home-clip-cover">
        {clip.cover ? (
          <img src={clip.cover} alt="" loading="lazy" decoding="async" style={{ objectPosition: clip.coverFocus }} />
        ) : (
          <Icon className="home-clip-cover-icon" />
        )}
        <span className="home-clip-play" aria-hidden="true" />
      </span>
      <span className="home-clip-body">
        <span className="home-clip-platform">
          <Icon className="home-clip-platform-icon" />
          {name}
        </span>
        <span className="home-clip-title">{clip.title}</span>
        <span className="home-clip-watch">
          Watch on {name}
          <ArrowUpRight className="home-clip-watch-icon" aria-hidden="true" />
        </span>
      </span>
    </a>
  );
}

/**
 * Desktop landing's bottom strip: "Latest clips", the band's handle (linking to both profiles)
 * and one card per video from data/clips.ts. Plain links, no Instagram/TikTok players.
 */
export function LatestClips() {
  return (
    <div className="home-clips">
      <div className="home-clips-head">
        <HudLabel as="h2" className="home-clips-title">
          Latest clips
        </HudLabel>
        <span className="home-clips-rule" aria-hidden="true" />
        <p className="home-clips-handle">
          <span>{SOCIAL.instagram.handle}</span>
          {(['instagram', 'tiktok'] as const).map((key) => {
            const { name, Icon, profile } = PLATFORMS[key];
            return (
              <a key={key} href={profile} target="_blank" rel="noopener noreferrer" aria-label={`MARS Project on ${name}`} className="home-clips-profile">
                <Icon className="home-clips-profile-icon" />
              </a>
            );
          })}
        </p>
      </div>
      <ul className="home-clips-list">
        {latestClips.map((clip) => (
          <li key={clip.url}>
            <ClipCard clip={clip} />
          </li>
        ))}
      </ul>
    </div>
  );
}
