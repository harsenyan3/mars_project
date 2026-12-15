# MARS Project site redesign: "mission control" visual system

_Design doc, 2026-12-14. Approved approach: A (restyle in place, CSS only), with a focus on animation._

## 1. Intent

The band is about to release original music and wants the site to work as a professional presentation card for fans, bookers and press. Today it feels like a custom experiment rather than a finished product. Hayk's specific complaints:

1. **General aesthetic** isn't professional.
2. **Inconsistency** across UI components, fonts and styling. (Recon: ~27 distinct font sizes in the CSS, no type scale, three typefaces used ad hoc.)
3. **Misalignment** of visual elements (logo, menu icon) between layouts.
4. **Crowded landing page**: the giant logo plus a see-through band photo is "cool but a lot".
5. **Footer looks unprofessional**; it should have "all the elements".

They also want custom graphics, effects and animations (animation is the stated focus), better image quality, a more standard look, and a site that works well on every device.

**Success looks like:** a site that reads as one coherent, deliberate system, with a distinctive space-themed identity tied to the logo, lively but tasteful motion, and no layout glitches from a 320px phone to a 1920px desktop.

## 2. Goals, non-goals, anti-goals

**Goals**
- One visual system (tokens, type scale, spacing grid, component set) used everywhere.
- The "mission control" look, in logo vermilion, applied to every section, the menu and the footer.
- A rich, coherent animation layer (section 6).
- Simplified Home (section 5.1).
- A full footer, collapsible on phones (section 5.6).
- Member photos resized, consistently cropped and graded.
- Verified layouts at all device sizes in section 7.

**Non-goals**
- New copy. The About text stays as it is except for removing the bleeped swear word ("Every f\*\*\*ing time" becomes "Every time"). A proper bio comes later with the Music section.
- The Music section. It's specified in `app_requirements.md` §8 and gets built after the originals drop.
- New photos. The band hasn't supplied any; this pass optimizes what exists.
- Any new runtime dependency (no animation library, no UI kit).

**Anti-goals** (a failure even if it technically works)
- Motion that makes the site feel slow, janky on mid-range phones, or noisy. Animation must feel premium, not gimmicky.
- A HUD theme so heavy it hurts legibility (dates, venues and the form must stay instantly readable).
- Losing anything the band explicitly wanted kept: the Shows photo (`shows-bg.jpg`), all five members visible on phone Home, the photo/plain section flow.
- Breaking `prefers-reduced-motion`, keyboard focus, or the accessibility rules in Q-4.

## 3. Constraints

- Stack is unchanged: React 19 + Vite + plain per-component CSS, tokens in `src/styles/tokens.css`. No CSS-in-JS, no Tailwind, no new npm packages.
- Fonts load via `<link>` in `index.html`, never CSS `@import` (`docs/Lessons.md`).
- One full screen per section stays (LAY-1/LAY-2), with gentle proximity scroll-snap.
- Q-2 holds: `npm audit` at 0, no deprecation warnings. CI (lint, test, build, audit) must stay green.
- Animate `transform`, `opacity`, `clip-path` and `filter` only (no layout-thrashing properties) and pause ambient loops when off-screen.
- `prefers-reduced-motion: reduce` turns off every movement except short opacity fades.
- Follow the repo's existing rules in `AGENTS.md` (no `forwardRef`, refs as props, the AnimatedSection singleton stays a singleton, etc.).
- Ship through PRs; never commit to `main`.

## 4. Approaches considered

| | Approach | Trade-off | Verdict |
|---|---|---|---|
| **A** | Restyle in place, CSS only: new tokens, rebuilt `ui/` primitives, each section restyled, new footer; motion via CSS plus the existing IntersectionObserver hook and a few tiny custom hooks | No new weight; the most elaborate choreography takes more hand-written code | **Chosen** |
| B | A plus an animation library (Motion) | Richer choreography for ~35 KB more JS and a dependency to maintain | Not now; can be added later if a specific effect needs it |
| C | Rebuild as a standard long-scroll page (drop one-screen sections) | Most "standard", most room on phones; undoes the snap layout and is a bigger rewrite | Rejected |

Hayk picked **A** and asked for a focus on animation.

## 5. Decided design (Hayk's decisions)

All of this was chosen in the visual mockups during brainstorming.

### 5.0 Visual system
- **Accent color: logo vermilion `#C8270E`**, sampled from the red inside the logo's lenses (raw ≈ `#B3190A`) and lifted for contrast on black. It replaces `#ef4444` everywhere. A lighter tint for hover/glow and a darker shade for pressed states are the builder's to derive. The vermilion must hold WCAG AA contrast for any text set in it (large-text AA at minimum; use the lighter tint for small red text if needed).
- **Fonts:**
  - **Unbounded** for headings, section titles, labels, menu items, dates, cities and buttons.
  - **Manrope** for body text, venues and form text.
  - **Roboto Mono** for all small grey "technical" text (coordinates, years under dates, copyright, small metadata). Hayk chose this after reviewing the footer mockups. The earlier mockups used JetBrains Mono as a placeholder; Roboto Mono supersedes it.
  - Rockybilly, Bebas Neue and Space Grotesk are removed, along with the cdnfonts.com link.
- **Style: "mission control"** (spacecraft-panel details):
  - **Buttons:** clipped corners (`clip-path` chamfer on two opposite corners) with a trailing arrow that nudges forward on hover. One primary (vermilion fill) and one outline variant, used everywhere.
  - **Panels/cards:** dark, hairline-bordered, with vermilion **corner brackets** (top-left and bottom-right). They replace the liquid-glass panels.
  - **Menu:** the active item is framed by vermilion brackets/bars. The phone menu icon is a two-line, offset "HUD" icon instead of three lines.
  - **Date badge:** month/day in Unbounded vermilion, year in Roboto Mono grey, inside a bracketed box.
  - **Small monospace details:** for example Atlanta's coordinates `33.7490°N · 84.3880°W`.

### 5.1 Home (mockup option C, "photo behind, logo on top")
- The band photo fills the screen as a dimmed backdrop (desktop `home-hero.jpg`, phone `home-hero-portrait.jpg` so all five members still show), with a darker vignette behind the center and a fade to `--bg` at the bottom.
- A medium logo (`logo-light.png`, ~30% of viewport width on desktop, wider on phones) is centered **in front** of the photo, not blended. This replaces the giant background logo plus 40%-opacity photo double exposure.
- **One button: "See Shows"** (primary, mission-control style) under the logo. It scrolls to Shows.
- No tagline. The screen-reader-only `<h1>` stays.
- **Navbar logo on Home** _(Claude's call)_: hidden while Home is the active section, so the centered logo is the only one on screen (as in the chosen mockup). It fades in once you scroll past Home. Its slot keeps its width, so the menu items and icon don't shift.
- Social icons can leave Home (they're in the footer and the mobile menu); the builder decides by what keeps Home uncluttered.

### 5.2 Shows, About, Contact
These get the visual system (5.0) and the animation layer (6); their information and behavior (SHOW-*, ABOUT-*, CON-*) don't change. In particular:
- **Shows:** keeps `shows-bg.jpg` dimmed. The list sits on a mission-control panel, and each row uses the date badge. The Jan 8, 2027 You42 Studios show is in the data.
- **About:** the story panel and member grid/carousel keep their layout and behavior (ABOUT-4, including the mobile looping carousel). The panel becomes a bracketed panel. The "heading straddles the card's top edge" idea (ABOUT-1) becomes a heading tab sitting on the panel's top edge, in the same spirit.
- **Contact:** methods and form keep their behavior and validation. Inputs and buttons use the new system. The plain background keeps its slow ambient red glow, now in vermilion.

### 5.6 Footer
**Desktop:** four columns over a hairline top border with a short vermilion accent segment:
1. **Brand:** logo (`logo-inverted.png`), the blurb "Live band from Atlanta, GA. Resident band at BarSouth Buckhead." and a primary **"Book the band"** button (scrolls to Contact). No "available for…" line.
2. **Explore:** Home, Shows, About, Contact (smooth-scroll links).
3. **Next show:** the soonest upcoming show in a bracketed card (date, city, venue). If there are no upcoming shows, show "No dates announced yet" and link to Instagram.
4. **Contact + Follow:** email and phone links, then Instagram / TikTok / Linktree as square, chamfered icon buttons.

Then a bottom bar: the copyright `© {year} MARS PROJECT · ATLANTA, GA · 33.7490°N 84.3880°W` **centered**, in Roboto Mono grey, with "Back to top ↑" at the right edge.

**Phone (collapsible):**
- **Always visible:** the logo and "Book the band" button on one row, the one-line blurb, then three **accordion rows**:
  - **Next Show:** shows a one-line preview such as "Jan 8 · Roswell" while closed.
  - **Explore**
  - **Contact**
- **Below the rows:** social icons and "Top ↑" on one row, then the centered copyright, shortened on phones to `© {year} MARS PROJECT · ATLANTA, GA` (no coordinates, as in the approved phone mockup).
- **Open state:** the row title and its "+" turn vermilion, the "+" rotates 45° into "×", content is indented under the title, and hairlines separate the rows.
- Rows are keyboard- and screen-reader-accessible (native `<details>/<summary>` or equivalent with `aria-expanded`).

The footer stays a slim strip after Contact, not a full screen.

## 6. Animation layer (the focus)

These are the builder's proposals (Claude's calls, made because Hayk handed over the how and asked for a focus on animation). All of it is CSS plus small hooks; durations, easings and exact choreography are the builder's to tune. Every item has a reduced-motion fallback (opacity only, or static).

**Global**
- **Motion tokens** in `tokens.css`: two or three durations (fast UI ~180ms, reveal ~600–800ms, ambient = seconds), the existing `--ease` (expo-out) plus a snappier ease, and a stagger step.
- **Staggered scroll reveals:** extend `AnimatedSection` (or a sibling) so children enter in sequence via a CSS `--i` index (fade + small rise or slide), keeping the existing direction-aware exits.
- **Bracket "lock-on":** panels' corner brackets draw in from the corners (scale/clip from 0) when the panel enters view, like a targeting reticle locking on. This is the signature effect, reused everywhere.
- **Scramble/decode text:** small labels and eyebrows (Roboto Mono or Unbounded caps) decode from random characters into the real text when they enter view. A tiny `useScrambleText` hook, run once per element. Use it sparingly, on labels only, never on body copy or dates.
- **Section indicator (desktop only):** a slim fixed HUD rail on the right edge showing `01 / 04` and the section name, with a vermilion progress tick that moves as you scroll. Hidden below 1024px.

**Menu**
- **Sliding active marker:** the vermilion bracket moves smoothly between items as the active section changes, measured from the items' positions.
- **Underline on hover:** grows from the left.
- **Phone menu:** the HUD icon morphs into an "×". The panel opens with a `clip-path` reveal from the top-right corner, and items stagger in.

**Home (on load)**
- The photo slowly zooms in (Ken Burns, ~20s, subtle).
- The logo fades in from slightly blurred and lowered to sharp and in place.
- The button arrives last, its brackets lock on, then a single gentle glow pulse.
- A scroll-hint chevron (on tall screens, as in HOME-2) bobs softly.

**Shows**
- Rows stagger in from the side as the list enters.
- **Row hover:** a hairline highlight sweeps across, the date-badge brackets expand, and the Tickets arrow nudges.
- The background keeps its slow zoom.

**About**
- The story panel's brackets lock on, then text fades in.
- **Member tiles:** on hover/focus a thin vermilion scan line sweeps the photo once, brackets lock onto the tile, and the photo goes from graded/desaturated to full color with a subtle zoom.
- The mobile carousel keeps its behavior, and the selected tile's brackets lock on when it becomes selected.

**Contact**
- Inputs get corner brackets that lock on when focused.
- **Submit button:** a "transmitting" state (an animated progress sweep inside the button) while sending.
- **SuccessFlash** becomes a "Message sent" HUD confirmation: brackets lock on, the text decodes in, then it fades out after ~2s (CON-3).
- The ambient glows drift slowly.

**Footer**
- The accordion opens and closes with a smooth height animation (`grid-template-rows: 0fr → 1fr`) and the "+" rotates.
- The bottom-bar coordinates decode in once.

**Ambient graphics** (custom, code-drawn, no image assets)
- A very faint technical grid / registration-mark layer on plain sections.
- Thin orbit-line SVG arcs that rotate very slowly behind Contact.
- Fine film grain over photo sections for a richer, less flat image (static or slow; it must not shimmer badly).
- All ambient loops pause when their section is off-screen (IntersectionObserver) and are off under reduced motion.

**Performance guardrails**
- No layout-affecting animations.
- `will-change` only during active transitions.
- No continuous JS animation loops; prefer CSS animations. Any requestAnimationFrame use is short-lived (the scramble effect).
- Lighthouse performance on mobile should not drop versus today. Measure before and after.

## 7. Devices

Verify every section at:
- **Phones:** 320×568, 375×667, 390×844, 430×932, and 844×390 landscape.
- **Tablets:** 768×1024 and 1024×768.
- **Laptops and desktop:** 1280×720, 1440×800 and 1920×1080.

At each: LAY-1 (one screen per section, nothing clipped; short screens may grow), LAY-4 (no horizontal scroll), the logo and menu icon aligned to the same gutter and vertical center in every layout, and touch targets ≥ 44px. Update LAY-1 in `app_requirements.md` to list the tablet sizes.

## 8. Photos

- **Member photos** (`src/assets/images/band/`, now 0.6–3.9 MB each): resize to ~800px on the long edge, crop all to the same aspect ratio as the tile, apply one consistent grade (contrast, warmth, black point) so they read as a set, and target ≤ 150 KB each. The default state is desaturated or graded, with full color on hover/selection, as today.
- **`band-members.jpg`** (About background, 4032px, 1.9 MB): resize to ~2000px wide, ≤ 400 KB.
- **`home-hero.jpg`** (1448px) can't be made sharper, only kept well-compressed. Note in the summary that a higher-resolution photo from the band (≥ 2400px wide) would help large screens.
- `unused-mars-member.jpg` and `logo.png` (unused) can be deleted.
- The format (WebP vs JPEG) and the tool are the builder's call; use Vite's normal static imports.

## 9. Docs to update in the same change

- **`docs/app_requirements.md`:**
  - VIS-1 (Liquid Glass becomes mission control), VIS-2 (vermilion), VIS-3 (fonts), VIS-5 (glow color).
  - HOME-1 (new Home), NAV-2/NAV-4 (active bracket, HUD icon), ABOUT-1 (heading tab), FOOT-1 (full footer, collapsible on phones).
  - LAY-1 (tablet sizes), plus new **ANIM-\*** requirements summarizing section 6 and the reduced-motion rule.
- **`AGENTS.md`:** Stack/Styling sections (fonts, tokens, components renamed, e.g. `GlassPanel` becomes `Panel`), structure tree, image weights.
- **`docs/Lessons.md`:** any non-obvious gotcha hit while building. The Rockybilly entries become historical; mark them as such rather than deleting them.
- **`docs/Sources.md`:** the new fonts (Google Fonts) and the removal of cdnfonts.

## 10. Visual reference and sequencing

- **Mockups** _(Claude's call)_: the mockups Hayk picked from are local-only at `.superpowers/brainstorm/15273-1797297229/content/`: `landing-v3.html` (option C), `components.html` (vermilion plus the mission-control set), `footer.html` (desktop) and `footer-mobile.html` (phone accordion). Where this doc is silent, use them as the starting point for proportions (bracket size, chamfer depth, footer layout), not as pixel specs. Where they disagree with this doc, the doc wins (e.g. Roboto Mono, no "available for" line, centered copyright).
- **Sequencing** _(Claude's call)_: a docs-only PR goes first, containing this spec and the Music requirement (`app_requirements.md` §8, currently on `docs/music-section-requirement`). The redesign PRs then branch from the updated `main`, and each one updates the requirement IDs it touches, so edits to `app_requirements.md` don't conflict. Add `docs/superpowers/` to the docs table in `AGENTS.md`.

## 11. Left to the builder

- Exact type scale, spacing values, durations and easings (within section 6's guardrails).
- Component names and file structure inside `components/ui/`.
- Whether the bracket and chamfer shapes are pseudo-elements, inline SVG or `clip-path`.
- How the scramble hook and the sliding nav marker are implemented.
- Image format and processing tool.
- Whether Home keeps social icons.
- Splitting the work into several PRs (suggested: (1) tokens, fonts and primitives; (2) Home, menu and footer; (3) Shows, About, Contact and photos; (4) ambient graphics and polish). Each PR keeps CI green and the site shippable.
- Tests for new pure logic (e.g. the next-show selector for the footer, the scramble hook's final output) per Q-6.
