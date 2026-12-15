# Contact form backend — design

Date: 2026-12-14 · Branch: `feat/contact-backend` · Size: project

## Why

The Contact form fails for every visitor. It posts from the browser to EmailJS, which sends
through the band's Gmail. On 2026-12-14 EmailJS answered `412 Gmail_API: Invalid grant. Please
reconnect your Gmail account`: Google revoked EmailJS's access. Nobody knew until a band member
tried the form, and every message sent in the meantime was lost.

The band wants a form that works reliably, with a real backend:

- every message lands in the band inbox and is saved to a database
- the sender gets an automatic "we got it" reply
- if the Gmail-based auto-reply breaks again (for example because someone changed the Gmail
  password), the band hears about it without having to notice

## Goals

1. A server endpoint, `POST /api/contact`, deployed with the site on Vercel.
2. Each accepted message is:
   - saved to a Supabase table
   - emailed to the band with Resend, with Reply-To set to the sender
   - answered with a fixed auto-reply from the band Gmail, over SMTP with an app password
3. Spam protection with no CAPTCHA: a honeypot, a minimum fill time, a per-sender rate limit
   shared across instances (through Supabase), and a daily cap on auto-replies.
4. A daily Vercel cron job that:
   - keeps the free Supabase project from pausing
   - checks that the Gmail login and the other services still work
   - emails the band an alert through Resend when something is broken
5. A scheduled GitHub Actions health check that turns red and triggers GitHub's failure email when
   the same checks fail. This is the backup alert path.
6. Clear success and failure states in the form, in the mission-control style, instead of `alert()`.
   EmailJS is removed.

## Non-goals

- A custom domain. Replies come from marsprojectatl@gmail.com, and Resend uses its shared
  `onboarding@resend.dev` sender.
- An admin page on the site. The band reads messages in the Supabase dashboard's table editor.
- Automatic deletion of old messages. The band can delete rows in the dashboard.
- Changing the form's fields. Name, email, phone and message stay, and all stay required.

## Anti-goals

- No secrets in the client bundle or the repo. Keys live in Vercel environment variables (and
  one shared secret in GitHub Actions secrets).
- The band's form must never become a spam cannon. The auto-reply never repeats anything the
  visitor typed, not even their name, and auto-replies are capped per day.
- The visitor never sees "Message sent" when the message was neither saved nor delivered to the
  band.
- No CAPTCHA puzzles for fans.

## Approaches considered

**Delivery**

1. Keep EmailJS and reconnect Gmail. Fragile, and messages are lost silently. Rejected.
2. **Vercel function + Resend.** Chosen.
3. Option 2 plus a database copy. **Chosen as an addition**, with Supabase.

**Database**

- Local Postgres. The live backend runs on Vercel and can't reach a laptop; it's fine for dev
  only. Rejected for production.
- Neon (free; it sleeps instead of pausing). Considered.
- Own VPS (~$5/mo plus upkeep). Rejected.
- **Supabase free plan with a daily keep-alive job.** Chosen by the band.

**Auto-reply sender**

- A domain verified in Resend ($10–15/yr; most professional). Considered.
- **Band Gmail with an app password over SMTP.** Free, no domain needed. Chosen by the band. The
  weakness: Google revokes app passwords when the account password changes. That's why the alerts
  exist.

## Design

### Request flow: `POST /api/contact`

1. **Shape.**
   - Only `POST` with a JSON body. Anything else gets `405`.
   - Body: `{ name, email, phone, message, company, elapsedMs }`.
2. **Validate on the server.** Every field is required and trimmed.
   - The email must match the client's pattern.
   - The phone must have 10 digits.
   - Length caps: name 100, email 200, message 5,000.

   Failure gets `400 { error }` with a field-specific message.
3. **Spam: answer `200 { ok: true }` without saving or sending anything.**
   - `company` is non-empty. It's a hidden honeypot field that only bots fill in.
   - `elapsedMs` is under 3,000 (submitted too fast).
4. **Rate limit.** `ipHash = sha256(clientIp + IP_HASH_SALT)`, where the client IP is the first
   entry of `x-forwarded-for`. Raw IPs are never stored.
   - If Supabase reports 5 or more rows with this `ip_hash` in the last 10 minutes, answer `429`
     with a friendly message.
   - If Supabase can't be reached, fall back to an in-memory limiter with the same numbers, per
     function instance.
5. **Save.** Insert a row (schema below). If the insert fails, log the error and carry on.
6. **Auto-reply.** Send only if fewer than 50 rows have `auto_replied = true` today (UTC).
   - Send the fixed auto-reply to the visitor through Gmail SMTP (`smtp.gmail.com:465`,
     `GMAIL_USER` + `GMAIL_APP_PASSWORD`, via `nodemailer`).
   - Record success or failure, and the failure reason.
7. **Notify the band** through Resend (REST API with `fetch`):
   - `from`: `MARS Project website <onboarding@resend.dev>`
   - `to`: `CONTACT_TO_EMAIL`
   - `reply_to`: the visitor's email
   - `subject`: `Website message from <name>`, with CR and LF removed from the name
   - a plain-text body: name, email, phone, message, then an `Auto-reply:` line. That line says
     `sent`, `skipped (daily cap)`, or `FAILED: <reason>` plus a one-line fix, for example "Gmail
     rejected the login. The app password was probably revoked by a password change. Make a new
     one and update GMAIL_APP_PASSWORD in Vercel."
8. **Update the row** with `notified`, `auto_replied` and `error`. This is best-effort.
9. **Respond.**
   - `200 { ok: true }` if the row was saved **or** the band was notified.
   - Otherwise `502 { error }`, and the client shows the fallback-email message.
   - An auto-reply failure alone never fails the request.

Both emails are plain text only, so there's no HTML injection. The auto-reply is roughly:

```
Subject: Thanks for reaching out to MARS Project

Hey! Thanks for your message, it reached us and we'll get back to you soon.
— MARS Project
Instagram: @marsprojectatl · Shows: https://marsprojectwebsitev10.vercel.app/#shows
```

The final wording is the band's. Take the handle and URL from `src/data/socials.ts` and the
site's address, not hard-coded twice.

### Data: Supabase table `contact_messages`

The SQL lives in the repo at `supabase/migrations/20261214000000_contact_messages.sql`. The band
runs it once in the Supabase SQL editor.

| column | type | notes |
|---|---|---|
| `id` | `uuid` | primary key, default `gen_random_uuid()` |
| `created_at` | `timestamptz` | default `now()`; indexed together with `ip_hash` |
| `name`, `email`, `phone`, `message` | `text` | not null |
| `ip_hash` | `text` | not null |
| `notified` | `boolean` | default `false` |
| `auto_replied` | `boolean` | default `false` |
| `error` | `text` | null; the last failure summary |

Row Level Security is on, with **no policies**. Only the server's secret key can read or write the
table; the public anon key can't touch it.

The server talks to Supabase's REST API (PostgREST) with `fetch` and the secret key in the
`apikey` and `Authorization` headers. Using `@supabase/supabase-js` instead is acceptable; it's
the builder's call.

### Checks and alerts

A shared module, `api/_lib/checks.ts`, runs three checks. Each returns `{ ok, detail }`.

- **Supabase:** `select id from contact_messages limit 1`. This also counts as activity, which
  keeps the free project from pausing.
- **Gmail:** nodemailer `transporter.verify()`. It connects and logs in over SMTP without sending
  anything.
- **Resend:** `GET https://api.resend.com/domains`. A `200` means the key is valid. This needs a
  **full-access** Resend key, not "sending access". My call: the key is server-only and the
  account exists only for this site, and without it a broken Resend key couldn't be detected
  without sending mail.

**Daily Vercel cron: `GET /api/cron/daily`.**

- `vercel.json` gets `"crons": [{ "path": "/api/cron/daily", "schedule": "0 14 * * *" }]`. Vercel's
  free plan allows one run a day, at an imprecise time within that hour.
- It rejects requests without `Authorization: Bearer ${CRON_SECRET}`. Vercel sends that header
  automatically once `CRON_SECRET` is set.
- It runs all checks. If any fail, it emails an alert through Resend to `CONTACT_TO_EMAIL`:
  - subject: `⚠ Website contact form problem`
  - body: one line per failed check, with what it means and how to fix it
- It then returns `500`, so the failure also shows in Vercel's logs. All checks passing gives
  `200` and no email.
- If Resend itself is the thing that's broken, this alert can't arrive. That case is what the
  GitHub check below covers.

**Backup: GitHub Actions health check.**

- `GET /api/health` runs the same checks, sends no email, and returns `200` or `503` with
  `{ supabase, gmail, resend }`. It requires `Authorization: Bearer ${HEALTH_CHECK_SECRET}`.
- A new workflow, `.github/workflows/health.yml`, runs daily at 15:00 UTC and on manual
  dispatch. It `curl -fsS`es the production URL with the secret from the repo's Actions secrets.
  A non-200 fails the run, and GitHub emails the person who last edited the workflow's schedule.
- Caveat: the repo is public, and GitHub disables scheduled workflows in public repos after 60
  days without repo activity. That's why the Vercel cron is the main alert path and this one is
  the backup.

### Client

- `services/sendContactEmail.ts` (renamed `sendContactMessage.ts`) posts to `/api/contact`. On a
  non-2xx response it throws with the server's `error` text.
- `useContactForm`:
  - records the time the form first rendered and sends `elapsedMs`
  - sends the honeypot value
  - replaces `alert()` with an `error` string, cleared when a field changes or a new submit starts
- `ContactForm`:
  - shows `error` as an inline status line above the submit button, in mono vermilion, with
    `role="alert"`
  - adds a honeypot input named `company`: visually hidden, `aria-hidden`, `tabIndex={-1}`,
    `autoComplete="off"`
- `config/emailjs.ts` is deleted. SuccessFlash is unchanged.

### Code layout

- `api/contact.ts`, `api/health.ts` and `api/cron/daily.ts` are the endpoints. Each uses the
  Web-standard `export default { fetch(request) }` on the Node.js runtime.
- `api/_lib/` holds the shared code: `validate.ts`, `supabase.ts`, `mail.ts` (Resend + Gmail),
  `rateLimit.ts`, `checks.ts`, `env.ts`. Vercel doesn't turn underscore-prefixed paths into
  routes.
- `env.ts` reads and checks the environment variables. A missing variable makes the endpoint log
  which one is missing and return `500`.
- `nodemailer` and `@types/nodemailer` are new dependencies, the only ones.

### Environment variables

**Vercel** (Production + Preview):

| Variable | Value |
|---|---|
| `CONTACT_TO_EMAIL` | `marsprojectatl@gmail.com` |
| `RESEND_API_KEY` | full-access key |
| `GMAIL_USER` | `marsprojectatl@gmail.com` |
| `GMAIL_APP_PASSWORD` | the Gmail app password |
| `SUPABASE_URL` | the project URL |
| `SUPABASE_SECRET_KEY` | the project's secret / service-role key |
| `IP_HASH_SALT` | random string |
| `CRON_SECRET` | random string |
| `HEALTH_CHECK_SECRET` | random string |

**GitHub Actions secrets:** `HEALTH_CHECK_SECRET`, with the same value as in Vercel.

### Tooling and tests

- **Type-checking:** add `api/` to the TypeScript build. Either a `tsconfig.api.json` project
  reference (Node types, no DOM) or `include` it in an existing config; the builder's call.
  ESLint already covers the repo.
- **Tests** (Vitest; server tests start with `// @vitest-environment node`; `fetch` and
  nodemailer are mocked):
  - validation: each field, length caps
  - spam: the honeypot and too-fast paths both return a silent `200` with no save and no send
  - rate limit: `429` from Supabase counts; the in-memory fallback when Supabase is down
  - the auto-reply daily cap
  - every success/failure combination of save, notify and auto-reply, and its response code
  - the Resend request: `reply_to`, subject sanitising, the auto-reply status line
  - the auto-reply contains none of the visitor's input
  - cron/health: auth required; the alert email is sent only when a check fails
  - `useContactForm`: an inline error instead of `alert()`; success clears the form
- **Local dev:** `npm run dev` (Vite) doesn't serve `/api`. Use `npx vercel dev`, with a local
  `.env` that is gitignored. The unit tests cover the handlers without either.

### Docs to update

- `docs/app_requirements.md`: rewrite CON-3, and add CON rules for storage, auto-reply, spam and
  alerts.
- `AGENTS.md`: Stack, Structure, Data flow, Commands (`vercel dev`), and the env var list.
- `docs/Sources.md`: Resend, Supabase, nodemailer, and Vercel functions and cron.
- `docs/Lessons.md`: the Gmail-grant failure and how it was diagnosed. It showed up only by
  probing EmailJS from the site's origin with a fake template ID, which sends nothing.

## The band's setup (outside the repo)

1. **Gmail:** turn on 2-Step Verification for marsprojectatl@gmail.com, then create an app
   password. Changing the account password later revokes it, and the daily check will report that.
2. **Resend:** create a free account with marsprojectatl@gmail.com (the shared sender only
   delivers to the account's own address), then create a full-access API key.
3. **Supabase:** create a free project and run the migration SQL in the SQL editor. Copy the
   project URL and the secret key.
4. **Vercel:** add the environment variables above, then redeploy.
5. **GitHub:** add `HEALTH_CHECK_SECRET` under the repo's Actions secrets.
6. **Optional, today:** reconnect Gmail in EmailJS so the live form works until this ships.

## Calls settled after review (mine, for the band to check)

- **Production URL:** `https://marsprojectwebsitev10.vercel.app`. It's kept in one server
  constant for the auto-reply link. `health.yml` reads it from a GitHub Actions repo variable
  (`SITE_URL`), so changing domains later is a one-line fix.
- **The auto-reply cap has an in-memory fallback** when Supabase is unreachable, the same as the
  rate limit, so an outage can't turn the form into a spam cannon.
- **Social handles and URLs move into a plain data module** that both `src/` and `api/` import.
  `src/data/socials.ts` imports React icon components, so server code can't use it. The client
  keeps its icons.
- **Rollout order:** don't merge until the Vercel env vars are set and the form has been tested on
  the PR's preview deployment. Merging first would replace a reconnected, working EmailJS form
  with a `500`.
- **`.env` is added to `.gitignore`**, for `vercel dev`; only `.env.local` was ignored.
- **The Supabase key header format** (newer `sb_secret_` keys versus the older service-role JWT)
  is checked against Supabase's docs while building, not guessed.
- **The auto-reply text** in this doc is a placeholder, kept in one constant the band can edit.
- **The band's phone number was removed** from the Contact "Reach out" list and the footer
  (2026-12-14, the band's request). The form still asks visitors for their phone number.

## Changes after the code review (2026-12-14)

- **The auto-reply goes out only once the message is saved.** Otherwise a submission that fails to
  save (for example one containing a NUL byte) would skip the database-based limits and still
  make the band Gmail mail an address the attacker picks. When the save fails, the band's copy
  says `Auto-reply: skipped (message not saved to the database)`.
- **Both limits use the larger of the database count and this instance's in-memory count,** so
  rows that never saved still count.
- **Control characters are stripped** from every field (the message keeps tabs and line breaks).
- **A missing or non-numeric `elapsedMs` counts as a bot.** Spam drops are logged with the reason
  only.
- **The honeypot input is named `mp_hp_note`,** so browser address autofill can't fill it. It's
  still sent to the server as `company`.
- **Supabase:** the key goes in `apikey`, plus `Authorization` only for a legacy JWT key. This
  replaces the "same key in both headers" note above.
- **Every provider call times out after 8 seconds,** using `AbortSignal.timeout` and nodemailer's
  connection, greeting and socket timeouts.
- **Relative imports in `api/` end in `.js`,** because Vercel runs native ES modules.

## Left to the builder

- The exact copy of inline messages and alert emails, and the styling of the status line within
  the existing tokens.
- PostgREST through `fetch` versus `supabase-js`, and the tsconfig arrangement for `api/`.
