import { useEffect, useRef, type Ref, type RefObject } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { Brackets } from '../../components/ui/Brackets';
import { Button } from '../../components/ui/Button';
import { ScrambleText } from '../../components/ui/ScrambleText';
import { Section } from '../../components/ui/Section';
import { SocialLinks } from '../../components/common/SocialLinks';
import type { Concert } from '../../types';
import { formatConcertDate } from '../../utils/concertDates';
import logo from '../../assets/images/site/logo-light.png';
import homeHero from '../../assets/images/site/home-hero.webp';
import homeHeroPortrait from '../../assets/images/site/home-hero-portrait.webp';
import homeHeroTiny from '../../assets/images/site/home-hero-tiny.webp';
import homeHeroPortraitTiny from '../../assets/images/site/home-hero-portrait-tiny.webp';
import { LatestClips } from './LatestClips';
import { useHomePointer } from './useHomePointer';
import './Home.css';

interface HomeProps {
  ref?: Ref<HTMLElement>;
  /** Soonest upcoming show, teased above the button; undefined when none are booked */
  nextConcert?: Concert;
  onSeeShows: () => void;
}

/** "● Next show  JAN 08 · Roswell, GA" above the button, or "New dates soon" when nothing is booked. */
function NextShow({ concert }: { concert?: Concert }) {
  return (
    <p className="home-next">
      <span className="home-next-light" aria-hidden="true" />
      {concert ? (
        <>
          <span className="home-next-label">Next show</span>
          <span className="home-next-date">{formatConcertDate(concert.date).monthDay}</span>
          <span className="home-next-place">{concert.location}</span>
        </>
      ) : (
        <span className="home-next-label">New dates soon</span>
      )}
    </p>
  );
}

/** Desktop landing: logo, next show and button left, photo right, "Latest clips" strip below. Mirrored in Home.css. */
export const SPLIT_QUERY = '(min-width: 1024px) and (min-height: 620px)';

/**
 * Desktop cursor layer (mouse/trackpad only): a stage light that reveals the
 * photo bright and in full colour around the cursor, plus a HUD reticle with
 * crosshairs and a coordinate readout that trails the cursor and snaps around
 * the CTA. Lives inside the photo layer, under the logo and button.
 */
function CursorStage({ stageRef }: { stageRef: RefObject<HTMLDivElement | null> }) {
  return (
    <div ref={stageRef} className="home-stage">
      <img src={homeHero} alt="" className="home-spotlight" decoding="async" />
      <div className="home-crosshair home-crosshair--x" />
      <div className="home-crosshair home-crosshair--y" />
      <div className="home-reticle">
        <span className="home-reticle-corner home-reticle-corner--tl" />
        <span className="home-reticle-corner home-reticle-corner--tr" />
        <span className="home-reticle-corner home-reticle-corner--bl" />
        <span className="home-reticle-corner home-reticle-corner--br" />
        <span className="home-reticle-dot" />
      </div>
      <Readout stageRef={stageRef} />
    </div>
  );
}

/** Mono "X 0612 · Y 0388" readout beside the reticle, updated straight from the pointer. */
function Readout({ stageRef }: { stageRef: RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const pad = (n: number) => String(Math.max(0, Math.round(n))).padStart(4, '0');
    const onMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      if (ref.current) ref.current.textContent = `X ${pad(e.clientX - r.left)} · Y ${pad(e.clientY - r.top)}`;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [stageRef]);
  return (
    <span ref={ref} className="home-readout">
      X 0000 · Y 0000
    </span>
  );
}

/**
 * Photo behind, logo in front: the dimmed crowd shot fills the screen, the
 * logo and a mono tagline sit over the crowd near the top, the band's faces
 * stay clear in the middle, and the next-show readout plus one "See shows"
 * button sit below them. With a mouse, the
 * CursorStage turns it into an interactive stage.
 */
export function Home({ ref, nextConcert, onSeeShows }: HomeProps) {
  // Only mouse/trackpad users get the cursor stage (and download its spotlight copy)
  const finePointer = useMediaQuery('(hover: hover) and (pointer: fine)');
  const split = useMediaQuery(SPLIT_QUERY);
  const stageRef = useHomePointer('.home-cta', finePointer);

  return (
    <Section
      ref={ref}
      id="home"
      variant="image"
      backgroundImage={homeHero}
      mobileBackgroundImage={homeHeroPortrait}
      placeholder={homeHeroTiny}
      mobilePlaceholder={homeHeroPortraitTiny}
      priority
      backgroundPosition="center 30%"
      bgOverlay={finePointer ? <CursorStage stageRef={stageRef} /> : undefined}
      className={`home-section ${split ? 'home-section--split' : ''}`}
    >
      <h1 className="sr-only">MARS Project</h1>
      <div className="home-layout">
        <div className="home-brand">
          {/* Wrapper carries the hover fade: the logo's intro animation holds its own opacity */}
          <div className="home-logo-wrap">
            <img src={logo} alt="" className="home-logo" fetchPriority="high" />
          </div>
          <p className="home-tagline">
            <ScrambleText text="Live band · Atlanta, GA" delay={1100} duration={900} />
          </p>
          {!split && <SocialLinks variant="icons" only={['instagram', 'tiktok']} className="home-socials" />}
        </div>
        <div className="home-action">
          <NextShow concert={nextConcert} />
          <div className="home-parallax home-parallax--cta">
            <div className="home-cta reveal is-inview">
              <Brackets />
              <Button onClick={onSeeShows}>See shows</Button>
            </div>
          </div>
        </div>
      </div>
      {split && <LatestClips />}
      {!split && (
        <>
          <p className="home-hud home-hud--left" aria-hidden="true">
            33.7490°N · 84.3880°W
          </p>
          <p className="home-hud home-hud--right" aria-hidden="true">
            EST. 2025
          </p>
          <button className="scroll-indicator" onClick={onSeeShows} aria-label="Scroll to shows">
            <span className="scroll-arrow" />
          </button>
        </>
      )}
    </Section>
  );
}
