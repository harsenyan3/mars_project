import { timingSafeEqual } from 'node:crypto';
import { MissingEnvError } from './env.js';
import { checkResend, explainGmailError, GMAIL_AUTH_FIX, verifyGmail } from './mail.js';
import { pingSupabase } from './supabase.js';

export type CheckName = 'supabase' | 'gmail' | 'resend';
export type CheckResult = { name: CheckName; ok: boolean; detail: string; fix: string };

const FIXES: Record<CheckName, string> = {
  supabase:
    'Open the Supabase dashboard. If the project is paused, restore it. Otherwise check SUPABASE_URL and ' +
    'SUPABASE_SECRET_KEY in Vercel.',
  gmail: GMAIL_AUTH_FIX,
  resend: 'Check RESEND_API_KEY in Vercel (it needs a full-access key) and that the Resend account is active.',
};

function detailOf(name: CheckName, err: unknown): string {
  if (err instanceof MissingEnvError) return err.message;
  if (name === 'gmail') return explainGmailError(err);
  return err instanceof Error ? err.message : String(err);
}

/** Runs every service check in parallel. The Supabase read also keeps the free project awake. */
export async function runChecks(): Promise<CheckResult[]> {
  const checks: [CheckName, () => Promise<void>][] = [
    ['supabase', pingSupabase],
    ['gmail', verifyGmail],
    ['resend', checkResend],
  ];
  const settled = await Promise.allSettled(checks.map(([, run]) => run()));
  return settled.map((s, i) => {
    const name = checks[i][0];
    if (s.status === 'fulfilled') return { name, ok: true, detail: 'ok', fix: '' };
    const detail = detailOf(name, s.reason);
    return { name, ok: false, detail, fix: s.reason instanceof MissingEnvError ? `Set ${s.reason.missing.join(', ')} in Vercel.` : FIXES[name] };
  });
}

/** True only for `Authorization: Bearer <secret>` with a non-empty secret (constant-time compare). */
export function isAuthorized(request: Request, secret: string | undefined): boolean {
  if (!secret) return false;
  const given = Buffer.from(request.headers.get('authorization') ?? '');
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
