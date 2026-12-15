// @vitest-environment node
import daily from '../cron/daily';
import health from '../health';
import { isAuthorized, runChecks } from '../_lib/checks';
import * as mail from '../_lib/mail';
import * as supabase from '../_lib/supabase';

vi.mock('../_lib/supabase', async (importOriginal) => ({
  ...(await importOriginal<typeof supabase>()),
  pingSupabase: vi.fn(),
}));
vi.mock('../_lib/mail', async (importOriginal) => ({
  ...(await importOriginal<typeof mail>()),
  verifyGmail: vi.fn(),
  checkResend: vi.fn(),
  sendAlert: vi.fn(),
}));
const pingSupabase = vi.mocked(supabase.pingSupabase);
const verifyGmail = vi.mocked(mail.verifyGmail);
const checkResend = vi.mocked(mail.checkResend);
const sendAlert = vi.mocked(mail.sendAlert);

const authed = (path: string, secret: string) =>
  new Request(`https://site${path}`, { headers: { Authorization: `Bearer ${secret}` } });
const gmailAuthError = () => Object.assign(new Error('Invalid login'), { code: 'EAUTH', responseCode: 535 });

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.stubEnv('CRON_SECRET', 'cron-s');
  vi.stubEnv('HEALTH_CHECK_SECRET', 'health-s');
  pingSupabase.mockResolvedValue();
  verifyGmail.mockResolvedValue();
  checkResend.mockResolvedValue();
  sendAlert.mockResolvedValue();
});
afterEach(() => vi.unstubAllEnvs());

describe('isAuthorized', () => {
  test('accepts only the exact bearer secret', () => {
    expect(isAuthorized(authed('/', 's3cret'), 's3cret')).toBe(true);
    expect(isAuthorized(authed('/', 'wrong'), 's3cret')).toBe(false);
    expect(isAuthorized(new Request('https://site/'), 's3cret')).toBe(false);
  });
  test('refuses everything when the secret is unset or empty', () => {
    expect(isAuthorized(authed('/', 'x'), undefined)).toBe(false);
    expect(isAuthorized(new Request('https://site/', { headers: { Authorization: 'Bearer ' } }), '')).toBe(false);
  });
});

test('runChecks reports a missing variable as a failed check that names it', async () => {
  verifyGmail.mockRejectedValue(new (await import('../_lib/env')).MissingEnvError(['GMAIL_APP_PASSWORD']));
  const results = await runChecks();
  expect(results.find((r) => r.name === 'gmail')).toMatchObject({ ok: false, detail: expect.stringContaining('GMAIL_APP_PASSWORD') });
  expect(results.filter((r) => r.ok).map((r) => r.name)).toEqual(['supabase', 'resend']);
});

describe('daily cron', () => {
  test('refuses requests without the cron secret', async () => {
    expect((await daily.fetch(authed('/api/cron/daily', 'nope'))).status).toBe(401);
    expect(pingSupabase).not.toHaveBeenCalled();
  });

  test('all healthy: 200 and no alert email', async () => {
    const res = await daily.fetch(authed('/api/cron/daily', 'cron-s'));
    expect(res.status).toBe(200);
    expect(pingSupabase).toHaveBeenCalled(); // doubles as the Supabase keep-alive
    expect(sendAlert).not.toHaveBeenCalled();
  });

  test('a revoked Gmail app password: 500 and an alert that says how to fix it', async () => {
    verifyGmail.mockRejectedValue(gmailAuthError());
    const res = await daily.fetch(authed('/api/cron/daily', 'cron-s'));
    expect(res.status).toBe(500);
    expect(sendAlert).toHaveBeenCalledTimes(1);
    const failures = sendAlert.mock.calls[0][0];
    expect(failures).toHaveLength(1);
    expect(failures[0]).toMatchObject({ name: 'gmail', fix: expect.stringContaining('GMAIL_APP_PASSWORD') });
  });

  test('a failed alert email is logged and still returns 500', async () => {
    checkResend.mockRejectedValue(new mail.MailError('Resend answered 401', 401));
    sendAlert.mockRejectedValue(new mail.MailError('Resend answered 401', 401));
    const res = await daily.fetch(authed('/api/cron/daily', 'cron-s'));
    expect(res.status).toBe(500);
    expect(vi.mocked(console.error)).toHaveBeenCalled();
  });
});

describe('health endpoint', () => {
  test('refuses requests without the health secret', async () => {
    expect((await health.fetch(new Request('https://site/api/health'))).status).toBe(401);
    expect((await health.fetch(authed('/api/health', 'cron-s'))).status).toBe(401);
  });

  test('all healthy: 200 with every check ok', async () => {
    const res = await health.fetch(authed('/api/health', 'health-s'));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ supabase: 'ok', gmail: 'ok', resend: 'ok' });
  });

  test('a failing check: 503 with its detail, and never an email', async () => {
    pingSupabase.mockRejectedValue(new supabase.SupabaseError('Supabase answered 401', 401));
    const res = await health.fetch(authed('/api/health', 'health-s'));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ supabase: 'Supabase answered 401', gmail: 'ok', resend: 'ok' });
    expect(sendAlert).not.toHaveBeenCalled();
  });
});
