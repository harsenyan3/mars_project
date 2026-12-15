import { act, render, screen } from '@testing-library/react';
import { SocialVideos } from './SocialVideos';
import { featuredVideos } from '../../data/featuredVideos';

function setDesktop(matches: boolean) {
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes('min-width') ? matches : false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

const original = window.matchMedia;

afterEach(() => {
  window.matchMedia = original;
  vi.useRealTimers();
});

test('desktop: shows the Instagram reel and the TikTok video once the landing has loaded', () => {
  vi.useFakeTimers();
  setDesktop(true);
  render(<SocialVideos />);

  // Nothing from Instagram or TikTok loads with the landing itself
  expect(document.querySelector('iframe')).toBeNull();
  act(() => vi.advanceTimersByTime(3000));

  expect(screen.getByTitle(/instagram/i)).toHaveAttribute('src', 'https://www.instagram.com/reel/DXvSuhfgeWd/embed/');
  expect(screen.getByTitle(/tiktok/i).getAttribute('src')).toMatch(/^https:\/\/www\.tiktok\.com\/player\/v1\/7628311033521671454\?/);
  expect(featuredVideos.instagram).toBe('https://www.instagram.com/reel/DXvSuhfgeWd/');
});

test('desktop: each video links to the band profile', () => {
  setDesktop(true);
  render(<SocialVideos />);
  expect(screen.getByRole('link', { name: /instagram/i })).toHaveAttribute('href', 'https://instagram.com/marsprojectatl');
  expect(screen.getByRole('link', { name: /tiktok/i })).toHaveAttribute('href', 'https://tiktok.com/@marsprojectatl');
});

test('phones and small screens: renders nothing (they get the buttons)', () => {
  setDesktop(false);
  const { container } = render(<SocialVideos />);
  expect(container).toBeEmptyDOMElement();
});
