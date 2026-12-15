import { useCallback, useRef, useState, type RefObject } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Navbar } from './components/layout/Navbar';
import { MobileMenu } from './components/layout/MobileMenu';
import { Footer } from './components/layout/Footer';
import { Home } from './sections/Home/Home';
import { Shows } from './sections/Shows/Shows';
import { About } from './sections/About/About';
import { Contact } from './sections/Contact/Contact';
import { useScrollSpy } from './hooks/useScrollSpy';
import { upcomingConcerts } from './data/concerts';
import { bandMembers } from './data/bandMembers';
import { SectionKey } from './types';

function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const sectionRefs: Record<SectionKey, RefObject<HTMLElement | null>> = {
    home: useRef<HTMLElement>(null),
    shows: useRef<HTMLElement>(null),
    about: useRef<HTMLElement>(null),
    contact: useRef<HTMLElement>(null),
  };

  const activeSection = useScrollSpy(sectionRefs);

  const closeMenu = useCallback(() => setMobileMenuOpen(false), []);

  const scrollTo = (section: SectionKey) => {
    sectionRefs[section].current?.scrollIntoView({ behavior: 'smooth' });
    setMobileMenuOpen(false);
  };

  return (
    <div className="app">
      <Navbar
        activeSection={activeSection}
        onNavigate={scrollTo}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((open) => !open)}
      />

      {mobileMenuOpen && <MobileMenu activeSection={activeSection} onNavigate={scrollTo} onClose={closeMenu} />}


      <main>
        <Home ref={sectionRefs.home} nextConcert={upcomingConcerts[0]} onSeeShows={() => scrollTo('shows')} />
        <Shows ref={sectionRefs.shows} concerts={upcomingConcerts} />
        <About ref={sectionRefs.about} bandMembers={bandMembers} />
        <Contact ref={sectionRefs.contact} />
      </main>

      <Footer nextConcert={upcomingConcerts[0]} onNavigate={scrollTo} />

      {/* Vercel Web Analytics: cookieless page-view counts, reported only on the deployed site */}
      <Analytics />
      {/* Vercel Speed Insights: real-visitor Core Web Vitals (LCP, INP, CLS…), also deployed-site only */}
      <SpeedInsights />
    </div>
  );
}

export default App;
