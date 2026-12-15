// @vitest-environment node
import { handleContact } from '../contact';
import * as mail from '../_lib/mail';
import * as rateLimit from '../_lib/rateLimit';
import * as supabase from '../_lib/supabase';

vi.mock('../_lib/supabase', async (importOriginal) => {
  const actual = await importOriginal<typeof supabase>();
  return { ...actual, insertMessage: vi.fn(), updateMessage: vi.fn() };
});
vi.mock('../_lib/rateLimit', () => ({
  hashIp: vi.fn(() => 'hash'),
  clientIp: vi.fn(() => '1.2.3.4'),
  checkRateLimit: vi.fn(),
  canAutoReply: vi.fn(),
  recordAutoReplyInMemory: vi.fn(),
}));
vi.mock('../_lib/mail', async (importOriginal) => {
  const actual = await importOriginal<typeof mail>();
  return { ...actual, sendAutoReply: vi.fn(), sendBandNotification: vi.fn() };
});

const insertMessage = vi.mocked(supabase.insertMessage);
const updateMessage = vi.mocked(supabase.updateMessage);
const checkRateLimit = vi.mocked(rateLimit.checkRateLimit);
const canAutoReply = vi.mocked(rateLimit.canAutoReply);
const sendAutoReply = vi.mocked(mail.sendAutoReply);
const sendBandNotification = vi.mocked(mail.sendBandNotification);

const valid = {
  name: 'Dana',
  email: 'dana@example.com',
  phone: '4045551234',
  message: 'Can you play our party?',
  company: '',
  elapsedMs: 9000,
};
const post = (body: unknown, raw = false) =>
  new Request('https://site/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: raw ? (body as string) : JSON.stringify(body),
  });
const json = (r: Response) => r.json() as Promise<Record<string, unknown>>;

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.stubEnv('IP_HASH_SALT', 'salt');
  checkRateLimit.mockResolvedValue({ limited: false, source: 'db' });
  canAutoReply.mockResolvedValue(true);
  insertMessage.mockResolvedValue({ id: 'row-1' });
  updateMessage.mockResolvedValue();
  sendAutoReply.mockResolvedValue();
  sendBandNotification.mockResolvedValue();
});
afterEach(() => vi.unstubAllEnvs());

const nothingSent = () => {
  expect(insertMessage).not.toHaveBeenCalled();
  expect(sendAutoReply).not.toHaveBeenCalled();
  expect(sendBandNotification).not.toHaveBeenCalled();
};

test('only POST is allowed', async () => {
  const res = await handleContact(new Request('https://site/api/contact'));
  expect(res.status).toBe(405);
});

test.each([['not json'], ['[]'], ['"a string"']])('a body of %s is a 400, not a crash', async (body) => {
  const res = await handleContact(post(body, true));
  expect(res.status).toBe(400);
  nothingSent();
});

test('a filled honeypot gets a silent 200 and nothing happens', async () => {
  const res = await handleContact(post({ ...valid, company: 'Acme SEO' }));
  expect(res.status).toBe(200);
  expect(await json(res)).toEqual({ ok: true });
  nothingSent();
});

test('a submit faster than 3 seconds gets a silent 200 and nothing happens', async () => {
  const res = await handleContact(post({ ...valid, elapsedMs: 1200 }));
  expect(res.status).toBe(200);
  nothingSent();
});

test('a missing fill time counts as a bot', async () => {
  const { elapsedMs: _drop, ...noTime } = valid;
  void _drop;
  const res = await handleContact(post(noTime));
  expect(res.status).toBe(200);
  nothingSent();
});

test('spam drops are logged so a false positive can be noticed', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  await handleContact(post({ ...valid, company: 'Acme SEO' }));
  expect(warn.mock.calls.flat().join(' ')).toContain('[contact] dropped as spam');
});

test('invalid input is a 400 with the validation message', async () => {
  const res = await handleContact(post({ ...valid, email: 'nope' }));
  expect(res.status).toBe(400);
  expect(await json(res)).toEqual({ error: 'Please enter a valid email address.' });
  nothingSent();
});

test('a rate-limited sender gets a 429', async () => {
  checkRateLimit.mockResolvedValue({ limited: true, source: 'db' });
  const res = await handleContact(post(valid));
  expect(res.status).toBe(429);
  expect(await json(res)).toEqual({ error: 'Too many messages, please try again in a few minutes.' });
  nothingSent();
});

test('the happy path saves, auto-replies, notifies the band and records the result', async () => {
  const res = await handleContact(post(valid));
  expect(res.status).toBe(200);
  expect(insertMessage).toHaveBeenCalledWith({
    name: 'Dana',
    email: 'dana@example.com',
    phone: '(404) 555-1234',
    message: 'Can you play our party?',
    ip_hash: 'hash',
  });
  expect(sendAutoReply).toHaveBeenCalledWith('dana@example.com');
  expect(rateLimit.recordAutoReplyInMemory).toHaveBeenCalled();
  expect(sendBandNotification).toHaveBeenCalledWith(expect.objectContaining({ name: 'Dana' }), { state: 'sent' });
  expect(updateMessage).toHaveBeenCalledWith('row-1', { notified: true, auto_replied: true, error: null });
});

test('saved but band email failed: still a 200, and the failure is recorded', async () => {
  sendBandNotification.mockRejectedValue(new mail.MailError('Resend answered 403', 403));
  const res = await handleContact(post(valid));
  expect(res.status).toBe(200);
  expect(updateMessage).toHaveBeenCalledWith('row-1', expect.objectContaining({ notified: false, error: expect.stringContaining('403') }));
});

test('database down but band emailed: still a 200, with no auto-reply promising it reached us', async () => {
  insertMessage.mockRejectedValue(new supabase.SupabaseError('down'));
  const res = await handleContact(post(valid));
  expect(res.status).toBe(200);
  expect(sendAutoReply).not.toHaveBeenCalled();
  expect(sendBandNotification.mock.calls[0][1]).toEqual({ state: 'skipped', reason: 'message not saved to the database' });
  expect(updateMessage).not.toHaveBeenCalled();
});

test('neither saved nor delivered: 502 with the fallback email', async () => {
  insertMessage.mockRejectedValue(new supabase.SupabaseError('down'));
  sendBandNotification.mockRejectedValue(new mail.MailError('Resend unreachable'));
  const res = await handleContact(post(valid));
  expect(res.status).toBe(502);
  expect(await json(res)).toEqual({
    error: 'Something went wrong sending your message. Please email us at marsprojectatl@gmail.com.',
  });
});

test('a Gmail login failure does not fail the request, and the band is told how to fix it', async () => {
  sendAutoReply.mockRejectedValue(Object.assign(new Error('Invalid login'), { code: 'EAUTH', responseCode: 535 }));
  const res = await handleContact(post(valid));
  expect(res.status).toBe(200);
  const status = sendBandNotification.mock.calls[0][1];
  expect(status).toMatchObject({ state: 'failed', reason: expect.stringContaining('GMAIL_APP_PASSWORD') });
  expect(updateMessage).toHaveBeenCalledWith('row-1', expect.objectContaining({ auto_replied: false, notified: true }));
});

test('missing Gmail settings: the message is still saved and the band notified', async () => {
  sendAutoReply.mockRejectedValue(new (await import('../_lib/env')).MissingEnvError(['GMAIL_APP_PASSWORD']));
  const res = await handleContact(post(valid));
  expect(res.status).toBe(200);
  expect(sendBandNotification.mock.calls[0][1]).toMatchObject({ state: 'failed', reason: expect.stringContaining('GMAIL_APP_PASSWORD') });
});

test('at the daily cap the auto-reply is skipped', async () => {
  canAutoReply.mockResolvedValue(false);
  const res = await handleContact(post(valid));
  expect(res.status).toBe(200);
  expect(sendAutoReply).not.toHaveBeenCalled();
  expect(sendBandNotification.mock.calls[0][1]).toEqual({ state: 'skipped', reason: 'daily cap reached' });
});

test('a missing IP salt still works (hashes with an empty salt) rather than refusing the message', async () => {
  vi.stubEnv('IP_HASH_SALT', '');
  const res = await handleContact(post(valid));
  expect(res.status).toBe(200);
});

test('the message body is never logged', async () => {
  insertMessage.mockRejectedValue(new supabase.SupabaseError('down'));
  sendBandNotification.mockRejectedValue(new mail.MailError('Resend unreachable'));
  await handleContact(post(valid));
  const logged = vi.mocked(console.error).mock.calls.flat().join(' ');
  expect(logged).not.toContain('Can you play our party?');
  expect(logged).toContain('[contact]');
});
