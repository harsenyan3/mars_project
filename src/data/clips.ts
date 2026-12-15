// The "Latest clips" strip on the desktop landing: one card per video, opening it on Instagram or TikTok.
// To swap a video: paste its share link as `url`, give it a short title, and replace the cover image
// (a frame of the video; any size, it's cropped to fit) in src/assets/images/clips/.
import instagramCover from '../assets/images/clips/instagram-latest.webp';

export interface Clip {
  platform: 'instagram' | 'tiktok';
  title: string;
  url: string;
  /** Cover image; without one the card shows the platform's logo on a dark panel */
  cover?: string;
  /** Which part of the (usually vertical) cover to keep in the wide card, as CSS object-position */
  coverFocus?: string;
}

export const latestClips: Clip[] = [
  {
    platform: 'instagram',
    title: 'Acoustic session',
    url: 'https://www.instagram.com/reel/DXvSuhfgeWd/',
    cover: instagramCover,
    coverFocus: 'center 26%',
  },
  {
    platform: 'tiktok',
    title: 'From the stage',
    url: 'https://www.tiktok.com/@marsprojectatl/video/7628311033521671454',
  },
];
