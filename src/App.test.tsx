import { render, screen, within } from '@testing-library/react';
import App from './App';

test('renders the Mars Project home content', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1, name: /mars project/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /see shows/i })).toBeInTheDocument();
  expect(screen.getAllByAltText(/mars project/i).length).toBeGreaterThan(0);
});

test('renders the full footer', () => {
  render(<App />);
  const footer = within(screen.getByRole('contentinfo'));
  expect(footer.getByRole('button', { name: /book the band/i })).toBeInTheDocument();
  expect(footer.getByRole('heading', { name: /next show/i })).toBeInTheDocument();
  expect(footer.getByRole('link', { name: /marsprojectatl@gmail.com/i })).toBeInTheDocument();
  expect(footer.getByRole('button', { name: /back to top/i })).toBeInTheDocument();
});
