import { fireEvent, render, screen } from '@testing-library/react';
import { Home } from './Home';
import type { Concert } from '../../types';

const concert: Concert = { date: 'Jan 8, 2099', venue: 'Test venue', location: 'Roswell, GA', time: '8 PM', ticketed: false };

function setScreen(desktop: boolean) {
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes('min-width: 1024px') ? desktop : false,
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
});

describe('desktop (at least 1024×620)', () => {
  test('keeps the next-show readout and the "See shows" button, now beside the photo', () => {
    setScreen(true);
    const onSeeShows = vi.fn();
    const { container } = render(<Home nextConcert={concert} onSeeShows={onSeeShows} />);
    expect(container.querySelector('#home')).toHaveClass('home-section--split');
    expect(screen.getByText('JAN 08')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^see shows$/i }));
    expect(onSeeShows).toHaveBeenCalled();
  });

  test('the latest clips strip is on the landing, and the small logo buttons are not', () => {
    setScreen(true);
    const { container } = render(<Home nextConcert={concert} onSeeShows={() => undefined} />);
    expect(screen.getByRole('heading', { name: /latest clips/i })).toBeInTheDocument();
    expect(container.querySelector('.home-socials')).toBeNull();
  });
});

describe('phones and tablets', () => {
  test('keep the "See shows" button and the logo buttons, without the clips strip', () => {
    setScreen(false);
    const { container } = render(<Home nextConcert={concert} onSeeShows={() => undefined} />);
    expect(container.querySelector('#home')).not.toHaveClass('home-section--split');
    expect(screen.getByRole('button', { name: /^see shows$/i })).toBeInTheDocument();
    expect(container.querySelector('.home-socials')).not.toBeNull();
    expect(screen.queryByRole('heading', { name: /latest clips/i })).toBeNull();
  });
});
