# mars-project

Marketing site for MARS Project, an Atlanta-based live band (marsprojectatl). Single-page React app: one scrolling page with four full-screen sections (Home, Shows, About, Contact) and a scroll-spy navbar. Vite + TypeScript, no router. The only backend is a few Vercel functions in `api/` behind the contact form: they save each message to Supabase, email the band through Resend, auto-reply from the band Gmail, and run a daily health check that emails an alert when one of those breaks.

Read this file before exploring the codebase; it should cover most orientation questions without needing to open every file. It's the single source of agent instructions: `CLAUDE.md` only imports it (`@AGENTS.md`), so edit this file, not that one.

## Project docs (`docs/`)

| File | What it holds | When to update |
|---|---|---|
| `docs/app_requirements.md` | What the site must do and look like: sections, behavior, design, quality bars, out of scope | Before changing behavior or design. If a request contradicts a requirement, update the requirement in the same change. |
| `docs/Lessons.md` | Hard-won gotchas, dated, each with *what happened → rule going forward* | Whenever something non-obvious costs time (a failed approach, a surprising tool behavior). Add new entries at the top. |
| `docs/superpowers/specs/` | Design docs for larger changes (e.g. `2026-12-14-site-redesign-design.md`: the mission-control redesign) | Write one before a project-sized change; it records the why and the decisions |
| `docs/tools/optimize-images.mjs` | Re-encodes source photos/logos into the WebP and palette-PNG files the site ships, plus the tiny placeholders; usage and settings in its header | After replacing any photo or logo (keep the full-quality originals outside `src/`) |
| `docs/tools/about-planet.html` | WebGL generator for the About background (band photo → liquid planet); usage in its header comment | When the About background needs re-rendering (new source photo, different framing) |
| `docs/Sources.md` | External references: design inspiration, library docs, font/CDN origins, security advisories fixed | When adding a dependency or external service, or acting on an outside reference |

Check `docs/Lessons.md` before touching anything it mentions (fonts, tests setup, dependency upgrades, screenshots).

## Stack

- **Node 24 LTS**, pinned in `.nvmrc` (`24`) and `package.json` `engines` (`"24.x"`), with `@types/node` ^24 to match. Local dev, CI and Vercel all run the same major version.
  - **Why not 26:** Vercel only offers 24.x and 22.x (as of 2026-10). `engines.node` overrides the dashboard setting, so `>=26` made every deploy fail. Move to 26 only once Vercel lists it; see `docs/Lessons.md`.
  - **Floor:** `jsdom@30` needs `^24.15`, and `vitest@5` needs `^24`. Node 20 is EOL and won't run the tests.
  - In a non-interactive shell, npm may not be on PATH; use `~/.nvm/versions/node/v24.*/bin`.
- **Vercel** (hosting): the site lives at **https://www.marsprojectmusic.com** (domain bought Dec 2026; the bare `marsprojectmusic.com` 308-redirects to `www`, and the old `marsprojectwebsitev10.vercel.app` still serves). The address is written in `src/data/site.ts` (`SITE_URL`, used by the auto-reply) and as the default in `.github/workflows/health.yml`; change both together. `vercel.json` pins `framework: vite`, `npm ci`, `npm run build` and `outputDirectory: build`. It overrides the dashboard, so the non-default `build/` output folder can't break deploys.
- Vite 8 (build tool/dev server) + TypeScript. Migrated off Create React App in Aug 2026 because `react-scripts` was pinning ~22 deprecated transitive packages.
- **TypeScript is pinned to exactly `6.0.3`, on purpose.** TS 7 is out, but `typescript-eslint` 8.x declares `typescript >=4.8.4 <6.1.0`. Don't bump to 7 until typescript-eslint supports it.
- React 19, function components + hooks only. **No `forwardRef`.** Section components take `ref` as a regular prop (`ref?: Ref<HTMLElement>`), which is React 19's replacement.
- Plain CSS per component (no CSS-in-JS, no Tailwind, no CSS modules), driven by design tokens in `src/styles/tokens.css`.
- `lucide-react` (v1.x) for UI icons (Mail, Link, ArrowUpRight). **v1 dropped all brand/logo icons**, so the Instagram and TikTok glyphs are hand-rolled SVGs in `components/common/SocialIcons.tsx`.
- **Contact backend (Dec 2026; replaced EmailJS, whose Gmail grant was revoked).** Vercel functions in `api/`, Node runtime, Web-standard `export default { fetch(request) }`. Design: `docs/superpowers/specs/2026-12-14-contact-backend-design.md`.
  - **Supabase** (free plan) stores messages in `contact_messages` (migration in `supabase/migrations/`). Reached over PostgREST with `fetch`; the secret key goes in `apikey` (plus `Authorization` only for a legacy JWT key; see Lessons). Every relative import in `api/` ends in `.js` (Vercel runs native ESM; see Lessons). Provider calls time out after 8 s. RLS on, no policies: only the server key can read/write. The free plan pauses after ~a week idle; the daily cron's read keeps it awake.
  - **Resend** emails the band (from `onboarding@resend.dev`, which only delivers to the Resend account's own address, so the account is the band Gmail) and sends the alert emails. Needs a **full-access** key so the health check can verify it.
  - **Gmail SMTP** (`nodemailer`, app password) sends the fixed auto-reply. Google revokes app passwords when the account password changes; the daily check catches that.
  - Spam: honeypot field (input `mp_hp_note`, sent as `company`; named so browsers don't autofill it), minimum 3 s fill time (a missing timer counts as a bot), control characters stripped, 5 messages/sender/10 min (by salted IP hash, counted in Supabase, in-memory fallback), 50 auto-replies/UTC day. The auto-reply never contains visitor input and only goes out once the message is saved, so a failed save can't be used to make the band Gmail mail strangers. Spam drops are logged (reason only).
  - Alerts: Vercel Cron `0 14 * * *` → `/api/cron/daily` emails the band via Resend when a check fails; `.github/workflows/health.yml` calls `/api/health` daily as the backup (GitHub disables it after 60 days without repo activity, since the repo is public).
  - Env vars (Vercel, Production + Preview): `CONTACT_TO_EMAIL`, `RESEND_API_KEY`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `IP_HASH_SALT`, `CRON_SECRET`, `HEALTH_CHECK_SECRET`; GitHub Actions secret `HEALTH_CHECK_SECRET` (and optional repo variable `SITE_URL`). Names are in `.env.example`. Never prefix them `VITE_`: that would ship them to the browser.
  - Validation lives once in `src/utils/contactValidation.ts`, shared by the form and the server; site facts the server needs (URL, email, socials) are in `src/data/site.ts`, which must stay free of React/icon imports.
- Testing: Vitest 5 (jsdom) + `@testing-library/react` + `@testing-library/jest-dom` 7. The setup file is `src/test/setup.ts`; it imports `@testing-library/jest-dom/vitest`, which is jest-dom 7's Vitest entry, and stubs `IntersectionObserver`. `globals: true`, so `test`/`expect`/`describe` need no imports. The matcher types come from `"types": [..., "@testing-library/jest-dom"]` in `tsconfig.json`.
- Linting: flat-config ESLint 10 using core `defineConfig`/`globalIgnores` from `eslint/config`. **Not** `tseslint.config()`, which is deprecated. `typescript-eslint` recommended + `eslint-plugin-react-hooks`, deliberately limited to `rules-of-hooks` (error) and `exhaustive-deps` (warn) rather than the v7 `recommended` preset. That preset adds React-Compiler rules (`react-hooks/refs`, `react-hooks/set-state-in-effect`) that flag two intentional patterns: section refs passed as props from `App.tsx`, and the module-level scroll-direction singleton in `AnimatedSection.tsx`. Revisit those two spots before "upgrading" the preset.
- **Vercel Web Analytics** (Dec 2026): `<Analytics />` from `@vercel/analytics/react`, rendered once at the end of `App.tsx`. Cookieless page views; it only reports from the deployed site, and only once Analytics is enabled in the Vercel dashboard (Analytics in the sidebar → the project → **Enable**), which takes effect from the next deployment.
- **Vercel Speed Insights** (Dec 2026): `<SpeedInsights />` from `@vercel/speed-insights/react`, next to `<Analytics />`. Measures Core Web Vitals (LCP, INP, CLS, FCP, TTFB) from real visitors, per page and device type; deployed site only. Unlike Analytics there's no dashboard switch: the component turns it on once deployed, and the project's **Speed Insights** sidebar page shows the data after a few days of visitors. Free on Hobby up to 10,000 events per 30 days (collection pauses ≥14 days past that). It replaces what the removed `web-vitals` call never did.
- Removed as unused CRA leftovers: `web-vitals` (`reportWebVitals()` was called with no callback) and `@testing-library/user-event` (never imported). Re-add `user-event@14` if you write form-interaction tests.
- Dependency status as of 2026-10-28: every package is at its latest version (except TS, see above), and a clean install prints no deprecation warnings. On 2026-12-14, `npm audit fix` cleared new cross-spawn/minimatch advisories in the lint tooling (lockfile only; see `docs/Sources.md`). `npm audit` reports 0 vulnerabilities.
- `package.json` has `"allowScripts": { "fsevents": false }` (npm 11's install-script approvals). fsevents, Vite's macOS file watcher, ships a prebuilt `fsevents.node`, so its implicit `node-gyp rebuild` never needs to run. The deny entry just silences npm's "install scripts not yet covered" warning.

## Commands

- `npm run dev` (or `npm start`) — dev server (front end only: Vite doesn't serve `api/`, so the form can't send)
- `npx vercel dev` — site plus the `api/` functions locally, reading a gitignored `.env` (copy `.env.example`)
- `npm run build` — type-checks (`tsc -b`) then builds via Vite into `build/` (kept as `build/` rather than Vite's default `dist/` to match prior hosting assumptions)
- `npm run preview` — serves the production build locally
- `npm test` — Vitest single run; `npm run test:watch` for watch mode
- `npm run lint` — ESLint
- CI (`.github/workflows/ci.yml`, GitHub Actions) runs on pushes to `main`, on every PR, weekly (Mon 13:00 UTC) and manually. It has two jobs:
  - `verify`: `npm ci` → lint → test → build. The build includes `tsc -b`.
  - `audit`: `npm audit --audit-level=moderate`.

  Node comes from `.nvmrc`, so bumping Node means editing only that file. The weekly run exists to catch new advisories against unchanged deps. If `audit` goes red without a code change, that's why.
- `npx tsc -b` — type-check only. Uses build-mode project references: `tsconfig.json` covers `src/`, `tsconfig.node.json` covers `vite.config.ts`, `tsconfig.api.json` covers `api/` plus the plain `src/` modules it imports (Node types, no DOM). Both write their `.tsbuildinfo` into `node_modules/.tmp/`, so nothing lands at the repo root.

## Structure

The root holds only files that tools require there: `index.html` (Vite entry, loads `/src/main.tsx` and the web fonts), `vite.config.ts` (Vite + Vitest config), `tsconfig*.json`, `eslint.config.js`, `package*.json`, `.nvmrc`, `vercel.json`, `.env.example`, plus `public/`, `src/`, `api/` (Vercel functions: `contact.ts`, `health.ts`, `cron/daily.ts`; shared code in `api/_lib/`, server tests in `api/_tests/`. Underscore folders aren't turned into routes, so never put a test or helper directly in `api/`) and `supabase/migrations/` (SQL the band runs once in the Supabase SQL editor). Editor folders (`.idea/`, `.vscode/`) and `.DS_Store` are gitignored.

```
src/
  main.tsx                   entry: createRoot + StrictMode, imports styles/tokens.css + styles/global.css
  App.tsx                    composition only: section refs, scroll spy, mobile-menu open state, layout, <Analytics /> + <SpeedInsights />
  vite-env.d.ts              vite/client ambient types (image imports, import.meta.env)

  types/index.ts             Concert, BandMember, ContactFormData, SectionKey
  data/
    concerts.ts              hardcoded show list → exports `upcomingConcerts` (past shows filtered out,
                              soonest first, evaluated at page load). Old entries stay as a record.
    bandMembers.ts           roster + member photo imports
    socials.ts               Instagram / TikTok / Linktree — single source for every social link on the site
    clips.ts                 "Latest clips" cards on the desktop landing: video link, title, cover (in assets/images/clips/)
    contact.ts               CONTACT_EMAIL + contactMethods (email, Instagram; no phone number, by the band's request)
    navigation.ts            NAV_ITEMS (shared by Navbar + MobileMenu)
  hooks/
    useInView.ts             IntersectionObserver wrapper (generic element type, optional `once`): AnimatedSection,
                              ScrambleText, and Section's pause-ambient-loops-off-screen
    useMediaQuery.ts         useMediaQuery(query) + prefersReducedMotion()
    useScrollSpy.ts          returns the active SectionKey (the section covering the top ~40% of the viewport)
    useContactForm.ts        contact form state, shared validation, inline error, honeypot, double-submit guard,
                              success flash
  services/sendContactMessage.ts   POST /api/contact; throws with the message to show the visitor
  utils/
    formatPhone.ts (+ .test)     "(404) 555-1234" input masking, phoneDigits()
    concertDates.ts (+ .test)    parseConcertDate, isUpcoming, formatConcertDate → { monthDay: 'NOV 13', year }
    scramble.ts (+ .test)        scrambleFrame(): one frame of the label "decode" effect
  styles/
    tokens.css               :root design tokens: vermilion palette, fonts, type scale (--fs-*), spacing (--sp-*),
                              chamfer/bracket sizes, motion (--ease*, --dur-*, --stagger), --nav-h, --gutter …
    global.css               reset, html scroll-snap, body, focus ring, the global reduced-motion kill switch,
                              fadeIn keyframe
  test/setup.ts              jest-dom matchers + IntersectionObserver and matchMedia stubs

  components/
    ui/                      design-system primitives (each .tsx + .css)
      Section                full-screen <section> shell: ref, id, variant 'image' | 'plain', backgroundImage,
                              mobileBackgroundImage (phone-only photo via <picture>; each device downloads one).
                              `priority` (Home only): eager + high fetch priority; every other photo is lazy + low.
                              `placeholder`/`mobilePlaceholder`: ~24px WebP shown blurred until the photo fades in.
                              Image sections get film grain; plain ones the grid, glows and orbit-line SVG.
                              Adds .is-live while on screen; ambient animations pause otherwise.
      SectionTitle           Unbounded uppercase heading (h2, or h3 via `as`), optional decoding `eyebrow`
                              ("02 // On tour"), subtitle, align center|left. Wipes up inside an AnimatedSection.
      Panel                  dark hairline container with lock-on Brackets (replaced GlassPanel)
      Brackets               the signature vermilion corner brackets. trigger 'reveal' (lock on with the
                              surrounding AnimatedSection) | 'hover' (parent `.has-brackets` hover/focus/.is-active)
      HudLabel               small uppercase label with a corner tick (panel titles, footer headings, eyebrows);
                              string children decode via ScrambleText
      ScrambleText           decodes random glyphs into text once on first view; real text in .sr-only
      DateBadge              bracketed date: month/day vermilion, year · time in mono
      Button / ButtonLink    chamfered corners, variants primary | outline, sizes md | sm, `arrow` 'right' |
                              'external' | false, `busy` (transmitting sweep). Focus = inset ring (clip-path
                              clips outlines)
    common/
      AnimatedSection.tsx    scroll-reveal wrapper. Marks itself `.reveal.is-inview`, which Brackets, SectionTitle
                              and `.reveal-stagger > *` (children with --i) key off. Tracks global scroll direction via a module-level variable
                              + `window` scroll listener registered at import time (not inside a hook). That's
                              intentional; keep it that way. It's a true singleton for direction-aware exits.
      SocialIcons.tsx        <InstagramIcon>/<TikTokIcon> (className-sized SVGs)
      SocialLinks.tsx/.css   renders data/socials.ts; variant 'icons' (chamfered squares) | 'pills' (icon + handle)
      SuccessFlash.tsx/.css  full-screen "message sent" HUD overlay (decoding status, 2s countdown bar)
    layout/
      Navbar.tsx/.css        fixed, always-transparent top nav (logo hidden on Home and while the phone menu is open, NavLinks, two-line HUD
                              menu icon <768px that morphs into ×). z-index above MobileMenu so the icon closes it.
      NavLinks.tsx/.css      the section links: hover = underline grows in; active = vermilion + a bracket marker
                              that slides between items (row). Column (mobile) = numbered, staggered items.
      MobileMenu.tsx/.css    side panel revealed by clip-path from the icon's corner, with its own logo in its top bar
                              (level with the close icon; tapping it goes Home); Escape closes
      Footer.tsx/.css        4-column footer (brand + Book, next show, explore, contact/follow) + centered copyright
                              bar. ≤768px: collapsible rows (FooterGroup, grid-rows 0fr→1fr animation)

  sections/                  the four scroll sections (not routed pages)
    Home/                    Home: dimmed crowd photo (Ken Burns zoom) with logo-light.png in front near the top, a mono
                              tagline under it, and a next-show readout (from App's upcomingConcerts[0]) above one
                              "See shows" button below the faces; mono coordinates in the corners.
                              Mouse/trackpad only: CursorStage (spotlight copy of the photo masked to the cursor,
                              reticle + crosshairs + readout, rendered into Section's `bgOverlay` slot) button-only parallax (the band doesn't want the logo moving), and a fade-out of the logo while hovered (on .home-logo-wrap, because the logo's intro animation pins its opacity),
                              driven by useHomePointer.ts writing CSS vars on the <section> (no re-renders). It flags
                              the section with `data-interactive`, not a class: React rewrites className on re-render. Phones use
                              home-hero-portrait.webp (all 5 fit the width), slid up by --home-photo-shift (5svh, 7.5svh on tall
                              phones) so the faces sit between the tagline and the next-show card. The logo is decorative (alt=""), so a
                              visually hidden <h1> (.sr-only in global.css) carries the page title.
                              Desktop (≥1024×620, SPLIT_QUERY; requirement HOME-4) switches to a split layout via the
                              .home-section--split class: logo column left, photo box right, LatestClips.tsx strip along the bottom
                              (cards from data/clips.ts link out to the videos; no embeds). Phones/tablets keep the centred layout
                              with SocialLinks icon buttons under the tagline.
    Shows/                   Shows (bracketed tour board with mono header/footer strips), ConcertRow (DateBadge ·
                              city/venue · tickets or a chamfered tag), ShowsEmptyState
    About/                   About (story panel + members over the generated planet, slow "approach" zoom), MemberCarousel (3×2 grid on desktop; centered circular carousel
                              with arrows on mobile, selected = tile nearest the scroll center. It loops by drawing the
                              members three times (outer copies aria-hidden, display:none on desktop), opening on the
                              middle copy, and jumping back to the middle copy once a swipe settles: utils/carousel.ts),
                              MemberTile
    Contact/                 Contact, ContactMethods, ContactForm. Contact calls useContactForm() and renders
                              SuccessFlash *outside* its Section, so the fixed overlay isn't trapped in the
                              section's stacking context.

  assets/images/
    site/                    All shipped files come from docs/tools/optimize-images.mjs (originals live outside src/):
                              logo-light.png (Home: black recolored to white for dark backgrounds, reds untouched; palette PNG),
                              logo-inverted-sm.png (300px red-outline logo for the navbar and footer), logo-inverted.png
                              (full size; not shipped, kept as the source for the public/ icons),
                              home-hero.webp + home-hero-portrait.webp (+ -tiny.webp placeholders, inlined by Vite),
                              about-planet.webp + about-planet-portrait.webp (About bg: the band photo as a liquid planet,
                              generated by docs/tools/about-planet.html from band-members.jpg, which is kept only as
                              that source — re-render, then run optimize-images), shows-bg.webp + shows-bg-portrait.webp
                              (Shows bg — the band's favorite; keep it)
    clips/                   covers for the desktop "Latest clips" cards (data/clips.ts); a frame of each video, WebP
    band/                    one photo per member: 4:5, 640×800 WebP, 19–79 KB. Crop new photos the same way, then run
                              optimize-images. Lowercase extensions (TS's ambient module declarations are case-sensitive)

public/                      served verbatim at the site root: favicon.png, apple-touch-icon.png, logo192/512.png
                              (all the band's glasses mark cropped from logo-inverted.png on black. The old
                              files were CRA's React logo), manifest.json, robots.txt
```

## Data flow / state ownership

- `App.tsx` owns the section refs and the mobile-menu open/closed flag. `useScrollSpy` derives `activeSection` from the refs.
- Contact-form state is local to the Contact section via `useContactForm`; nothing else needs it. Submitting posts to `/api/contact` (see the contact backend under Stack); errors show inline above the button, never as `alert()`.
- There's no context and no state library.
- Section refs: `App.tsx` creates one `useRef<HTMLElement>(null)` per section and passes it as each section's `ref` prop, which `Section` forwards to its `<section>`. `useScrollSpy` reads `.offsetTop`/`.offsetHeight` off those refs on scroll. `scrollTo(section)` calls `.scrollIntoView()` on them.
- Concerts and band members are static data files. Updating the schedule or roster means editing `src/data/*.ts` and redeploying.

## Styling conventions

- **Tokens first:** colors, fonts, font sizes (`--fs-*`), spacing (`--sp-*`), shapes and motion come from `styles/tokens.css`. Don't hard-code new hex values, font stacks or one-off font sizes in component CSS.
- A style lives in the CSS file next to the component that uses it. Shared building blocks are components in `components/ui/` (Section, SectionTitle, Panel, Brackets, HudLabel, Button, DateBadge), not global classes. `global.css` holds only the reset, document-level behavior and shared keyframes.
- Plain CSS, BEM-ish flat class names (`.concert-row-city`, `.member-tile-caption`), no nesting.
- **One screen per section:** `Section` is `min-height: 100svh` (svh so iPhone Safari's toolbar doesn't cause jumps), with `padding-top: var(--nav-h)` to clear the fixed nav, and content centred. Each section's content is sized to fit the laptop, tablet and phone sizes in LAY-1 (verified 2026-12-14 at 390×844, 430×932, 768×1024, 1024×768, 1280×720, 1440×800 and 1920×1080; 320×568 and landscape phones grow, per LAY-2). `min-height` (not `height`) lets unusually short windows grow instead of clipping. Short-laptop tweaks use `@media (max-height: 760–780px) and (min-width: 769px)` (square member tiles, a shorter textarea). The Shows list scrolls internally if a tour outgrows the screen (mouse/trackpad only; on touch screens it grows with the page so flicks keep their momentum).
- **Backgrounds for flow:** Home (`image`) → Shows (`image`) → About (`image`) → Contact (`plain`). Strict photo/plain alternation was the original redesign plan, but the band asked to keep the Shows photo, so three photo sections now run in a row, with soft fades between them.
  - Shows' photo is a bright daytime shot. It's dimmed harder (`brightness(0.42)`), has its original slow 25s zoom back, and its tour list sits on a dark bracketed board for legibility.
  - Image sections: the photo fades to `--bg` at the top and bottom edges.
  - Image sections also get a static film-grain layer.
  - Plain sections: two slow-drifting vermilion glows, a faint grid and slowly turning orbit lines, masked out at the edges.
  - Every section shares the single `--bg` color, so the seams are invisible. Don't remove or swap an existing section photo for the sake of a pattern without asking the band first.
- **Scroll snap:** `html { scroll-snap-type: y proximity }`, plus `scroll-snap-align: start` on sections (and `end` on the footer). This is gentle on purpose, not `mandatory`. Phones and touch tablets (`(max-width: 768px), (pointer: coarse)` in `global.css`) get no snap at all: free scroll, because sections taller than the screen made the snap tug mid-scroll.
- **"Mission control" look** (replaced Liquid Glass, Dec 2026; see the design doc): dark hairline panels, vermilion corner brackets that lock on, chamfered buttons/tags/icon boxes via `clip-path`, Roboto Mono technical text. No rounded corners.
- **Motion:** animate only transform/opacity/clip-path/filter. Reveals key off `.reveal.is-inview` from AnimatedSection. Reduced motion is handled once in `global.css` (all animations and transitions finish instantly) plus ScrambleText's own check; new animations get that for free.
- **Navbar:** never gets a background (no hover or scrolled state). The links have a text-shadow, and a faint top fade under the nav keeps them legible over photos. Navbar, sections and footer share one frame (`max-width: calc(var(--content-max) + 2 * var(--gutter))`), so the logo and menu icon line up with content edges.
- About's heading is its own `.about-story-tab` (a tab straddling the panel's top edge: `margin-top` = minus half its own height), not a SectionTitle.
- **Fonts:** loaded via `<link>` in `index.html`, not CSS `@import`, which breaks once Vite concatenates CSS.
  - **Unbounded** (`--font-display`): headings, labels, menu, buttons, dates, cities.
  - **Manrope** (`--font-body`): body text.
  - **Roboto Mono** (`--font-mono`): small grey technical text.
  - All from Google Fonts in one `<link>`. Rockybilly, Bebas Neue and Space Grotesk are gone.
- **Brand colors:** logo vermilion `#c8270e` (`--red`, 3.6:1 on black: large text, fills, lines), `--red-bright` `#e8452a` for small red text (AA), `--red-deep` for pressed, on near-black `--bg` `#050506`.
- Mobile breakpoint is 768px (nav collapses to the HUD menu icon; footer collapses to rows; About heading centers and members become a centered, looping carousel with arrows; Contact methods collapse to an icon row). A secondary breakpoint at 480px tightens the gutter.

## Known follow-ups / things to be aware of

- **Security (handled 2026-08-27, verify it stayed fixed):** `src/token.txt` used to contain what looked like a live GitHub personal access token, committed to git history. It's been deleted and `.gitignore`d. The token itself still needs revoking on GitHub (Settings → Developer settings → tokens) if that hasn't happened; deleting the file doesn't remove it from past commits.
- **Image weight (2026-12-15, see requirement Q-8):** the phone landing downloads ~0.5 MB (was 1.8 MB). `index.html` preloads the Home photo (one per breakpoint) and logo, and paints the blurred placeholder before the script runs; keep those paths in step with the imports in `Home.tsx`. The desktop `shows-bg.webp` (~530 KB) is the heaviest file. `home-hero` (1448×1086) is soft on big screens; a ≥2400px replacement from the band would help.
- Tests: App smoke tests (home heading + "See shows", full footer, landing IG/TikTok buttons); unit tests for `formatPhone`, `concertDates`, `scramble` and `contactValidation`; `Home` (desktop split layout vs phones) and `LatestClips` (card links, profile links, no embeds); `Section` (photo loading priority, placeholder, fade-in); `MemberCarousel` loop copies + `utils/carousel`; the phone menu's logo; `useContactForm`; and the whole contact backend in `api/_tests/` (endpoint outcomes, spam rules, rate limits, Supabase/Resend/Gmail calls, cron + health). No coverage of scroll spy yet.
- **Contact backend setup (band, outside the repo):** Gmail 2-Step Verification + app password; a Resend account on the band Gmail with a full-access key; a Supabase project with `supabase/migrations/*.sql` run once; the env vars above in Vercel; `HEALTH_CHECK_SECRET` in GitHub Actions secrets. Until the Vercel vars are set, the form answers with an error, so set them before merging and test on the PR preview.
- No router: adding a second real page (press kit, blog) means pulling in `react-router` rather than extending the section pattern.
