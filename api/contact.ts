// POST /api/contact: the website contact form.
// Saves the message to Supabase, auto-replies from the band Gmail, and emails the band through
// Resend. Succeeds if the message was saved or the band was emailed; see the design doc
// (docs/superpowers/specs/2026-12-14-contact-backend-design.md).
import { CONTACT_EMAIL } from '../src/data/site.js';
import { validateContact } from '../src/utils/contactValidation.js';
import { type AutoReplyStatus, explainGmailError, sendAutoReply, sendBandNotification } from './_lib/mail.js';
import { canAutoReply, checkRateLimit, clientIp, hashIp, recordAutoReplyInMemory } from './_lib/rateLimit.js';
import { insertMessage, updateMessage } from './_lib/supabase.js';

const MIN_FILL_MS = 3000;

const reply = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const ok = () => reply(200, { ok: true });
const short = (err: unknown) => (err instanceof Error ? err.message : String(err)).slice(0, 300);

export async function handleContact(request: Request): Promise<Response> {
  if (request.method !== 'POST') return reply(405, { error: 'Method not allowed.' });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return reply(400, { error: 'Invalid request.' });
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return reply(400, { error: 'Invalid request.' });
  }

  // Spam: bots fill the hidden field, or submit instantly or without the form's timer. Answer as
  // if sent so they learn nothing, but log it (never the content) so a false positive shows up.
  const { company, elapsedMs } = body as { company?: unknown; elapsedMs?: unknown };
  const trapFilled = typeof company === 'string' && company.trim() !== '';
  const tooFast = typeof elapsedMs !== 'number' || !Number.isFinite(elapsedMs) || elapsedMs < MIN_FILL_MS;
  if (trapFilled || tooFast) {
    console.warn('[contact] dropped as spam:', trapFilled ? 'honeypot filled' : `fill time ${String(elapsedMs)}`);
    return ok();
  }

  const checked = validateContact(body);
  if (!checked.ok) return reply(400, { error: checked.error });
  const input = checked.data;

  const salt = process.env.IP_HASH_SALT ?? '';
  if (!salt) console.error('[contact] IP_HASH_SALT is not set; hashing IPs without a salt');
  const ipHash = hashIp(clientIp(request), salt);
  if ((await checkRateLimit(ipHash)).limited) {
    return reply(429, { error: 'Too many messages, please try again in a few minutes.' });
  }

  const errors: string[] = [];

  let rowId: string | undefined;
  try {
    rowId = (await insertMessage({ ...input, ip_hash: ipHash })).id;
  } catch (err) {
    console.error('[contact] insert failed:', short(err));
    errors.push(`save: ${short(err)}`);
  }

  // The auto-reply says "it reached us", so it only goes out once the message is safely saved.
  let autoReply: AutoReplyStatus;
  if (!rowId) {
    autoReply = { state: 'skipped', reason: 'message not saved to the database' };
  } else if (!(await canAutoReply())) {
    autoReply = { state: 'skipped', reason: 'daily cap reached' };
  } else {
    try {
      await sendAutoReply(input.email);
      recordAutoReplyInMemory();
      autoReply = { state: 'sent' };
    } catch (err) {
      const reason = explainGmailError(err);
      console.error('[contact] auto-reply failed:', reason);
      errors.push(`auto-reply: ${reason}`);
      autoReply = { state: 'failed', reason };
    }
  }

  let notified = false;
  try {
    await sendBandNotification(input, autoReply);
    notified = true;
  } catch (err) {
    console.error('[contact] band email failed:', short(err));
    errors.push(`band email: ${short(err)}`);
  }

  if (rowId) {
    try {
      await updateMessage(rowId, {
        notified,
        auto_replied: autoReply.state === 'sent',
        error: errors.length ? errors.join(' | ') : null,
      });
    } catch (err) {
      console.error('[contact] status update failed:', short(err));
    }
  }

  if (rowId || notified) return ok();
  return reply(502, { error: `Something went wrong sending your message. Please email us at ${CONTACT_EMAIL}.` });
}

export default { fetch: handleContact };
