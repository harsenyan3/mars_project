import { render, screen } from '@testing-library/react';
import { LatestClips } from './LatestClips';

test('shows a "Latest clips" heading', () => {
  render(<LatestClips />);
  expect(screen.getByRole('heading', { name: /latest clips/i })).toBeInTheDocument();
});

test('each card opens its video on Instagram or TikTok in a new tab', () => {
  render(<LatestClips />);
  const instagram = screen.getByRole('link', { name: /watch on instagram/i });
  const tiktok = screen.getByRole('link', { name: /watch on tiktok/i });
  expect(instagram).toHaveAttribute('href', 'https://www.instagram.com/reel/DXvSuhfgeWd/');
  expect(tiktok).toHaveAttribute('href', 'https://www.tiktok.com/@marsprojectatl/video/7628311033521671454');
  for (const card of [instagram, tiktok]) {
    expect(card).toHaveAttribute('target', '_blank');
    expect(card).toHaveAttribute('rel', expect.stringContaining('noopener'));
  }
});

test("the handle beside the heading links to both profiles", () => {
  render(<LatestClips />);
  expect(screen.getByRole('link', { name: /mars project on instagram/i })).toHaveAttribute('href', 'https://instagram.com/marsprojectatl');
  expect(screen.getByRole('link', { name: /mars project on tiktok/i })).toHaveAttribute('href', 'https://tiktok.com/@marsprojectatl');
});

test('no Instagram or TikTok player loads: the cards are plain links', () => {
  const { container } = render(<LatestClips />);
  expect(container.querySelector('iframe')).toBeNull();
});
