// @vitest-environment node
import { countAutoRepliesSince, countRecentByIp, insertMessage, pingSupabase, SupabaseError, updateMessage } from '../_lib/supabase';

const fetchMock = vi.fn();
const row = { name: 'Dana', email: 'dana@example.com', phone: '(404) 555-1234', message: 'Hi', ip_hash: 'abc' };

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('SUPABASE_URL', 'https://proj.supabase.co');
  vi.stubEnv('SUPABASE_SECRET_KEY', 'sb_secret_test');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const lastCall = () => fetchMock.mock.calls.at(-1) as [string, RequestInit];
const headersOf = (init: RequestInit) => new Headers(init.headers);

test('insertMessage posts the row with the secret key in apikey only, and returns the id', async () => {
  fetchMock.mockResolvedValue(new Response(JSON.stringify([{ id: 'row-1' }]), { status: 201 }));
  await expect(insertMessage(row)).resolves.toEqual({ id: 'row-1' });
  const [url, init] = lastCall();
  expect(url).toBe('https://proj.supabase.co/rest/v1/contact_messages');
  expect(init.method).toBe('POST');
  expect(headersOf(init).get('apikey')).toBe('sb_secret_test');
  expect(headersOf(init).get('authorization')).toBeNull();
  expect(init.signal).toBeInstanceOf(AbortSignal);
  expect(headersOf(init).get('prefer')).toBe('return=representation');
  expect(JSON.parse(init.body as string)).toEqual(row);
});

test('a legacy service-role JWT also goes in Authorization', async () => {
  vi.stubEnv('SUPABASE_SECRET_KEY', 'eyJhbGciOi.legacy.jwt');
  fetchMock.mockResolvedValue(new Response('[]', { status: 200 }));
  await pingSupabase();
  const [, init] = lastCall();
  expect(headersOf(init).get('apikey')).toBe('eyJhbGciOi.legacy.jwt');
  expect(headersOf(init).get('authorization')).toBe('Bearer eyJhbGciOi.legacy.jwt');
});

test('an empty insert result is a SupabaseError, not a TypeError', async () => {
  fetchMock.mockResolvedValue(new Response('[]', { status: 201 }));
  await expect(insertMessage(row)).rejects.toBeInstanceOf(SupabaseError);
});

test('updateMessage patches the row by id', async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
  await updateMessage('row-1', { notified: true, auto_replied: false, error: 'x' });
  const [url, init] = lastCall();
  expect(url).toBe('https://proj.supabase.co/rest/v1/contact_messages?id=eq.row-1');
  expect(init.method).toBe('PATCH');
  expect(JSON.parse(init.body as string)).toEqual({ notified: true, auto_replied: false, error: 'x' });
});

test('countRecentByIp reads the total from content-range', async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 200, headers: { 'content-range': '0-2/3' } }));
  await expect(countRecentByIp('hash1', '2026-12-14T10:00:00.000Z')).resolves.toBe(3);
  const [url, init] = lastCall();
  expect(init.method).toBe('HEAD');
  expect(headersOf(init).get('prefer')).toBe('count=exact');
  expect(url).toContain('ip_hash=eq.hash1');
  expect(url).toContain(`created_at=gte.${encodeURIComponent('2026-12-14T10:00:00.000Z')}`);
});

test('countAutoRepliesSince counts only auto-replied rows', async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 200, headers: { 'content-range': '*/0' } }));
  await expect(countAutoRepliesSince('2026-12-14T00:00:00.000Z')).resolves.toBe(0);
  expect(lastCall()[0]).toContain('auto_replied=is.true');
});

test('pingSupabase selects a single id', async () => {
  fetchMock.mockResolvedValue(new Response('[]', { status: 200 }));
  await pingSupabase();
  expect(lastCall()[0]).toBe('https://proj.supabase.co/rest/v1/contact_messages?select=id&limit=1');
});

test('a non-2xx answer rejects with SupabaseError carrying the status', async () => {
  fetchMock.mockResolvedValue(new Response('{"message":"Invalid API key"}', { status: 401 }));
  await expect(insertMessage(row)).rejects.toMatchObject({ name: 'SupabaseError', status: 401 });
});

test('a network failure rejects with SupabaseError', async () => {
  fetchMock.mockRejectedValue(new TypeError('fetch failed'));
  await expect(pingSupabase()).rejects.toBeInstanceOf(SupabaseError);
});

test('missing env rejects before any request', async () => {
  vi.stubEnv('SUPABASE_SECRET_KEY', '');
  await expect(pingSupabase()).rejects.toMatchObject({ name: 'MissingEnvError' });
  expect(fetchMock).not.toHaveBeenCalled();
});
