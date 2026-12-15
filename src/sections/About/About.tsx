import type { CSSProperties, Ref } from 'react';
import { AnimatedSection } from '../../components/common/AnimatedSection';
import { HudLabel } from '../../components/ui/HudLabel';
import { Panel } from '../../components/ui/Panel';
import { Section } from '../../components/ui/Section';
import { BandMember } from '../../types';
// Generated from band-members.jpg by docs/tools/about-planet.html: the band photo as a liquid planet
import aboutBg from '../../assets/images/site/about-planet.webp';
import aboutBgPortrait from '../../assets/images/site/about-planet-portrait.webp';
import { MemberCarousel } from './MemberCarousel';
import './About.css';

interface AboutProps {
  ref?: Ref<HTMLElement>;
  bandMembers: BandMember[];
}

const i = (n: number) => ({ '--i': n }) as CSSProperties;

export function About({ ref, bandMembers }: AboutProps) {
  return (
    <Section
      ref={ref}
      id="about"
      variant="image"
      backgroundImage={aboutBg}
      mobileBackgroundImage={aboutBgPortrait}
      backgroundPosition="center bottom"
      className="about-section"
    >
      <div className="about-layout">
        <AnimatedSection direction="fade" className="about-story-cell">
          <Panel className="about-story">
            {/* The heading sits as a tab on the panel's top edge */}
            <h2 className="about-story-tab">
              <span className="section-title-text">Who are we?</span>
            </h2>
            <HudLabel className="about-story-eyebrow">03 // The crew</HudLabel>
            <div className="about-story-body reveal-stagger">
              <p style={i(0)}>
                Started in Atlanta as a college pastime, turned into a lifestyle. We are just some guys jamming
                and watching this movement get bigger every time we hit the stage. Every time we are up on that
                stage, man that energy is contagious!
              </p>
              <p style={i(1)}>
                Established in 2025.
                <br />
                Resident band at BarSouth Buckhead in Atlanta, GA.
                <br />
                We've played the Mercedes-Benz Stadium lot, rocked stages in Atlanta, Athens, Tuscaloosa,
                Auburn... playing alongside The Stews, The Gringos, Twin Suns, Seven Two, Flatline Drive, and
                more.
              </p>
              <p style={i(2)} className="about-story-signoff">
                Every performance is a journey. An expedition to the red planet and beyond.
              </p>
            </div>
          </Panel>
        </AnimatedSection>

        <MemberCarousel members={bandMembers} />
      </div>
    </Section>
  );
}
