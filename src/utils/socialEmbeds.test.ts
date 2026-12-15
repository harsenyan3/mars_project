import { instagramEmbedUrl, tiktokPlayerUrl } from './socialEmbeds';

describe('instagramEmbedUrl', () => {
  test('turns a reel link into its embed page', () => {
    expect(instagramEmbedUrl('https://www.instagram.com/reel/DXvSuhfgeWd/')).toBe(
      'https://www.instagram.com/reel/DXvSuhfgeWd/embed/',
    );
  });

  test('accepts a share link with tracking parameters and no trailing slash', () => {
    expect(instagramEmbedUrl('https://instagram.com/reel/DXvSuhfgeWd?igsh=abc123')).toBe(
      'https://www.instagram.com/reel/DXvSuhfgeWd/embed/',
    );
  });

  test('accepts a regular post link', () => {
    expect(instagramEmbedUrl('https://www.instagram.com/p/C1a2b3c4d5/')).toBe(
      'https://www.instagram.com/p/C1a2b3c4d5/embed/',
    );
  });

  test('rejects a link that is not a post or reel', () => {
    expect(() => instagramEmbedUrl('https://www.instagram.com/marsprojectatl/')).toThrow();
  });
});

describe('tiktokPlayerUrl', () => {
  const video = 'https://www.tiktok.com/@marsprojectatl/video/7628311033521671454';

  test("points TikTok's embed player at the video id", () => {
    expect(tiktokPlayerUrl(video)).toMatch(/^https:\/\/www\.tiktok\.com\/player\/v1\/7628311033521671454\?/);
  });

  test('accepts a share link with tracking parameters', () => {
    expect(tiktokPlayerUrl(`${video}?is_from_webapp=1&sender_device=pc`)).toMatch(
      /^https:\/\/www\.tiktok\.com\/player\/v1\/7628311033521671454\?/,
    );
  });

  test('does not autoplay and hides the caption, music strip and related videos', () => {
    const params = new URL(tiktokPlayerUrl(video)).searchParams;
    expect(params.get('autoplay')).toBe('0');
    expect(params.get('description')).toBe('0');
    expect(params.get('music_info')).toBe('0');
    expect(params.get('rel')).toBe('0');
  });

  test('rejects a link without a video id', () => {
    expect(() => tiktokPlayerUrl('https://www.tiktok.com/@marsprojectatl')).toThrow();
  });
});
