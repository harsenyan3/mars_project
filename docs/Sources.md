# Sources & References

External material the project relies on or was shaped by. Add an entry when you add a dependency or service, or when you act on an outside reference.

## Design references

| Reference | Used for |
|---|---|
| Three tour-page screenshots shared by the band (2026-10-28), one of them The Gringos' site | Shows section layout: dated rows, city + venue, a right-aligned tickets button, hairline dividers (SHOW-1) |
| Apple "Liquid Glass" design language (WWDC 2025) — [HIG: Materials](https://developer.apple.com/design/human-interface-guidelines/materials) | Glass panels, blur/saturation, highlights, fluid motion (VIS-1 until Dec 2026; superseded) |
| Spacecraft / mission-control HUD interfaces (general genre, no single source); mockups in `docs/superpowers/specs/2026-12-14-site-redesign-design.md` | Corner brackets, chamfered buttons, mono coordinates, decode-text labels (VIS-1, ANIM-*) |

## Runtime services

| Service | Notes |
|---|---|
| [Resend](https://resend.com/docs/api-reference/emails/send-email) — REST `POST /emails`, `GET /domains` | Band notifications and alert emails. `onboarding@resend.dev` only delivers to the account's own address ([403 note](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)); free plan 100/day, 3,000/month ([quotas](https://resend.com/docs/knowledge-base/account-quotas-and-limits)). |
| [Supabase](https://supabase.com/docs/guides/api) — PostgREST | `contact_messages` storage. Secret keys go in `apikey` ([API keys](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys)); free projects pause after ~7 days idle ([pausing](https://supabase.com/docs/guides/platform/free-project-pausing)). |
| Gmail SMTP with an [app password](https://support.google.com/accounts/answer/185833) | Auto-replies from marsprojectatl@gmail.com. Revoked whenever the account password changes. |
| [Vercel Web Analytics](https://vercel.com/docs/analytics/quickstart) — `@vercel/analytics`, `<Analytics />` from `@vercel/analytics/react` in `App.tsx` (Dec 2026) | Page views and visitors, cookieless, no consent banner needed. Collects only on the deployed site, and only once Analytics is enabled in the Vercel dashboard (Analytics → project → Enable; takes effect from the next deployment). |
| [Vercel Speed Insights](https://vercel.com/docs/speed-insights/quickstart) — `@vercel/speed-insights`, `<SpeedInsights />` from `@vercel/speed-insights/react` in `App.tsx` (Dec 2026) | Core Web Vitals from real visitors (LCP, INP, CLS, FCP, TTFB). Collects only on the deployed site; no dashboard switch, the deployed component turns it on. Free on Hobby up to 10,000 events per 30 days. |
| ~~EmailJS~~ | Contact form delivery until Dec 2026; removed after Google revoked its Gmail grant (`412 Gmail_API: Invalid grant`). |
| [Google Fonts](https://fonts.google.com/) — [Unbounded](https://fonts.google.com/specimen/Unbounded), [Manrope](https://fonts.google.com/specimen/Manrope), [Roboto Mono](https://fonts.google.com/specimen/Roboto+Mono) | Display, body and technical-text fonts, one `<link>` in `index.html`. (Rockybilly from cdnfonts.com, Bebas Neue and Space Grotesk were removed in the Dec 2026 redesign.) |

## Tooling & libraries

| Package | Docs |
|---|---|
| Node.js 24 LTS | [Release schedule](https://nodejs.org/en/about/previous-releases) |
| Vercel | [Supported Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [vercel.json reference](https://vercel.com/docs/project-configuration), [Functions (Node.js runtime)](https://vercel.com/docs/functions/runtimes/node-js), [Cron jobs](https://vercel.com/docs/cron-jobs) |
| nodemailer 10 | [nodemailer.com](https://nodemailer.com/) — SMTP transport, `verify()` |
| React 19 | [react.dev](https://react.dev/) — [ref as a prop](https://react.dev/blog/2024/12/05/react-19#ref-as-a-prop) (why there's no `forwardRef`) |
| Vite 8 | [vite.dev](https://vite.dev/) |
| Vitest 5 | [vitest.dev](https://vitest.dev/) |
| Testing Library | [React](https://testing-library.com/docs/react-testing-library/intro/), [jest-dom (Vitest setup)](https://github.com/testing-library/jest-dom#with-vitest) |
| TypeScript 6.0 | [typescriptlang.org](https://www.typescriptlang.org/) |
| ESLint 10 flat config | [`defineConfig`](https://eslint.org/docs/latest/use/configure/configuration-files#configuration-file) |
| typescript-eslint | [Why `tseslint.config()` is deprecated](https://typescript-eslint.io/packages/typescript-eslint/#config-deprecated) |
| eslint-plugin-react-hooks | [Rules](https://react.dev/reference/eslint-plugin-react-hooks) |
| lucide-react 1.x | [lucide.dev](https://lucide.dev/) (no brand icons in v1; Instagram/TikTok are custom SVGs) |
| GitHub Actions | [actions/checkout](https://github.com/actions/checkout), [actions/setup-node](https://github.com/actions/setup-node) (both v7) |

## Security advisories resolved (2026-12-15 `npm audit fix`)

Dev-only (lint tooling), lockfile bump alone: semver 6.3.1 → 6.3.2 (via eslint-plugin-react-hooks → @babel/core). Flagged by CI's audit job on PR #17, a docs-only change.

| Package | Advisories |
|---|---|
| semver 6.0.0 – 6.3.1 (via @babel/core), moderate | [GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6) |

## Security advisories resolved (2026-12-14 `npm audit fix`)

All dev-only (lint tooling), fixed by lockfile bumps alone: eslint 10.13.0 → 10.17.0, typescript-eslint 8.72.1 → 8.76.0, cross-spawn 7.0.6 → 7.1.2, minimatch 10.2.6 → 11.0.13.

| Package | Advisories |
|---|---|
| cross-spawn 7.0.0 – 7.1.0 (via eslint), critical | [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh), [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f) |
| minimatch 7.0.0 – 11.0.7 (via eslint, @eslint/config-array, @typescript-eslint/typescript-estree) | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) |

## Security advisories resolved (2026-10-28 upgrade)

| Package | Advisories |
|---|---|
| vite ≤ 8.2.2 | [GHSA-9jrq-w75r-8gcw](https://github.com/advisories/GHSA-9jrq-w75r-8gcw), [GHSA-rq7h-c2jc-7f22](https://github.com/advisories/GHSA-rq7h-c2jc-7f22), [GHSA-vfpm-58rq-9qcg](https://github.com/advisories/GHSA-vfpm-58rq-9qcg) |
| launch-editor (via vite) | [GHSA-698v-4r3x-3vcv](https://github.com/advisories/GHSA-698v-4r3x-3vcv), [GHSA-r825-w8mm-5pxw](https://github.com/advisories/GHSA-r825-w8mm-5pxw), [GHSA-587h-7wmj-h5pm](https://github.com/advisories/GHSA-587h-7wmj-h5pm) |
| undici (via jsdom 30.0.1) | [GHSA-xjj6-f33q-929c](https://github.com/advisories/GHSA-xjj6-f33q-929c), [GHSA-4w7w-5xrc-9h26](https://github.com/advisories/GHSA-4w7w-5xrc-9h26), [GHSA-2m5v-pch6-74hx](https://github.com/advisories/GHSA-2m5v-pch6-74hx), [GHSA-qrxm-fqhp-jwvm](https://github.com/advisories/GHSA-qrxm-fqhp-jwvm), [GHSA-9fm3-97px-rjf6](https://github.com/advisories/GHSA-9fm3-97px-rjf6), [GHSA-55wc-3pg8-jfw6](https://github.com/advisories/GHSA-55wc-3pg8-jfw6) |
| zod < 4.6.6 (via eslint-plugin-react-hooks) | [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) |

## Band links

- Instagram: https://instagram.com/marsprojectatl
- TikTok: https://tiktok.com/@marsprojectatl
- Linktree: https://linktr.ee/marsprojectatl
