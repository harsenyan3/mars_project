import nodemailer from 'nodemailer';
import { SITE_URL, SOCIAL } from '../../src/data/site.js';
import type { ContactInput } from '../../src/utils/contactValidation.js';
import { requireEnv } from './env.js';

/** An email provider refused or couldn't be reached; `status` is set for an HTTP refusal. */
export class MailError extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'MailError';
    this.status = status;
  }
}

export type AutoReplyStatus =
  | { state: 'sent' }
  | { state: 'skipped'; reason: string }
  | { state: 'failed'; reason: string };
export type Failure = { name: string; detail: string; fix: string };

const RESEND_API = 'https://api.resend.com';
const RESEND_FROM = 'MARS Project website <onboarding@resend.dev>';
// A hung provider must not use up the function's time and block the steps after it.
const TIMEOUT_MS = 8000;

// ----- Resend: messages and alerts to the band -----

async function resend(path: string, init: RequestInit = {}): Promise<Response> {
  const { RESEND_API_KEY } = requireEnv('RESEND_API_KEY');
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${RESEND_API_KEY}`);
  if (init.body) headers.set('Content-Type', 'application/json');
  let response: Response;
  try {
    response = await fetch(`${RESEND_API}${path}`, { ...init, headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    throw new MailError(`Resend unreachable: ${(err as Error).message}`);
  }
  if (!response.ok) {
    const detail = (await response.text().catch(() => '')).slice(0, 200);
    throw new MailError(`Resend answered ${response.status}${detail ? `: ${detail}` : ''}`, response.status);
  }
  return response;
}

async function emailBand(subject: string, text: string, replyTo?: string): Promise<void> {
  const { CONTACT_TO_EMAIL } = requireEnv('CONTACT_TO_EMAIL');
  await resend('/emails', {
    method: 'POST',
    body: JSON.stringify({ from: RESEND_FROM, to: CONTACT_TO_EMAIL, subject, text, ...(replyTo && { reply_to: replyTo }) }),
  });
}

function describeAutoReply(status: AutoReplyStatus): string {
  if (status.state === 'sent') return 'Auto-reply: sent';
  if (status.state === 'skipped') return `Auto-reply: skipped (${status.reason})`;
  return `Auto-reply: FAILED: ${status.reason}`;
}

/** The band's copy of a website message. Plain text; hitting Reply answers the visitor. */
export async function sendBandNotification(input: ContactInput, autoReply: AutoReplyStatus): Promise<void> {
  const name = input.name.replace(/[\r\n]+/g, ' ');
  const text = [
    'New message from the website contact form.',
    '',
    `Name:    ${input.name}`,
    `Email:   ${input.email}`,
    `Phone:   ${input.phone}`,
    '',
    input.message,
    '',
    '---',
    describeAutoReply(autoReply),
    'Reply to this email to answer them directly.',
  ].join('\n');
  await emailBand(`Website message from ${name}`, text, input.email);
}

/** One email listing every failed check, sent through Resend (so it arrives even if Gmail is broken). */
export async function sendAlert(failures: Failure[]): Promise<void> {
  const lines = failures.flatMap((f) => [`✗ ${f.name}: ${f.detail}`, `  Fix: ${f.fix}`, '']);
  const text = [
    "The website's daily check found a problem with the contact form:",
    '',
    ...lines,
    `Messages are still saved when the database works. Check them in Supabase. Site: ${SITE_URL}`,
  ].join('\n');
  await emailBand('⚠ Website contact form problem', text);
}

/** A valid key can list domains (needs a full-access Resend key). */
export async function checkResend(): Promise<void> {
  await resend('/domains');
}

// ----- Gmail: auto-replies to visitors -----

export const AUTO_REPLY_SUBJECT = 'Thanks for reaching out to MARS Project';

/** Fixed text. It deliberately takes no arguments: nothing a visitor typed goes into it. */
export function autoReplyText(): string {
  return [
    'Hey! Thanks for your message, it reached us and we will get back to you soon.',
    '',
    '— MARS Project',
    `Instagram: ${SOCIAL.instagram.handle} · Shows: ${SITE_URL}/#shows`,
  ].join('\n');
}

function gmailTransport() {
  const { GMAIL_USER, GMAIL_APP_PASSWORD } = requireEnv('GMAIL_USER', 'GMAIL_APP_PASSWORD');
  return {
    user: GMAIL_USER,
    transport: nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD },
      connectionTimeout: TIMEOUT_MS,
      greetingTimeout: TIMEOUT_MS,
      socketTimeout: TIMEOUT_MS,
    }),
  };
}

export async function sendAutoReply(to: string): Promise<void> {
  const { user, transport } = gmailTransport();
  await transport.sendMail({ from: `MARS Project <${user}>`, to, subject: AUTO_REPLY_SUBJECT, text: autoReplyText() });
}

/** Logs in over SMTP without sending anything. */
export async function verifyGmail(): Promise<void> {
  await gmailTransport().transport.verify();
}

export const GMAIL_AUTH_FIX =
  'Gmail rejected the login. The app password was probably revoked by a password change. ' +
  'Make a new app password and update GMAIL_APP_PASSWORD in Vercel, then redeploy.';

export function explainGmailError(err: unknown): string {
  const e = (err ?? {}) as { code?: string; responseCode?: number; message?: string };
  if (e.code === 'EAUTH' || e.responseCode === 535) return GMAIL_AUTH_FIX;
  return e.message || String(err);
}
