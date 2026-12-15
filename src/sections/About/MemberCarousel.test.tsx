import { render, screen } from '@testing-library/react';
import { bandMembers } from '../../data/bandMembers';
import { MemberCarousel } from './MemberCarousel';

describe('MemberCarousel (circular on phones)', () => {
  test('the first member has the last member to his left, so the strip loops', () => {
    const { container } = render(<MemberCarousel members={bandMembers} />);
    const items = Array.from(container.querySelectorAll('.member-grid-item'));
    const firstReal = items.findIndex((li) => !li.hasAttribute('aria-hidden'));
    expect(items[firstReal].textContent).toContain('Hayk Arsenyan');
    expect(items[firstReal - 1].textContent).toContain('Dom Peric');
  });

  test('screen readers and the desktop grid get each member once; the loop copies are hidden', () => {
    const { container } = render(<MemberCarousel members={bandMembers} />);
    expect(screen.getAllByRole('img')).toHaveLength(bandMembers.length);
    const copies = container.querySelectorAll('.member-grid-item--copy');
    expect(copies).toHaveLength(bandMembers.length * 2);
    copies.forEach((li) => expect(li).toHaveAttribute('aria-hidden', 'true'));
  });
});
