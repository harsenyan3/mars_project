# Lessons Learned

Non-obvious things that cost time, so they don't cost it twice. **Add new entries at the top.**

Each entry follows this format:

> ### YYYY-MM-DD — Short title
> **What happened:** …
> **Rule:** …

---

### 2026-12-15 — Scroll snap made phone scrolling bumpy
**What happened:** On phones, scrolling into "Who are we?" (About) and between sections felt bumpy. About is 801–810px tall on a 664–667px screen (iPhone SE, or any iPhone with Safari's toolbars showing, since sections use `100svh`), Contact 723px. `scroll-snap-type: y proximity` kept pulling the page back to those sections' tops mid-scroll, and nudged it onto every section edge when a fling ended nearby.
**Rule:** No scroll snapping on phones and touch tablets (`(max-width: 768px), (pointer: coarse)` turns it off in `global.css`). Snap only where every section fits one screen; a section that can outgrow the screen makes proximity snap fight the reader. Even proximity snap stops a fast flick at the next section, so momentum scrolling only works without it. Also avoid inner scrolling boxes on touch screens: iPhones don't hand a flick's leftover momentum from an inner box to the page (the Shows list grows on touch screens for that reason).

### 2026-12-15 — On a slow phone the landing photo arrived last, so it looked like a blank box
**What happened:** At 1.6 Mbps the Home photo finished at 6.3 s; at 0.5 Mbps it hadn't arrived after 15 s. In a client-rendered app the browser doesn't learn about any image until the script has run, and then every section's photo (1.8 MB in total, the Shows photo alone 0.9 MB) started at once and split the connection. Moving the phone photo with `object-position` also did nothing, because a portrait photo that fills the screen's height has no vertical slack.
**Rule:** Preload the above-the-fold images in `index.html` (one per breakpoint, via `media`), mark every other photo lazy + low priority, ship WebP sized per breakpoint, and show an inlined blurred placeholder. Measure with `Network.emulateNetworkConditions` on an emulated phone before and after (scripts like the ones used here: load timeline + screenshots at 1/3/5 s). To move a photo that already fills one dimension, shift it (`top`) and hide the gap under a fade; scaling it crops the sides.

### 2026-12-15 — PR previews ignored env vars that were set for Production only
**What happened:** `/api/health` on the PR #9 preview kept answering 401 with the right secret. Every variable had been added with only **Production** ticked, so the preview build had none of them. Two more snags: redeploying from Vercel's Deployments list picked a build of `main` (no `api/` yet → 404), and a deployment keeps the values it was built with, so changing a variable did nothing until the branch was rebuilt. The health check's 401 looks the same whether the secret is wrong or missing.
**Rule:** Tick **Production and Preview** for every variable. After changing one, rebuild the branch (push a commit, or redeploy the build whose commit matches the branch head) and test on the branch's stable `…-git-<branch>-…vercel.app` link, not a per-build URL.

### 2026-12-14 — The contact form died silently when Google revoked EmailJS's Gmail access
**What happened:** Every message failed with a generic alert. EmailJS's real error only showed when called from the site's own origin: a request with the real service and user IDs but a *fake* template ID answered "template not found" (so the account and service were fine, and nothing was sent), and one labelled real send answered `412 Gmail_API: Invalid grant. Please reconnect your Gmail account`. Nobody knew until a band member tried the form.
**Rule:** Anything that sends mail through a personal Gmail can lose its grant without warning. The contact backend now keeps a database copy, reports auto-reply failures in the band's copy of each message, and checks the Gmail login daily with an alert sent through a different provider (Resend). Diagnose third-party send failures by reading the provider's response body, not the UI's generic message.

### 2026-12-14 — Vercel functions need `.js` on every relative import
**What happened:** With `"type": "module"`, Vercel compiles each file in `api/` separately and runs it as a native ES module, where `import './_lib/mail'` fails with `ERR_MODULE_NOT_FOUND`. Vitest and `tsc` (bundler resolution) resolve extensionless imports, so tests and CI were green while every function would have crashed. Caught in review, then reproduced by compiling `api/` with `tsc` and importing it in plain Node.
**Rule:** Write relative imports in `api/` and the `src/` files it shares as `./x.js` (TS maps them to `x.ts`). `api/_tests/esmImports.test.ts` fails the build on a missing extension.

### 2026-12-14 — Supabase secret keys go in `apikey`, not `Authorization`
**What happened:** Supabase's newer `sb_secret_…` keys aren't JWTs; anything that verifies `Authorization: Bearer <key>` as a JWT rejects them. Supabase's docs say to send them on `apikey` only.
**Rule:** `api/_lib/supabase.ts` always sends `apikey`, and adds `Authorization: Bearer` only for a legacy service-role key (a JWT, starting `eyJ`).

### 2026-12-14 — Classes added from JS vanish when React re-renders
**What happened:** The Home cursor effect added `is-interactive` to the `<section>` with `classList.add`. `Section` re-renders when its `is-live` state flips, React rewrote `className`, and the class (with the darker photo and parallax) silently disappeared.
**Rule:** Never `classList.add` on an element React renders a `className` for. Use a `data-*` attribute (React leaves unmanaged attributes alone) or put the class in the JSX. Inline CSS variables via `style.setProperty` are safe only on elements without a React `style` prop.

### 2026-12-14 — `clip-path` clips focus outlines (chamfered buttons)
**What happened:** The mission-control buttons cut their corners with `clip-path`. That also clips `outline`, so keyboard focus became invisible.
**Rule:** On anything with `clip-path`, draw focus *inside* the shape: `box-shadow: inset 0 0 0 2px …` (see `Button.css`), or recolor the element. Check focus with Tab after adding a clipped shape.

### 2026-12-14 — Screenshot checks need the intro animations finished
**What happened:** Section labels decode and titles wipe in when scrolled into view, so screenshots taken right after `scrollIntoView()` caught half-scrambled text.
**Rule:** When verifying layout over CDP, wait ~1.8 s after scrolling (and ~3 s after load for Home's intro) before capturing. The script used for the Dec 2026 redesign drove Chrome over `--remote-debugging-port` with Node 24's built-in `WebSocket`, so no Playwright install was needed.

### 2026-10-28 — Rockybilly's swashes overflow their glyph box _(historical: Rockybilly was removed in Dec 2026)_
**What happened:** Headings set in Rockybilly with a normal `line-height` (~1.1) overlapped the small label above them and the text below. The font's swashes reach about 1em above and below the baseline.
**Rule:** Keep `.section-title` at `line-height: 1.8`, and don't put small labels ("eyebrows") right above or below a Rockybilly heading. Size headings with `clamp()`, at most ~2.75rem.

### 2026-10-28 — Remote fonts via CSS `@import` break once Vite bundles CSS
**What happened:** CSS only honours `@import` at the very top of a stylesheet. Vite concatenates every component's CSS into one file, so an `@import` in any file but the first is silently dropped.
**Rule:** Load web fonts with `<link>` tags in `index.html` (with `preconnect`), never with CSS `@import`.

### 2026-10-28 — Fixed overlays inside a `Section` get trapped
**What happened:** `Section` uses `isolation: isolate` and `overflow: hidden`, which creates a stacking context. A `position: fixed` overlay rendered inside it, like `SuccessFlash`, would sit under the navbar no matter its `z-index`.
**Rule:** Render full-screen overlays as siblings of `<Section>` (see `Contact.tsx`), not as its children.

### 2026-10-28 — `overflow-x: auto` quietly makes a vertical scroller too
**What happened:** On phones, an up/down swipe on the About member carousel nudged the cards vertically instead of scrolling the page. CSS computes `overflow-y` to `auto` whenever `overflow-x` isn't `visible`. `AnimatedSection` parks off-screen tiles 45px above or below (an inline `translateY`), and that overflowed the row, so the row became a few-pixel vertical scroller.
**Rule:** Any horizontal scroller needs an explicit `overflow-y: hidden`. Don't put `AnimatedSection`'s vertical slide inside one: neutralize it (`.member-grid-anim { transform: none !important }` on mobile) or use `direction="fade"`. Verify by checking `scrollHeight - clientHeight === 0` on the scroller after scrolling the page both ways.

### 2026-10-28 — Check the branch right before every commit and push
**What happened:** Mid-session, the PR branch was merged and the working copy was switched to `main` and pulled (from the IDE). The uncommitted changes carried over silently. They were committed and `git push`ed straight to `origin/main` when they were meant for a PR. Fixing it meant moving the commits to a new branch and rolling `main` back with a force-push.
**Rule:** Run `git branch --show-current` (and `git status -sb`) in the same command as `git commit`/`git push`, every time, and don't trust the branch from earlier in the session. Never commit to `main` directly; this repo goes through PRs. If it does happen, push the commits to a branch *first*, then reset `main` with `git push --force-with-lease=main:<sha-you-pushed>`, so it aborts if anyone else pushed in between.

### 2026-10-28 — Don't remove existing visuals to satisfy a pattern
**What happened:** To get the strict photo/plain alternation the redesign asked for, the Shows background photo was dropped. The band liked that photo and asked for it back.
**Rule:** When a new design rule conflicts with something already on the site (a photo, a section, an effect), keep the existing thing and ask, rather than quietly removing it. Mention the trade-off in the summary.

### 2026-10-28 — Rockybilly's visual middle isn't the line box's middle _(historical)_
**What happened:** To make the About heading straddle the card edge, the first try pulled it up by half its 1.8em line box (`-0.9em`). The edge ended up cutting the lettering about 70% of the way down, which looked accidental.
**Rule:** The glyphs ride high in their line box, so measure; don't compute. `margin-top: -0.45em` centres the lettering on an edge. Check with a screenshot at desktop and mobile sizes.

### 2026-10-28 — Vercel deploys failed after the Node 26 upgrade
**What happened:** `package.json` had `"engines": { "node": ">=26" }`. Vercel only offers Node 24.x and 22.x, and `engines.node` overrides the dashboard setting. No available version matched, so every deploy failed.
**Rule:** The Node version is capped by the **host**, not by the newest LTS. Before bumping Node, check [Vercel's supported versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions). Use an exact major in `engines` (`"24.x"`), not an open range, and keep `.nvmrc`, `@types/node` and CI on the same major.

### 2026-10-28 — Node 20 is EOL and the test stack drops it
**What happened:** `jsdom@30` and `vitest@5` declare engines that exclude Node 20. `npm install` still "works" but tests can break.
**Rule:** Use the Node in `.nvmrc` (24; see the Vercel entry above for why not 26). In non-interactive shells npm may not be on PATH; use `~/.nvm/versions/node/v24.*/bin`.

### 2026-10-28 — `npm outdated` can lie (stale cache)
**What happened:** `npm outdated` reported older "Latest" versions (jsdom 29, vitest 4) than the registry actually had (jsdom 30.1.3, vitest 5.0.5).
**Rule:** Before an upgrade pass, confirm the real latest with `npm view <pkg> version --prefer-online`.

### 2026-10-28 — "Latest" isn't always installable: check peer ranges
**What happened:** TypeScript 7.0.2 was out, but `typescript-eslint` declares `typescript >=4.8.4 <6.1.0`.
**Rule:** Check `npm view <pkg> peerDependencies` for the tools that wrap a package before bumping its major version. TS is pinned to `6.0.3` until typescript-eslint supports 7.

### 2026-10-28 — jest-dom 7 needs its Vitest entry point
**What happened:** After upgrading to jest-dom 7, `toBeInTheDocument` stopped type-checking.
**Rule:** The test setup imports `@testing-library/jest-dom/vitest`, and `tsconfig.json` `types` includes `"@testing-library/jest-dom"`.

### 2026-10-28 — npm 11 warns about install scripts (`fsevents`)
**What happened:** A clean install printed "install scripts not yet covered by allowScripts" for `fsevents`, Vite's macOS watcher.
**Rule:** fsevents ships a prebuilt binary, so its implicit `node-gyp rebuild` is unnecessary. It's denied via `"allowScripts": { "fsevents": false }`. Review any new entries with `npm install-scripts ls` rather than blanket-approving them.

### 2026-10-28 — Verifying layout with headless Chrome: `#hash` URLs don't scroll
**What happened:** Screenshotting `http://localhost:4173/#shows` always showed Home. The browser jumps to the anchor before React has rendered the section.
**Rule:** Drive Chrome over the DevTools protocol instead: load the page, run `element.scrollIntoView()`, wait, then capture. Measure `section.offsetHeight` against `innerHeight` to confirm the one-screen requirement (LAY-1).

### 2026-10-28 — Logo transparency matters for generated assets _(Dec 2026: `sips --cropToHeightWidth H W --cropOffset Y X` in one call did honor the offset for the member-photo crops; still check the output)_
**What happened:** Icons cropped from `logo.png` came out nearly blank on black, because its outlines are black on transparency. Also, `sips --cropOffset` was ignored and the crop came from the centre.
**Rule:** Use `logo-inverted.png` (red outlines) for anything on a dark background. Use Pillow (`python3 -I`) for precise crops.

### 2026-08-27 — Secrets in git history
**What happened:** A GitHub token (`src/token.txt`) was committed. Deleting the file doesn't remove it from history.
**Rule:** Revoke leaked tokens at the provider. `.gitignore` blocks `*.token` and `token.txt`. EmailJS IDs are public by design and don't count as secrets.
