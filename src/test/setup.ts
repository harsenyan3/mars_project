// Registers jest-dom's DOM matchers (toBeInTheDocument, toHaveTextContent, …)
// on Vitest's `expect`. Learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom/vitest';

// Server tests (api/_tests, `// @vitest-environment node`) share this file but have no window.
const hasWindow = typeof window !== 'undefined';

// jsdom doesn't implement IntersectionObserver, but AnimatedSection (via
// useInView) relies on it. Stub it out so components using scroll-reveal
// animations can render in tests.
class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = '';
  readonly scrollMargin: string = '';
  readonly thresholds: ReadonlyArray<number> = [];
  observe = () => undefined;
  unobserve = () => undefined;
  disconnect = () => undefined;
  takeRecords = () => [];
}

if (hasWindow) Object.defineProperty(window, 'IntersectionObserver', {
  writable: true,
  configurable: true,
  value: MockIntersectionObserver,
});

// jsdom doesn't implement matchMedia either; useMediaQuery and the reduced-motion
// checks call it. Default: desktop width, no reduced-motion preference.
if (hasWindow) Object.defineProperty(window, 'matchMedia', {
  writable: true,
  configurable: true,
  value: (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  }),
});

// Nor scrollIntoView, which every nav link, the menu and "See shows" call to move between sections.
if (hasWindow) Element.prototype.scrollIntoView = () => undefined;
