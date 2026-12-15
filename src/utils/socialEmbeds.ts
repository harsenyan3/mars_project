// Turns the share links in data/featuredVideos.ts into the addresses Instagram's and TikTok's
// embed players load, so swapping a video is just pasting its new share link.

/** Instagram post or reel link → its embed page (the same one Instagram's embed code loads). */
export function instagramEmbedUrl(link: string): string {
  const match = new URL(link).pathname.match(/^\/(reels?|p|tv)\/([\w-]+)/);
  if (!match) throw new Error(`Not an Instagram post or reel link: ${link}`);
  const kind = match[1] === 'reels' ? 'reel' : match[1];
  return `https://www.instagram.com/${kind}/${match[2]}/embed/`;
}

/** TikTok video link → TikTok's embed player: no autoplay, just the video and its controls. */
export function tiktokPlayerUrl(link: string): string {
  const match = new URL(link).pathname.match(/\/video\/(\d+)/);
  if (!match) throw new Error(`Not a TikTok video link: ${link}`);
  const params = new URLSearchParams({
    autoplay: '0',
    loop: '1',
    description: '0',
    music_info: '0',
    rel: '0',
    timestamp: '0',
    native_context_menu: '0',
    closed_caption: '0',
  });
  return `https://www.tiktok.com/player/v1/${match[1]}?${params}`;
}
