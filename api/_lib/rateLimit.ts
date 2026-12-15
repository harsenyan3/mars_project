import { createHash } from 'node:crypto';
import { countAutoRepliesSince, countRecentByIp } from './supabase.js';

export const RATE_LIMIT = { max: 5, windowMs: 10 * 60_000 } as const;
export const AUTO_REPLY_DAILY_CAP = 50;

// In-memory fallback for when Supabase can't be reached. Per function instance only, so it slows
// bots rather than stopping them; every check records here too, so it's warm when the DB fails.
const recentByIp = new Map<string, number[]>();
let autoReplyDay = '';
let autoRepliesToday = 0;

export function _resetMemory(): void {
  recentByIp.clear();
  autoReplyDay = '';
  autoRepliesToday = 0;
}

export function hashIp(ip: string, salt: string): string {
  return createHash('sha256').update(ip + salt).digest('hex');
}

export function clientIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

function rememberAndCount(ipHash: string, now: number): number {
  const recent = (recentByIp.get(ipHash) ?? []).filter((t) => now - t < RATE_LIMIT.windowMs);
  const earlier = recent.length;
  if (earlier < RATE_LIMIT.max) recent.push(now);
  recentByIp.set(ipHash, recent);
  return earlier;
}

/** True when this sender already sent RATE_LIMIT.max messages in the window. */
export async function checkRateLimit(
  ipHash: string,
  now: Date = new Date(),
): Promise<{ limited: boolean; source: 'db' | 'memory' }> {
  const inMemory = rememberAndCount(ipHash, now.getTime());
  try {
    const inDb = await countRecentByIp(ipHash, new Date(now.getTime() - RATE_LIMIT.windowMs).toISOString());
    // The larger count wins: rows that failed to save don't show up in the database.
    return { limited: Math.max(inDb, inMemory) >= RATE_LIMIT.max, source: 'db' };
  } catch {
    return { limited: inMemory >= RATE_LIMIT.max, source: 'memory' };
  }
}

const utcDay = (now: Date) => now.toISOString().slice(0, 10);

function memoryAutoReplies(now: Date): number {
  if (autoReplyDay !== utcDay(now)) {
    autoReplyDay = utcDay(now);
    autoRepliesToday = 0;
  }
  return autoRepliesToday;
}

export function recordAutoReplyInMemory(now: Date = new Date()): void {
  memoryAutoReplies(now);
  autoRepliesToday += 1;
}

/** False once AUTO_REPLY_DAILY_CAP auto-replies went out since UTC midnight. */
export async function canAutoReply(now: Date = new Date()): Promise<boolean> {
  try {
    const sent = await countAutoRepliesSince(`${utcDay(now)}T00:00:00.000Z`);
    return Math.max(sent, memoryAutoReplies(now)) < AUTO_REPLY_DAILY_CAP;
  } catch {
    return memoryAutoReplies(now) < AUTO_REPLY_DAILY_CAP;
  }
}
