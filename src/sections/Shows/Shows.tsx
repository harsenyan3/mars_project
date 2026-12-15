import type { Ref } from 'react';
import { AnimatedSection } from '../../components/common/AnimatedSection';
import { Brackets } from '../../components/ui/Brackets';
import { Section } from '../../components/ui/Section';
import { SectionTitle } from '../../components/ui/SectionTitle';
import { Concert } from '../../types';
import showsBg from '../../assets/images/site/shows-bg.webp';
import showsBgPortrait from '../../assets/images/site/shows-bg-portrait.webp';
import { ConcertRow } from './ConcertRow';
import { ShowsEmptyState } from './ShowsEmptyState';
import './Shows.css';

interface ShowsProps {
  ref?: Ref<HTMLElement>;
  concerts: Concert[];
}

export function Shows({ ref, concerts }: ShowsProps) {
  return (
    <Section
      ref={ref}
      id="shows"
      variant="image"
      backgroundImage={showsBg}
      mobileBackgroundImage={showsBgPortrait}
      backgroundPosition="center 55%"
      className="shows-section"
    >
      <AnimatedSection>
        <SectionTitle eyebrow="02 // On tour">Upcoming shows</SectionTitle>
      </AnimatedSection>
      {concerts.length === 0 ? (
        <AnimatedSection delay={0.1} direction="fade">
          <ShowsEmptyState />
        </AnimatedSection>
      ) : (
        <AnimatedSection delay={0.1} direction="fade" className="concert-board-wrap">
          <div className="concert-board">
            <Brackets />
            <div className="concert-board-head" aria-hidden="true">
              <span>Date</span>
              <span>City / venue</span>
              <span>Entry</span>
            </div>
            <ol className="concert-list">
              {concerts.map((concert, idx) => (
                <li key={`${concert.date}-${concert.venue}`} className="concert-list-item">
                  <AnimatedSection delay={0.15 + idx * 0.08} direction="right">
                    <ConcertRow concert={concert} />
                  </AnimatedSection>
                </li>
              ))}
            </ol>
            <div className="concert-board-foot" aria-hidden="true">
              <span>
                {concerts.length} {concerts.length === 1 ? 'date' : 'dates'} confirmed
              </span>
              <span className="concert-board-live">Live</span>
            </div>
          </div>
        </AnimatedSection>
      )}
    </Section>
  );
}
