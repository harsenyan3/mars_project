# Contact Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the broken browser-to-EmailJS form with a Vercel backend. It saves each message
to Supabase, emails the band through Resend, auto-replies through the band Gmail, and alerts the
band daily when any of those services break.

**Architecture:** Web-standard Vercel functions in `api/` (Node runtime), with shared server code
in `api/_lib/` and server tests in `api/_tests/` (underscore paths are not routed). Validation is
one pure module shared by the client and the server. Supabase is reached through PostgREST with
`fetch`, Resend through its REST API with `fetch`, and Gmail through `nodemailer` SMTP. A Vercel
cron runs the daily checks and alert, and a GitHub Actions workflow is the backup health check.

**Tech Stack:** TypeScript 6.0.3, React 19, Vite 8, Vitest 5, Vercel Functions + Cron,
Supabase (PostgREST), Resend REST, nodemailer 10.6.x.

**Spec:** `docs/superpowers/specs/2026-12-14-contact-backend-design.md`

## Global Constraints

- Node 24, TypeScript pinned at `6.0.3`. The only new dependencies are `nodemailer` (in
  dependencies) and `@types/nodemailer` (in devDependencies).
- No secrets in `src/` or the repo. The server reads `CONTACT_TO_EMAIL`, `RESEND_API_KEY`,
  `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `IP_HASH_SALT`,
  `CRON_SECRET` and `HEALTH_CHECK_SECRET` from `process.env`.
- Validation:
  - every field is required and trimmed
  - email matches `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`
  - phone has exactly 10 digits
  - caps: name 100, email 200, message 5,000
- Spam: a non-empty `company` honeypot, or `elapsedMs < 3000`, gets a silent `200 { ok: true }`
  with nothing saved or sent.
- Rate limit: 5 messages per `ip_hash` in 10 minutes gives `429`. Auto-replies are capped at
  50 per UTC day. Both have an in-memory fallback when Supabase is unreachable.
- `ip_hash = sha256(firstIp(x-forwarded-for) + IP_HASH_SALT)`, hex. Raw IPs are never stored.
- The auto-reply contains **no** visitor input. Both emails are plain text only.
- Resend notification:
  - `from`: `MARS Project website <onboarding@resend.dev>`
  - `to`: `CONTACT_TO_EMAIL`
  - `reply_to`: the visitor
  - `subject`: `Website message from <name>`, with CR and LF stripped from the name
- Response: `200` if the message was saved **or** the band was notified, otherwise `502`. An
  auto-reply failure alone never fails the request.
- Supabase headers: `apikey: <key>` **and** `Authorization: Bearer <same key>`. Supabase accepts
  a Bearer value that equals the apikey, for the newer `sb_secret_` keys and the legacy JWTs
  alike.
- Production URL: `https://marsprojectwebsitev10.vercel.app`, in one constant.
- Style rules: plain CSS with tokens, no new hex values; Roboto Mono status text.

## Review Focus

1. **A missing env var in one service must not take down the others.** With no Gmail password, a
   message must still be saved and the band notified, and the notification shows
   `Auto-reply: FAILED`. Tested in Task 4.
2. **A body that isn't JSON, or a JSON array or string, must return `400`, not crash with a
   `500`.** Tested in Task 1 (validate) and Task 4 (handler).
3. **Header injection through the name:** CR and LF in the name must never reach the subject.
   Tested in Task 3.
4. **A Supabase outage must still apply the limits** (the in-memory fallback) and must not block
   delivery. Tested in Task 2 and Task 4.
5. **A double-click on submit must not send twice.** The client ignores `onSubmit` while
   `isSubmitting`. Tested in Task 6.

---

### Task 1: Shared site data, validation and server scaffolding

**Files:**
- Create: `src/data/site.ts`
- Create: `src/utils/contactValidation.ts`
- Create: `src/utils/contactValidation.test.ts`
- Create: `tsconfig.api.json`
- Create: `api/_lib/env.ts`
- Modify:
  - `src/data/socials.ts` and `src/data/contact.ts`: take handles, URLs and `CONTACT_EMAIL`
    from `site.ts`
  - `tsconfig.json`: add `{ "path": "./tsconfig.api.json" }` to `references`
  - `.gitignore`: add `.env`
  - `package.json`: add the nodemailer deps

**Interfaces:**
- Produces:
  - `site.ts` exports `SITE_URL`, `CONTACT_EMAIL` and
    `SOCIAL = { instagram: { handle, href }, tiktok: { handle, href }, linktree: { href } }`.
    It's plain data with no React imports.
  - `contactValidation.ts`:
    - `export interface ContactInput { name: string; email: string; phone: string; message: string }`
    - `export const LIMITS = { name: 100, email: 200, message: 5000 }`
    - `export function validateContact(raw: unknown): { ok: true; data: ContactInput } | { ok: false; error: string }`.
      It trims, checks required fields, email, phone digits (10, via `phoneDigits` from
      `formatPhone.ts`) and the caps. `data.phone` is normalized to `(XXX) XXX-XXXX`.
  - `api/_lib/env.ts`: `export function requireEnv<K extends string>(...names: K[]): Record<K, string>`.
    It throws `MissingEnvError` (exported, with `.missing: string[]`) listing every absent name.

- [ ] **Step 1: Write the failing tests**, in `src/utils/contactValidation.test.ts`:
  - `validateContact(null)`, `validateContact('x')` and `validateContact([])` give
    `{ ok: false }`.
  - `validateContact({ name: ' ', email: 'a@b.co', phone: '4045551234', message: 'hi' })` gives
    `{ ok: false, error: 'Please fill out all fields.' }`.
  - A bad email gives `error: 'Please enter a valid email address.'`.
  - A 9-digit phone gives `error: 'Please enter a valid 10-digit phone number.'`.
  - A 101-character name gives `error: 'Your name is too long.'`, and a 5,001-character message
    gives `error: 'Your message is too long (5,000 characters max).'`.
  - Valid input with padding gives `ok: true`, with trimmed values and phone `'(404) 555-1234'`.
- [ ] **Step 2: Run `npx vitest run src/utils/contactValidation.test.ts`.** Expected: FAIL
  (module not found).
- [ ] **Step 3: Implement `site.ts`, `contactValidation.ts` and `env.ts`. Repoint `socials.ts`
  and `contact.ts` at `site.ts`.**
  - `tsconfig.api.json`:
    - `composite: true`, `lib: ["es2023"]`, `types: ["node", "vitest/globals"]`,
      `moduleResolution: "bundler"`, `module: "esnext"`, `strict`, `noEmit` is not allowed
      with composite, so use `outDir: "node_modules/.tmp/api-out"` and
      `emitDeclarationOnly: true`
    - `tsBuildInfoFile: "./node_modules/.tmp/tsconfig.api.tsbuildinfo"`
    - `include: ["api", "src/data/site.ts", "src/utils/contactValidation.ts", "src/utils/formatPhone.ts"]`
  - Run `npm i nodemailer@^10.6.7` and `npm i -D @types/nodemailer@^8.0.2`.
- [ ] **Step 4: Run `npx vitest run` and `npx tsc -b`.** Expected: all tests pass, no type errors.
- [ ] **Step 5: Commit:** `git commit -m "Contact: shared validation, site data and api scaffolding"`

### Task 2: Supabase data access, migration and rate limits

**Files:**
- Create: `supabase/migrations/20261214000000_contact_messages.sql`
- Create: `api/_lib/supabase.ts`
- Create: `api/_lib/rateLimit.ts`
- Test: `api/_tests/supabase.test.ts`
- Test: `api/_tests/rateLimit.test.ts`

**Interfaces:**
- Consumes: `requireEnv`, `ContactInput`.
- Produces (`supabase.ts`; every function throws `SupabaseError` on non-2xx or network failure):
  - `insertMessage(row: ContactInput & { ip_hash: string }): Promise<{ id: string }>`. It sends
    `POST /rest/v1/contact_messages` with `Prefer: return=representation`.
  - `updateMessage(id: string, patch: { notified?: boolean; auto_replied?: boolean; error?: string | null }): Promise<void>`.
    It sends `PATCH ?id=eq.<id>`.
  - `countRecentByIp(ipHash: string, sinceIso: string): Promise<number>`, and
    `countAutoRepliesSince(sinceIso: string): Promise<number>`. Both use `HEAD` with
    `Prefer: count=exact` and read `content-range` (`*/N`).
  - `pingSupabase(): Promise<void>`. It sends `GET ?select=id&limit=1`.
- Produces (`rateLimit.ts`):
  - `hashIp(ip: string, salt: string): string`
  - `clientIp(request: Request): string`: the first `x-forwarded-for` entry, trimmed, or
    `'unknown'`
  - `checkRateLimit(ipHash: string, now?: Date): Promise<{ limited: boolean; source: 'db' | 'memory' }>`:
    5 per 10 minutes
  - `canAutoReply(now?: Date): Promise<boolean>`: under 50 since UTC midnight
  - `recordAutoReplyInMemory(now?: Date): void`
  - `_resetMemory(): void`, for tests
  - The memory fallback is a module-level `Map<ipHash, number[]>` of timestamps plus a daily
    counter. Every check also records into memory, so the fallback is warm when the DB fails.

- [ ] **Step 1: Write the failing tests**, both files starting with
  `// @vitest-environment node`. Use `vi.stubGlobal('fetch', vi.fn())` and `vi.stubEnv`:
  - `insertMessage`:
    - posts to `${SUPABASE_URL}/rest/v1/contact_messages`
    - the headers include `apikey` and `Authorization: Bearer <key>`
    - it returns the `id` from a `[{ id }]` body
  - `countRecentByIp` returns `3` from `content-range: 0-2/3`. The URL contains
    `ip_hash=eq.<hash>` and `created_at=gte.<iso>`.
  - A non-2xx response rejects with `SupabaseError`.
  - `hashIp('1.2.3.4', 's')` is 64 hex characters and stable.
  - `clientIp` reads `'5.6.7.8, 10.0.0.1'` as `'5.6.7.8'`.
  - With the DB count at 5, `checkRateLimit` gives `{ limited: true, source: 'db' }`.
  - With fetch rejecting, after 5 calls with the same hash, the 6th gives
    `{ limited: true, source: 'memory' }`. With `now` 11 minutes later it gives
    `limited: false`.
  - `canAutoReply` is false when the DB count is 50, and false after 50
    `recordAutoReplyInMemory` calls when the DB is down.
- [ ] **Step 2: Run `npx vitest run api/_tests`.** Expected: FAIL.
- [ ] **Step 3: Implement both modules and write the migration.** The migration covers the
  table (columns as in the spec's table), the `(ip_hash, created_at desc)` index, and
  `alter table contact_messages enable row level security;` with no policies.
- [ ] **Step 4: Run `npx vitest run api/_tests`, then `npx tsc -b`.** Expected: PASS.
- [ ] **Step 5: Commit:** `git commit -m "Contact: Supabase storage and shared rate limits"`

### Task 3: Mail (Resend notification and alert, Gmail auto-reply)

**Files:**
- Create: `api/_lib/mail.ts`
- Test: `api/_tests/mail.test.ts`

**Interfaces:**
- Consumes: `requireEnv`, `ContactInput`, `SITE_URL`, `SOCIAL`.
- Produces:
  - `export type AutoReplyStatus = { state: 'sent' } | { state: 'skipped' } | { state: 'failed'; reason: string }`
  - `sendBandNotification(input: ContactInput, autoReply: AutoReplyStatus): Promise<void>`.
    It sends `POST https://api.resend.com/emails` with `Authorization: Bearer RESEND_API_KEY`,
    and throws `MailError` on non-2xx.
  - `sendAutoReply(to: string): Promise<void>`. It uses a nodemailer transport with
    `{ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } }`,
    from `MARS Project <GMAIL_USER>`.
  - `verifyGmail(): Promise<void>`, which calls `transport.verify()`.
  - `checkResend(): Promise<void>`, which sends `GET https://api.resend.com/domains` and needs a
    `200`.
  - `sendAlert(failures: { name: string; detail: string; fix: string }[]): Promise<void>`. It
    goes through Resend, with subject `⚠ Website contact form problem`.
  - `AUTO_REPLY_SUBJECT`, `autoReplyText(): string`, and
    `explainGmailError(err: unknown): string`. That last maps an SMTP auth error (`EAUTH` /
    response code `535`) to "Gmail rejected the login. The app password was probably revoked by
    a password change. Make a new app password and update GMAIL_APP_PASSWORD in Vercel."
    Other errors give their message.
- The auto-reply copy is the spec's placeholder, built from `SOCIAL.instagram.handle` and
  `${SITE_URL}/#shows`.

- [ ] **Step 1: Write the failing tests** (`// @vitest-environment node`; mock nodemailer with
  `vi.mock('nodemailer')` returning `{ createTransport: () => ({ sendMail, verify }) }`):
  - The notification body JSON has `from`, `to`, `reply_to: input.email`, a `text` containing
    name, email, phone and message, and an `Auto-reply: sent` line.
  - With `name: 'Eve\r\nBcc: x@y.z'`, the subject is `'Website message from Eve Bcc: x@y.z'`:
    no `\r` or `\n`.
  - A failed auto-reply status puts `Auto-reply: FAILED: <reason>` in the text.
  - `sendAutoReply('fan@x.com')` calls `sendMail` with `to: 'fan@x.com'`,
    `subject: AUTO_REPLY_SUBJECT` and `text: autoReplyText()`.
  - `autoReplyText()` contains `@marsprojectatl` and `https://marsprojectwebsitev10.vercel.app/#shows`.
  - `explainGmailError({ code: 'EAUTH', responseCode: 535 })` contains `GMAIL_APP_PASSWORD`.
  - A Resend `403` rejects with `MailError` that includes the status.
  - `sendAlert` sends one email whose text lists each failure's name, detail and fix.
- [ ] **Step 2: Run `npx vitest run api/_tests/mail.test.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement `mail.ts`.** Create the transport lazily per call, so env changes in
  tests apply.
- [ ] **Step 4: Run the test again.** Expected: PASS.
- [ ] **Step 5: Commit:** `git commit -m "Contact: Resend notifications and alerts, Gmail auto-reply"`

### Task 4: `POST /api/contact`

**Files:**
- Create: `api/contact.ts`
- Test: `api/_tests/contact.test.ts`

**Interfaces:**
- Consumes everything from Tasks 1–3.
- Produces: `export default { fetch(request: Request): Promise<Response> }`. Also
  `export async function handleContact(request: Request): Promise<Response>`, for tests.
- Request body type:
  `{ name, email, phone, message, company?: string, elapsedMs?: number }`.
- Responses are JSON:
  - `{ ok: true }` (200)
  - `{ error }` (400, 405, 429, 502), where:
    - 429: `'Too many messages, please try again in a few minutes.'`
    - 502: `'Something went wrong sending your message. Please email us at marsprojectatl@gmail.com.'`
- Flow, as in the spec's request flow:
  1. method check
  2. JSON parse (bad JSON gives `400 'Invalid request.'`)
  3. spam check
  4. `validateContact`
  5. `checkRateLimit`
  6. `insertMessage` (catch and log)
  7. if `canAutoReply`, `sendAutoReply`, then `recordAutoReplyInMemory`; catch into a `failed`
     status with `explainGmailError`; a missing Gmail env also gives `failed`
  8. `sendBandNotification` (catch and log)
  9. `updateMessage` with `{ notified, auto_replied, error }` (catch)
  10. respond
- Logging: one `console.error` line per failure, with a short tag (`[contact] insert failed`,
  and so on). Never log the message body.

- [ ] **Step 1: Write the failing tests** (`// @vitest-environment node`; `vi.mock` the
  `_lib/supabase`, `_lib/mail` and `_lib/rateLimit` modules):
  - `GET` gives 405.
  - A body of `'not json'` gives 400, and a body of `'[]'` gives 400.
  - A valid body with `company: 'x'` gives 200, and none of insert, sendAutoReply or
    sendBandNotification is called.
  - `elapsedMs: 1200` gives 200 with no calls.
  - An invalid email gives 400 with the validation error.
  - `checkRateLimit` returning limited gives 429.
  - Everything succeeding gives 200. The notification gets `{ state: 'sent' }`, and
    `updateMessage` gets `{ notified: true, auto_replied: true, error: null }`.
  - Insert fails, notify succeeds: 200.
  - Insert succeeds, notify fails: 200.
  - Both fail: 502 with the fallback error.
  - `sendAutoReply` rejecting with EAUTH gives 200. The notification gets `state: 'failed'`
    with a reason containing `GMAIL_APP_PASSWORD`.
  - `canAutoReply` false: `sendAutoReply` isn't called, and the notification gets
    `state: 'skipped'`.
- [ ] **Step 2: Run the test.** Expected: FAIL.
- [ ] **Step 3: Implement `api/contact.ts`.**
- [ ] **Step 4: Run `npx vitest run api/_tests` and `npx tsc -b`.** Expected: PASS.
- [ ] **Step 5: Commit:** `git commit -m "Contact: POST /api/contact endpoint"`

### Task 5: Checks, daily cron, health endpoint and workflow

**Files:**
- Create: `api/_lib/checks.ts`
- Create: `api/cron/daily.ts`
- Create: `api/health.ts`
- Create: `.github/workflows/health.yml`
- Modify: `vercel.json`, to add `"crons": [{ "path": "/api/cron/daily", "schedule": "0 14 * * *" }]`
- Test: `api/_tests/checks.test.ts`

**Interfaces:**
- Produces:
  - `export type CheckResult = { name: 'supabase' | 'gmail' | 'resend'; ok: boolean; detail: string; fix: string }`
  - `runChecks(): Promise<CheckResult[]>`. It runs `pingSupabase`, `verifyGmail` and
    `checkResend` with `Promise.allSettled`. A missing env counts as a failed check, with the
    variable named in `detail`.
  - `isAuthorized(request: Request, secret: string | undefined): boolean`. It's false when the
    secret is unset, true only for an exact `Bearer <secret>`.
  - `api/cron/daily.ts`:
    - unauthorized gives 401
    - otherwise it runs the checks
    - any failure: `sendAlert` (a failed alert is logged) and `500 { results }`
    - all passing: `200 { results }`
  - `api/health.ts`:
    - it uses `HEALTH_CHECK_SECRET`
    - unauthorized gives 401
    - `200` or `503 { supabase, gmail, resend }`, with each value `'ok'` or the detail
    - it never emails
- `health.yml`:
  - triggers: `schedule: '0 15 * * *'` and `workflow_dispatch`
  - one job (`timeout-minutes: 5`):
    `curl -fsS -H "Authorization: Bearer $HEALTH_CHECK_SECRET" "$SITE_URL/api/health"`
  - `SITE_URL` comes from `vars.SITE_URL`, defaulting to the production URL; the secret from
    `secrets.HEALTH_CHECK_SECRET`
  - a comment explains the 60-day public-repo caveat
  - `permissions: {}`

- [ ] **Step 1: Write the failing tests:**
  - `isAuthorized`:
    - the right token is true
    - a wrong token, a missing header, or an unset secret is false
    - `'Bearer '` with an empty secret is false
  - With all three checks passing, the cron handler returns 200 and doesn't call `sendAlert`.
  - With `verifyGmail` rejecting EAUTH, the cron returns 500, and `sendAlert` gets one failure
    named `gmail` whose fix mentions `GMAIL_APP_PASSWORD`.
  - The health handler without auth gives 401.
  - With Supabase failing, health returns 503 with `{ supabase: <detail>, gmail: 'ok', resend: 'ok' }`,
    and `sendAlert` is never called.
- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement the checks, the two endpoints, the workflow and `vercel.json`.**
- [ ] **Step 4: Run `npx vitest run` and `npx tsc -b`.** Expected: PASS.
- [ ] **Step 5: Commit:** `git commit -m "Contact: daily checks with alert email, health endpoint and GitHub check"`

### Task 6: Client form: endpoint, inline errors, honeypot

**Files:**
- Rename: `src/services/sendContactEmail.ts` to `src/services/sendContactMessage.ts`
- Delete: `src/config/emailjs.ts`
- Modify:
  - `src/hooks/useContactForm.ts`
  - `src/sections/Contact/ContactForm.tsx` and `.css`
  - `src/sections/Contact/Contact.tsx`
- Test: `src/hooks/useContactForm.test.ts`

**Interfaces:**
- Produces:
  - `sendContactMessage(form: ContactFormData, meta: { company: string; elapsedMs: number }): Promise<void>`.
    It sends `POST /api/contact`. On non-2xx it throws `Error(body.error ?? fallback)`, where
    fallback is
    `Failed to send message. Please try again or email us directly at ${CONTACT_EMAIL}`. A
    network failure also gives the fallback.
  - `useContactForm()` returns
    `{ formData, onFieldChange, onSubmit, isSubmitting, showSuccessFlash, error, honeypot, setHoneypot }`:
    - `error: string | null`
    - `onSubmit` validates with `validateContact` first; an error sets `error` and makes no
      request
    - `elapsedMs` counts from the first render (a `useRef(Date.now())`)
    - a change to any field clears `error`
    - `onSubmit` does nothing while `isSubmitting`
  - `ContactForm` gets new props `error: string | null`, `honeypot: string` and
    `onHoneypotChange(v)`:
    - it renders `<p className="contact-form-status" role="alert">` above the button when
      `error` is set
    - it adds the hidden honeypot field: `name="company"`, `tabIndex={-1}`,
      `autoComplete="off"`, inside a wrapper with `aria-hidden="true"` and class
      `contact-form-hp`, positioned off-screen in CSS, not `display:none`
- CSS: `.contact-form-status` uses `--font-mono`, `--fs-mono`, `--track-mono`, `--red-bright`
  and a `fadeIn` entrance.

- [ ] **Step 1: Write the failing tests** (`renderHook` from `@testing-library/react`, with
  `fetch` stubbed):
  - Submitting an empty form sets `error` to `'Please fill out all fields.'` without calling
    `fetch`, and without calling `window.alert` (spy).
  - With a valid form and fetch returning 200, `showSuccessFlash` becomes true, the form is
    cleared, and the fetch body includes `company: ''` and a numeric `elapsedMs`.
  - With fetch returning `502 { error: 'X' }`, `error` becomes `'X'`.
  - With fetch rejecting, `error` contains `marsprojectatl@gmail.com`.
  - Calling `onSubmit` twice without awaiting makes only one `fetch` call.
  - `onFieldChange` after an error clears it.
- [ ] **Step 2: Run `npx vitest run src/hooks`.** Expected: FAIL.
- [ ] **Step 3: Implement it. Remove the EmailJS config and all its references** (check with
  `grep -rn emailjs src`, which should print nothing).
- [ ] **Step 4: Run `npx vitest run`, `npm run lint` and `npm run build`.** Expected: all pass.
  Take a screenshot of the Contact section with the error state at 390 and 1440 wide, and check
  it still fits one screen.
- [ ] **Step 5: Commit:** `git commit -m "Contact form: post to /api/contact, inline errors, honeypot; remove EmailJS"`

### Task 7: Docs and final verification

**Files:**
- Modify: `docs/app_requirements.md`, `AGENTS.md`, `docs/Sources.md`, `docs/Lessons.md`
- Create: `.env.example`, listing every variable name with an empty value

- [ ] **Step 1: Update the docs.**
  - `docs/app_requirements.md`: rewrite CON-3 and add CON-6 to CON-9 (storage, auto-reply,
    spam, alerts).
  - `AGENTS.md`: Stack (no EmailJS; Resend, Supabase, nodemailer), Structure (`api/`,
    `supabase/`, `src/data/site.ts`), Data flow, Commands (`npx vercel dev`), and the env list
    with the setup pointer.
  - `docs/Sources.md`: Resend, Supabase, nodemailer, and Vercel Functions and Cron links.
  - `docs/Lessons.md`: the Gmail-grant diagnosis, and Supabase's Bearer-equals-apikey rule.
- [ ] **Step 2: Run `npm run lint && npm test && npm run build && npm audit`.** Expected: no
  lint errors, all tests pass, the build succeeds, and 0 vulnerabilities.
- [ ] **Step 3: Commit:** `git commit -m "Docs: contact backend, env vars, setup"`
