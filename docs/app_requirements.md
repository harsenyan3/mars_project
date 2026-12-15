# App Requirements — MARS Project website

This is the source of truth for what the site must do and look like. Implementation details live in `AGENTS.md`. Requirement IDs (e.g. `NAV-2`) can be cited in commits and PRs.

_Last updated: 2026-12-14_

## 1. Purpose & audience

The site is a marketing page for **MARS Project**, a live band from Atlanta, GA. It has three jobs:

1. Show fans when and where the band plays next.
2. Introduce the band and its members.
3. Let promoters and venues get in touch for bookings.

Its visitors are fans arriving from Instagram, TikTok or Linktree (mostly on phones) and bookers (often on laptops).

## 2. Information architecture

- **IA-1** It's a single page with four full-screen sections in this order: **Home → Shows → About → Contact**, followed by a slim footer.
- **IA-2** There's no router and no separate pages. Adding a real second page (press kit, blog) is a new requirement that needs `react-router`.
- **IA-3** Home, Shows and About have photo backgrounds; Contact is plain. Every photo fades to the base colour at its edges, so scrolling feels like one continuous flow. The Shows photo (`shows-bg.jpg`) is a band favourite and must stay.

## 3. Global layout & navigation

- **LAY-1** Each section fills **exactly one screen** on:
  - a normal laptop (verified at 1440×800, 1280×720 and 1920×1080)
  - a tablet (verified at 768×1024 and 1024×768)
  - an iPhone (verified at 390×844 and 430×932)

  Content must fit without scrolling inside the section. The one exception is a Shows list that outgrows the screen: with a mouse or trackpad it scrolls inside its own area; on phones and touch tablets the section grows instead, so a fast flick always carries the whole page (LAY-3).
- **LAY-2** On unusually short windows (e.g. 320×568, or a phone in landscape), sections may grow taller than the screen. They must never clip content.
- **LAY-3** With a mouse or trackpad, scrolling snaps gently to sections (proximity, not mandatory); free scrolling still works. Phones and touch tablets (≤768px or a touch-only pointer) scroll completely freely, with no snapping, and a fast flick glides on with momentum like any app, across every section (Dec 2026: the snap made scrolling feel bumpy and stopped every flick at the next section).
- **LAY-4** No horizontal page scrolling at any width ≥ 320px.
- **NAV-1** The top menu has **no solid background**, at any time: not on hover, not on scroll.
- **NAV-2** Hovering a menu item underlines it. The current section's item is vermilion, framed by a bracket marker that slides between items as the section changes.
- **NAV-3** The menu stays fixed at the top and is legible over photos, using text shadows and a faint fade rather than a bar.
- **NAV-4** Below 768px, the menu collapses to a two-line offset "HUD" icon. It morphs into an "×" and opens a dark side panel (revealed from the icon's corner) with numbered items and the social links. Escape or tapping outside closes it.
- **NAV-6** The navbar logo is hidden while Home is the active section (Home's centered logo is the only one on screen) and fades in after you scroll past it. While the phone menu is open it's hidden too, and the panel shows its own logo inside its top bar, level with the close icon (never straddling the panel's edge). The logo and the menu icon align with the content's left and right edges at every width.
- **NAV-7** No section rail or page-progress indicator (the `01 / 04` rail on wide screens was removed at the band's request, Dec 2026). The menu's active link is the only "where am I" cue.
- **NAV-5** Clicking a menu item or the logo smooth-scrolls to that section.

## 4. Sections

### Home
- **HOME-1** The band photo fills the screen as a dimmed backdrop. The band logo (`logo-light.png`) sits **in front of it**, over the crowd near the top (~30% of the width on desktop, ~78% on phones), with one **"See shows"** button (scrolls to Shows) below the band's faces. A small Roboto Mono tagline ("Live band · Atlanta, GA", flanked by vermilion rules) sits under the logo, and a next-show readout (blinking light, "Next show · JAN 08 · Roswell, GA" from the soonest upcoming show, or "New dates soon" when none are booked) sits just above the button. They fill the space between logo and button without covering the faces. Social links per HOME-4. The page keeps a screen-reader-only "MARS Project" heading. Small Roboto Mono coordinates sit in the bottom corners on desktop.
- **HOME-3** With a mouse or trackpad (not touch), Home is interactive: the photo dims further, a soft stage light follows the cursor and shows the photo bright and in full colour, and a HUD reticle (four corner brackets, faint full-screen crosshairs, a live `X 0000 · Y 0000` readout) trails the cursor and snaps around the "See shows" button on hover. The button drifts slightly against the cursor (parallax). The logo stays still (the band asked for that), but fades out while the cursor is over it so the stage light shows the crowd underneath, and fades back when it leaves. Touch devices keep the static Home and never download the spotlight's extra photo copy.
- **HOME-2** All five members must be visible on phones too. Phones get a separate portrait photo (`home-hero-portrait.jpg`) with the faces between the logo and the button. A scroll hint arrow shows only on screens taller than 760px.
- **HOME-4** Desktop landing layout and socials (Dec 2026):
  - **Desktop** (at least 1024×620; `SPLIT_QUERY` in `Home.tsx`): the logo, tagline, next-show readout and "See shows" button sit in a column on the left; the band photo fills the right ~64% from the top down to a **"Latest clips"** strip along the bottom of the screen (fading in from the left). The strip has a HUD label, a hairline, the `@marsprojectatl` handle with Instagram and TikTok icon links to the profiles, and one card per video: cover image, platform, short title and "Watch on Instagram / TikTok ↗", opening the video in a new tab. Everything fits one screen at every LAY-1 laptop size.
  - The cards are plain links, not Instagram/TikTok players: TikTok's embed player showed a "Watch now" app prompt instead of the video, Instagram's embed carried a white header, and both weighed 1–2 MB. Videos, titles and covers live in `src/data/clips.ts`; covers in `src/assets/images/clips/` (a card without a cover shows the platform's logo on a dark grid).
  - **Phones and tablets**: the centred layout (HOME-1/HOME-2) with two small chamfered logo buttons (Instagram, TikTok) under the tagline, linking to the profiles. No clips strip.
  - Known gap: on short phones (iPhone SE, or Safari with toolbars showing, ≤700px tall) the logo buttons overlap the tops of two members' heads.
- **SHOW-1** A conventional band tour-date list, styled after typical touring-band sites (see `Sources.md`). Each row shows:
  - **date**: red month and day, with the year and time underneath
  - **city**: large and uppercase
  - **venue**: underneath the city
  - **action**: on the right
- **SHOW-2** The action is **"Tickets ↗"** for ticketed shows with a URL. Otherwise it's a muted label (the show's `label`, or "Free entry").
- **SHOW-3** Only **upcoming** shows are listed (today and later). Past shows stay in the data file but are hidden.
- **SHOW-4** Shows are sorted soonest first.
- **SHOW-5** With no upcoming shows, the section says "No dates announced yet" and points to Instagram.
- **SHOW-6** Shows are edited in `src/data/concerts.ts`, and changes go live on redeploy. There's no CMS.

### About
- **ABOUT-1** A "Who are we?" story panel plus a member grid, over a generated **liquid planet**: `band-members.jpg` domain-warped into vermilion marbling and wrapped onto a planet seen on approach (glowing horizon, starfield), made by `docs/tools/about-planet.html`. Desktop uses a close approach (horizon arcing high, visible above and beside the content); phones use a portrait render with the horizon between the story and the carousel. A slow zoom toward the horizon gives the approach. The heading is a tab that straddles the panel's top edge, half in and half out, with a small "03 // The crew" label under it.
- **ABOUT-2** Each member tile shows a photo, name and role. Photos share one grade (slightly desaturated). Hover gives a scan-line sweep, corner brackets, a subtle zoom and full colour.
- **ABOUT-3** Hovering a member must **not** change the page background.
- **ABOUT-4** Layout: on desktop, story and members sit side by side, with members in a 3×2 grid, and the story card's top and bottom edges line up exactly with the grid's. On mobile, the story comes first (heading centered) and members follow in a centered carousel: the selected member is full size with a red glow and its caption, neighbors are shrunk, dimmed and peek in from both sides. The carousel is circular: it opens on the first member (Hayk) with the last (Dom) already peeking in on his left, and swiping or the left/right arrows (one member at a time) keep going round in either direction, with no end. Tapping a neighbor also selects it.

### Contact
- **CON-1** Booking heading, contact methods (email and Instagram only; the band's phone number was removed on 2026-12-14) and a message form (name, email, phone, message).
- **CON-2** Validation:
  - all fields are required
  - the email must be valid
  - the phone number must be 10 US digits, auto-formatted as `(404) 555-1234`
- **CON-3** The form posts to the site's own backend (`POST /api/contact`, a Vercel function), which validates everything again on the server. Success shows a full-screen "Message sent" confirmation for about 2 seconds. Validation and sending errors show inline above the button (mono, vermilion, `role="alert"`), never as browser pop-ups; a sending failure names the fallback email address. "Message sent" appears only when the message was saved or delivered to the band.
- **CON-6** Every accepted message is saved to Supabase (`contact_messages`) and emailed to the band (marsprojectatl@gmail.com) through Resend, with Reply-To set to the sender so the band can just hit Reply. Either one succeeding counts as success.
- **CON-7** The sender gets a fixed auto-reply from the band Gmail ("Thanks for reaching out to MARS Project"). It never repeats anything the visitor typed, and it's sent only after the message is saved to the database. An auto-reply failure never fails the submission; the band's copy of the message says it failed and how to fix it.
- **CON-8** Spam protection without CAPTCHAs: a hidden honeypot field, a 3-second minimum fill time (both answered as if sent), at most 5 messages per sender per 10 minutes, and at most 50 auto-replies per day.
- **CON-9** A daily check (Vercel Cron) verifies Supabase, the Gmail login and the Resend key, and emails the band an alert through Resend when any fails (for example after a Gmail password change revokes the app password). The same read keeps the free Supabase project from pausing. A daily GitHub Actions health check is the backup alert.
- **CON-4** On mobile, the contact methods collapse into a single row of icon buttons so the form fits one screen.
- **CON-5** On desktop, the contact panel also shows social links ("Follow along").

### Footer
- **FOOT-1** A footer after Contact (not a full screen). Desktop: four columns:
  - **Brand:** logo, the blurb "Live band from Atlanta, GA. Resident band at BarSouth Buckhead." and a "Book the band" button (scrolls to Contact).
  - **Next show:** the soonest upcoming show in a bracketed card, or "No dates announced yet" with an Instagram link.
  - **Explore:** links to the four sections.
  - **Contact + Follow:** email and the social icons (no phone number).

  Below the columns, a bottom bar with the centered copyright `© {year} MARS PROJECT · ATLANTA, GA · 33.7490°N 84.3880°W` in Roboto Mono and "Back to top" at the right.
- **FOOT-2** Phones: logo and "Book the band" on one row, the blurb, then three collapsible rows (Next show, which previews e.g. "Jan 08 · Roswell" while closed; Explore; Contact). Then the social icons with "Top ↑", and the centered copyright without coordinates. An open row's title and its "+" turn vermilion, the "+" rotates into "×", and its content is indented.

## 5. Visual design

- **VIS-1** The look is **"mission control"**: spacecraft-panel details on near-black:
  - dark hairline panels with vermilion corner brackets that "lock on" when they scroll into view
  - buttons and icon boxes with clipped (chamfered) corners
  - small Roboto Mono technical text (coordinates, years, counts)
  - a faint grid, orbit lines and film grain as ambient graphics

  It replaced the earlier Apple "Liquid Glass" look in Dec 2026.
- **VIS-2** Brand colour: **logo vermilion `#C8270E`**, sampled from the red in the logo's lenses, on near-black `#050506`. Small red text uses the lighter `#E8452A` for contrast (AA).
- **VIS-3** Typography:
  - Headings, labels, buttons, dates and cities: **Unbounded**.
  - Body text: **Manrope**.
  - Small grey technical text: **Roboto Mono**.

  All three come from Google Fonts, and every size comes from the type scale in `tokens.css`.
- **VIS-4** Photo sections fade into the base colour at the top and bottom, so the seams between sections are invisible.
- **VIS-5** Plain sections have a slow, subtle ambient vermilion glow, a faint grid and slowly turning orbit lines.
- **VIS-6** Motion respects `prefers-reduced-motion`: every animation and transition finishes instantly (no movement, no ambient drift, no smooth scroll), and decoding labels show their text straight away.

### Animation

- **ANIM-1** Scroll reveals: content fades and slides in as it enters view and exits toward the scroll direction. Section titles wipe up, and panel corner brackets lock on.
- **ANIM-2** Small labels (eyebrows, panel titles, footer headings, the copyright) decode from random characters into their text once, the first time they're seen. Never body copy or dates.
- **ANIM-3** Home on load: the photo slowly zooms (Ken Burns), the logo comes into focus from a blur (on phones it fades and rises without the blur, which stutters there), then the button arrives, its brackets lock on, and it gives one glow pulse.
- **ANIM-4** Hover feedback: buttons get a light sweep and their arrow nudges; show rows get a highlight sweep and their date brackets expand; member tiles get a scan line; inputs get brackets while focused. The contact button shows a "transmitting" sweep while sending, and the confirmation decodes "TRANSMISSION COMPLETE" with a draining countdown bar.
- **ANIM-5** Ambient loops (photo zooms, glows, orbits) pause while their section is off-screen. Only `transform`, `opacity`, `clip-path` and `filter` are animated.
- **VIS-7** All design values come from the tokens in `src/styles/tokens.css`.

## 6. Quality requirements

- **Q-1 Platform:**
  - Node 24 LTS, the newest major Vercel offers (Vercel is the host)
  - every dependency at its latest version, unless a documented compatibility cap applies (TypeScript 6.0.x, see `AGENTS.md`)
- **Q-2 Security and deprecations:**
  - `npm audit` must report **0 vulnerabilities** at moderate severity or higher
  - a clean `npm ci` prints no deprecation warnings
- **Q-3 Gates:** CI (`.github/workflows/ci.yml`) must pass lint, tests, type-check + build, and audit on every push to `main` and every PR.
- **Q-4 Accessibility:**
  - every icon-only control has an `aria-label`
  - form fields have accessible names
  - the active nav item has `aria-current`
  - focus is visible
- **Q-5 Mobile:** form inputs are at least 16px so iOS doesn't zoom in on focus, and layouts use `svh` units so Safari's toolbar doesn't cause jumps.
- **Q-8 Slow connections (phones first):** on a phone at 1.6 Mbps the landing photo is fully in within ~2 s, and the first screen downloads ≈0.5 MB or less (measured 2026-12-15: 1.5 s, 503 KB, down from 6.3 s and 1.8 MB). Vercel Speed Insights reports real visitors' Core Web Vitals, so check its phone numbers after changes to the landing.
  - Something is on screen from the first paint: a blurred, inlined placeholder of the landing photo until the real one fades in. Never a blank box.
  - The landing photo and logo are preloaded at high priority. Every other section's photo is lazy and low priority.
  - Photos ship as WebP, sized for their slot: phones get their own portrait versions. Logos are palette PNGs, and the nav/footer use a 300px copy.
  - On phones, nothing animates a blur, and the photo grain (a blend over a zooming photo) is skipped.
- **Q-6 Tests:** pure logic (date filtering, phone formatting) has unit tests.
- **Q-7 Deploy:** every push to `main` deploys on Vercel. Local, CI and Vercel use the same Node major (see Q-1).

## 7. Out of scope (for now)

- CMS or remote data for shows and roster
- Merch store, mailing-list signup
- A full music player (the planned Music section links out to streaming services; see §8)
- Server-side anything

## 8. Planned: Music section (build after the original music drops)

The band is releasing original music soon. Build this section **once the first release is out** (or once there's a pre-save link worth promoting). Until then, don't add it.

- **MUS-1** A fifth section, **Music**, sits between Home and Shows: **Home → Music → Shows → About → Contact**. It gets a menu item (desktop and mobile) and a footer "Explore" link. This amends IA-1.
- **MUS-2** Each release shows cover art, title, type (single / EP / album), release date and links to the streaming services the band is on (e.g. Spotify, Apple Music, YouTube). The newest release is featured; older ones follow in a row or grid.
- **MUS-3** Before a release date, the featured card can run as a teaser: "Coming soon" or the date, plus a pre-save / follow link.
- **MUS-4** Playback happens on the streaming services (links, or at most an official embed). No self-hosted audio and no custom player.
- **MUS-5** Releases are static data in `src/data/`, like shows. Adding one means editing that file and redeploying.
- **MUS-6** Once the first release is out, the Home call-to-action can switch from "See shows" to "Listen".
- **MUS-7** It follows the site's visual system and fits one screen on the laptop and phone sizes in LAY-1.

Needs from the band before building: release title(s), cover art (at least 1500×1500), release date, streaming links.

## 9. Open items

- Image weight: since 2026-12-15 every photo ships as WebP (see Q-8): members 19–79 KB, Home 86 KB (phones) / 105 KB, About 35 / 104 KB, Shows 111 KB on phones. The desktop Shows photo (~530 KB) is still the heaviest file. `band-members.jpg` (2000px, ~460 KB) isn't shown, only kept as the source for the generated About planet. The hero photo is only 1448px wide, so it's soft on large screens; a ≥2400px photo from the band would fix that.
