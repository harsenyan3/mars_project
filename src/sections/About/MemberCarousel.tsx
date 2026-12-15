import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatedSection } from '../../components/common/AnimatedSection';
import { BandMember } from '../../types';
import { middleCopyIndex } from '../../utils/carousel';
import { MemberTile } from './MemberTile';
import './MemberCarousel.css';

interface MemberCarouselProps {
  members: BandMember[];
}

/** How long the strip must sit still before a swipe counts as settled (iOS fires no scrollend). */
const SETTLE_MS = 140;

/**
 * Desktop: a 3×2 grid. Mobile (≤768px, see MemberCarousel.css): a centered,
 * circular carousel where the member in the middle is "selected" (full size,
 * glow, caption) and arrows step one member at a time.
 *
 * To loop, the list is drawn three times: copy, real members, copy. The view
 * starts on the first real member (Dom's copy sits to his left), and whenever a
 * swipe settles in an outer copy, the strip jumps to the same member in the
 * middle without animating, so there is always more to swipe in both directions.
 * The copies are hidden from screen readers and from the desktop grid. The list
 * only scrolls on mobile, so the scroll handling below is inert on desktop.
 */
export function MemberCarousel({ members }: MemberCarouselProps) {
  const count = members.length;
  const listRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(count);
  const activeRef = useRef(count);
  activeRef.current = active;

  const tileAt = (index: number) => listRef.current?.children[index] as HTMLElement | undefined;
  const scrollLeftFor = (item: HTMLElement, list: HTMLElement) =>
    item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2;
  const scrollable = (list: HTMLElement) => list.scrollWidth > list.clientWidth;

  // Start on the first real member, before the first paint
  useLayoutEffect(() => {
    const list = listRef.current;
    const item = tileAt(count);
    if (list && item && scrollable(list)) list.scrollLeft = scrollLeftFor(item, list);
  }, [count]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    let frame = 0;
    let settle = 0;

    const closestToCenter = () => {
      const center = list.scrollLeft + list.clientWidth / 2;
      let closest = 0;
      let closestDistance = Infinity;
      Array.from(list.children).forEach((child, idx) => {
        const item = child as HTMLElement;
        const distance = Math.abs(item.offsetLeft + item.offsetWidth / 2 - center);
        if (distance < closestDistance) {
          closestDistance = distance;
          closest = idx;
        }
      });
      return closest;
    };

    // Swipe settled on a copy: jump to the same member in the middle copy. Transitions are
    // off for that instant so the selected tile doesn't visibly re-grow.
    const recenter = () => {
      const from = closestToCenter();
      const to = middleCopyIndex(from, count);
      const fromItem = tileAt(from);
      const toItem = tileAt(to);
      if (to === from || !fromItem || !toItem) return;
      list.dataset.looping = '';
      flushSync(() => setActive(to));
      list.scrollLeft += toItem.offsetLeft - fromItem.offsetLeft;
      requestAnimationFrame(() => requestAnimationFrame(() => delete list.dataset.looping));
    };

    const handleScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setActive(closestToCenter()));
      clearTimeout(settle);
      settle = window.setTimeout(recenter, SETTLE_MS);
    };

    // A rotation or resize moves every tile: keep the selected member centered
    const handleResize = () => {
      const item = tileAt(middleCopyIndex(activeRef.current, count));
      if (item && scrollable(list)) list.scrollLeft = scrollLeftFor(item, list);
    };

    list.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    return () => {
      list.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frame);
      clearTimeout(settle);
    };
  }, [count]);

  const goTo = (index: number) => {
    const list = listRef.current;
    const item = tileAt(index);
    if (!list || !item) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollTo({ left: scrollLeftFor(item, list), behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  const loop = [...members, ...members, ...members];

  return (
    <div className="member-carousel" role="group" aria-roledescription="carousel" aria-label="Band members">
      <ul ref={listRef} className="member-grid">
        {loop.map((member, idx) => {
          const isCopy = idx < count || idx >= 2 * count;
          return (
            <li
              key={`${member.name}-${idx}`}
              className={`member-grid-item ${isCopy ? 'member-grid-item--copy' : ''} ${idx === active ? 'is-active' : ''}`}
              aria-hidden={isCopy || undefined}
              onClick={() => goTo(idx)}
            >
              <AnimatedSection delay={(idx % count) * 0.06} className="member-grid-anim">
                <MemberTile member={member} />
              </AnimatedSection>
            </li>
          );
        })}
      </ul>
      {/* The neighbor is always one tile away; the strip loops, so there's always one */}
      <button
        className="member-carousel-arrow member-carousel-arrow--prev"
        onClick={() => goTo(active - 1)}
        aria-label="Previous member"
      >
        <ChevronLeft aria-hidden="true" />
      </button>
      <button
        className="member-carousel-arrow member-carousel-arrow--next"
        onClick={() => goTo(active + 1)}
        aria-label="Next member"
      >
        <ChevronRight aria-hidden="true" />
      </button>
    </div>
  );
}
