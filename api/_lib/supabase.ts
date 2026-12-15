import type { ContactInput } from '../../src/utils/contactValidation.js';
import { requireEnv } from './env.js';

/** A Supabase request that failed: a non-2xx answer (`status` set) or a network error. */
export class SupabaseError extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'SupabaseError';
    this.status = status;
  }
}

export type MessageRow = ContactInput & { ip_hash: string };
export type MessagePatch = { notified?: boolean; auto_replied?: boolean; error?: string | null };

const TABLE = 'contact_messages';

const TIMEOUT_MS = 8000;

// PostgREST over fetch. The key goes in `apikey`. Newer sb_secret_ keys aren't JWTs and must not
// go in `Authorization`; a legacy service-role key (a JWT, "eyJ…") also goes there.
async function rest(path: string, init: RequestInit = {}): Promise<Response> {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = requireEnv('SUPABASE_URL', 'SUPABASE_SECRET_KEY');
  const headers = new Headers(init.headers);
  headers.set('apikey', SUPABASE_SECRET_KEY);
  if (SUPABASE_SECRET_KEY.startsWith('eyJ')) headers.set('Authorization', `Bearer ${SUPABASE_SECRET_KEY}`);
  if (init.body) headers.set('Content-Type', 'application/json');
  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/${path}`, {
      ...init,
      headers,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw new SupabaseError(`Supabase unreachable: ${(err as Error).message}`);
  }
  if (!response.ok) {
    const detail = (await response.text().catch(() => '')).slice(0, 200);
    throw new SupabaseError(`Supabase answered ${response.status}${detail ? `: ${detail}` : ''}`, response.status);
  }
  return response;
}

async function count(query: string): Promise<number> {
  const response = await rest(`${TABLE}?select=id&${query}`, { method: 'HEAD', headers: { Prefer: 'count=exact' } });
  const total = Number(response.headers.get('content-range')?.split('/')[1]);
  if (!Number.isFinite(total)) throw new SupabaseError('Supabase count missing from content-range');
  return total;
}

export async function insertMessage(row: MessageRow): Promise<{ id: string }> {
  const response = await rest(TABLE, {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(row),
  });
  const [inserted] = (await response.json()) as { id?: string }[];
  if (!inserted?.id) throw new SupabaseError('Supabase insert returned no row');
  return { id: inserted.id };
}

export async function updateMessage(id: string, patch: MessagePatch): Promise<void> {
  await rest(`${TABLE}?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) });
}

export function countRecentByIp(ipHash: string, sinceIso: string): Promise<number> {
  return count(`ip_hash=eq.${encodeURIComponent(ipHash)}&created_at=gte.${encodeURIComponent(sinceIso)}`);
}

export function countAutoRepliesSince(sinceIso: string): Promise<number> {
  return count(`auto_replied=is.true&created_at=gte.${encodeURIComponent(sinceIso)}`);
}

/** A one-row read: proves the key and table work, and counts as activity for the free plan. */
export async function pingSupabase(): Promise<void> {
  await rest(`${TABLE}?select=id&limit=1`);
}
