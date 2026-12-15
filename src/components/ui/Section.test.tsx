import { fireEvent, render } from '@testing-library/react';
import { Section } from './Section';

const photo = (container: HTMLElement) => container.querySelector('img.section-bg-img') as HTMLImageElement;

describe('Section background photo', () => {
  test('off-screen sections load their photo late, at low priority, without blocking the page', () => {
    const { container } = render(
      <Section id="shows" variant="image" backgroundImage="/shows.webp">
        <p>content</p>
      </Section>,
    );
    const img = photo(container);
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).toHaveAttribute('fetchpriority', 'low');
    expect(img).toHaveAttribute('decoding', 'async');
  });

  test('a priority section (the landing) loads its photo right away, ahead of everything else', () => {
    const { container } = render(
      <Section id="home" variant="image" backgroundImage="/home.webp" priority>
        <p>content</p>
      </Section>,
    );
    const img = photo(container);
    expect(img).toHaveAttribute('loading', 'eager');
    expect(img).toHaveAttribute('fetchpriority', 'high');
  });

  test('a tiny placeholder shows behind the photo until it arrives, with its own phone version', () => {
    const { container } = render(
      <Section
        id="home"
        variant="image"
        backgroundImage="/home.webp"
        placeholder="data:image/webp;base64,AAA"
        mobilePlaceholder="data:image/webp;base64,BBB"
      >
        <p>content</p>
      </Section>,
    );
    const bg = container.querySelector('.section-bg') as HTMLElement;
    expect(bg.style.getPropertyValue('--section-ph')).toBe('url("data:image/webp;base64,AAA")');
    expect(bg.style.getPropertyValue('--section-ph-mobile')).toBe('url("data:image/webp;base64,BBB")');
  });

  test('the photo is marked loaded once it arrives, so it can fade in over the placeholder', () => {
    const { container } = render(
      <Section id="home" variant="image" backgroundImage="/home.webp" placeholder="data:image/webp;base64,AAA">
        <p>content</p>
      </Section>,
    );
    const img = photo(container);
    expect(img).not.toHaveClass('is-loaded');
    fireEvent.load(img);
    expect(img).toHaveClass('is-loaded');
  });
});
