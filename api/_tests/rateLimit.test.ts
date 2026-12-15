// @vitest-environment node
import * as supabase from '../_lib/supabase';
import { _resetMemory, canAutoReply, checkRateLimit, clientIp, hashIp, recordAutoReplyInMemory } from '../_lib/rateLimit';

vi.mock('../_lib/supabase', () => ({
  countRecentByIp: vi.fn(),
  countAutoRepliesSince: vi.fn(),
}));
const countRecentByIp = vi.mocked(supabase.countRecentByIp);
const countAutoRepliesSince = vi.mocked(supabase.countAutoRepliesSince);

const NOW = new Date('2026-12-14T18:00:00.000Z');
const minutesLater = (m: number) => new Date(NOW.getTime() + m * 60_000);

beforeEach(() => {
  _resetMemory();
  countRecentByIp.mockReset();
  countAutoRepliesSince.mockReset();
});

test('hashIp is a stable 64-character hex digest that depends on the salt', () => {
  const a = hashIp('1.2.3.4', 's');
  expect(a).toMatch(/^[0-9a-f]{64}$/);
  expect(hashIp('1.2.3.4', 's')).toBe(a);
  expect(hashIp('1.2.3.4', 't')).not.toBe(a);
});

test('clientIp takes the first x-forwarded-for entry', () => {
  const req = new Request('https://x/api/contact', { headers: { 'x-forwarded-for': ' 5.6.7.8 , 10.0.0.1' } });
  expect(clientIp(req)).toBe('5.6.7.8');
  expect(clientIp(new Request('https://x/'))).toBe('unknown');
});

test('limits at 5 messages in the last 10 minutes, counted in Supabase', async () => {
  countRecentByIp.mockResolvedValue(4);
  await expect(checkRateLimit('h', NOW)).resolves.toEqual({ limited: false, source: 'db' });
  countRecentByIp.mockResolvedValue(5);
  await expect(checkRateLimit('h', NOW)).resolves.toEqual({ limited: true, source: 'db' });
  expect(countRecentByIp).toHaveBeenLastCalledWith('h', minutesLater(-10).toISOString());
});

test('falls back to memory when Supabase is down, and the window slides', async () => {
  countRecentByIp.mockRejectedValue(new Error('down'));
  for (let i = 0; i < 5; i++) {
    await expect(checkRateLimit('h', NOW)).resolves.toEqual({ limited: false, source: 'memory' });
  }
  await expect(checkRateLimit('h', NOW)).resolves.toEqual({ limited: true, source: 'memory' });
  await expect(checkRateLimit('other', NOW)).resolves.toEqual({ limited: false, source: 'memory' });
  await expect(checkRateLimit('h', minutesLater(11))).resolves.toEqual({ limited: false, source: 'memory' });
});

test('still limits when Supabase answers but the rows never get saved', async () => {
  countRecentByIp.mockResolvedValue(0);
  for (let i = 0; i < 5; i++) {
    await expect(checkRateLimit('h', NOW)).resolves.toMatchObject({ limited: false });
  }
  await expect(checkRateLimit('h', NOW)).resolves.toMatchObject({ limited: true });
});

test('the auto-reply cap counts this instance even when Supabase shows none', async () => {
  countAutoRepliesSince.mockResolvedValue(0);
  for (let i = 0; i < 50; i++) recordAutoReplyInMemory(NOW);
  await expect(canAutoReply(NOW)).resolves.toBe(false);
});

test('auto-replies stop at 50 per UTC day, counted in Supabase', async () => {
  countAutoRepliesSince.mockResolvedValue(49);
  await expect(canAutoReply(NOW)).resolves.toBe(true);
  countAutoRepliesSince.mockResolvedValue(50);
  await expect(canAutoReply(NOW)).resolves.toBe(false);
  expect(countAutoRepliesSince).toHaveBeenLastCalledWith('2026-12-14T00:00:00.000Z');
});

test('the auto-reply cap falls back to memory and resets the next UTC day', async () => {
  countAutoRepliesSince.mockRejectedValue(new Error('down'));
  for (let i = 0; i < 49; i++) recordAutoReplyInMemory(NOW);
  await expect(canAutoReply(NOW)).resolves.toBe(true);
  recordAutoReplyInMemory(NOW);
  await expect(canAutoReply(NOW)).resolves.toBe(false);
  await expect(canAutoReply(new Date('2026-12-15T00:00:01.000Z'))).resolves.toBe(true);
});
