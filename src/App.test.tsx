import { render, screen, within } from '@testing-library/react';
import App from './App';

test('renders the Mars Project home content', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1, name: /mars project/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /see shows/i })).toBeInTheDocument();
  expect(screen.getAllByAltText(/mars project/i).length).toBeGreaterThan(0);
});

test("the contact form's spam trap has a name browsers don't autofill", () => {
  const { container } = render(<App />);
  expect(container.querySelector('input[name="company"]')).toBeNull();
  expect(container.querySelector('.contact-form-hp input')).toHaveAttribute('name', 'mp_hp_note');
});

test('renders the full footer', () => {
  render(<App />);
  const footer = within(screen.getByRole('contentinfo'));
  expect(footer.getByRole('button', { name: /book the band/i })).toBeInTheDocument();
  expect(footer.getByRole('heading', { name: /next show/i })).toBeInTheDocument();
  expect(footer.getByRole('link', { name: /marsprojectatl@gmail.com/i })).toBeInTheDocument();
  expect(footer.getByRole('button', { name: /back to top/i })).toBeInTheDocument();
});

test('the landing has small Instagram and TikTok logo buttons under the tagline', () => {
  const { container } = render(<App />);
  const brand = within(container.querySelector('#home .home-brand') as HTMLElement);
  const instagram = brand.getByRole('link', { name: /instagram/i });
  const tiktok = brand.getByRole('link', { name: /tiktok/i });
  expect(instagram).toHaveAttribute('href', 'https://instagram.com/marsprojectatl');
  expect(tiktok).toHaveAttribute('href', 'https://tiktok.com/@marsprojectatl');
  // Logo only: the platform name is the accessible label, not visible text
  expect(instagram.textContent).toBe('');
  expect(tiktok.textContent).toBe('');
  expect(brand.queryByRole('link', { name: /all links/i })).toBeNull();
});
