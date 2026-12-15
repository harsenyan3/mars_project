// @vitest-environment node
import nodemailer from 'nodemailer';
import {
  AUTO_REPLY_SUBJECT,
  autoReplyText,
  checkResend,
  explainGmailError,
  MailError,
  sendAlert,
  sendAutoReply,
  sendBandNotification,
  verifyGmail,
} from '../_lib/mail';

const sendMail = vi.fn();
const verify = vi.fn();
vi.mock('nodemailer', () => ({ default: { createTransport: vi.fn(() => ({ sendMail, verify })) } }));

const fetchMock = vi.fn();
const input = { name: 'Dana', email: 'dana@example.com', phone: '(404) 555-1234', message: 'Can you play our party?' };

beforeEach(() => {
  fetchMock.mockReset();
  sendMail.mockReset();
  verify.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('RESEND_API_KEY', 're_test');
  vi.stubEnv('CONTACT_TO_EMAIL', 'band@example.com');
  vi.stubEnv('GMAIL_USER', 'marsprojectatl@gmail.com');
  vi.stubEnv('GMAIL_APP_PASSWORD', 'app-pass');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const resendBody = () => JSON.parse((fetchMock.mock.calls.at(-1) as [string, RequestInit])[1].body as string);

describe('sendBandNotification', () => {
  test('emails the band through Resend with Reply-To set to the visitor', async () => {
    fetchMock.mockResolvedValue(new Response('{"id":"e1"}', { status: 200 }));
    await sendBandNotification(input, { state: 'sent' });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer re_test');
    expect(init.signal).toBeInstanceOf(AbortSignal);
    const body = resendBody();
    expect(body).toMatchObject({
      from: 'MARS Project website <onboarding@resend.dev>',
      to: 'band@example.com',
      reply_to: 'dana@example.com',
      subject: 'Website message from Dana',
    });
    for (const value of Object.values(input)) expect(body.text).toContain(value);
    expect(body.text).toContain('Auto-reply: sent');
    expect(body.html).toBeUndefined();
  });

  test('strips line breaks from the name in the subject', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
    await sendBandNotification({ ...input, name: 'Eve\r\nBcc: x@y.z' }, { state: 'sent' });
    expect(resendBody().subject).toBe('Website message from Eve Bcc: x@y.z');
  });

  test('reports a failed or skipped auto-reply in the text', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
    await sendBandNotification(input, { state: 'failed', reason: 'Gmail rejected the login.' });
    expect(resendBody().text).toContain('Auto-reply: FAILED: Gmail rejected the login.');
    await sendBandNotification(input, { state: 'skipped', reason: 'daily cap reached' });
    expect(resendBody().text).toContain('Auto-reply: skipped (daily cap reached)');
  });

  test('rejects with MailError carrying the status when Resend refuses', async () => {
    fetchMock.mockResolvedValue(new Response('{"message":"forbidden"}', { status: 403 }));
    await expect(sendBandNotification(input, { state: 'sent' })).rejects.toMatchObject({ name: 'MailError', status: 403 });
  });
});

describe('auto-reply', () => {
  test('sends the fixed text from the band Gmail over SMTP', async () => {
    sendMail.mockResolvedValue({});
    await sendAutoReply('fan@x.com');
    expect(nodemailer.createTransport).toHaveBeenCalledWith({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: 'marsprojectatl@gmail.com', pass: 'app-pass' },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 8000,
    });
    expect(sendMail).toHaveBeenCalledWith({
      from: 'MARS Project <marsprojectatl@gmail.com>',
      to: 'fan@x.com',
      subject: AUTO_REPLY_SUBJECT,
      text: autoReplyText(),
    });
  });

  test('the text links Instagram and the shows, and has no visitor input', () => {
    const text = autoReplyText();
    expect(text).toContain('@marsprojectatl');
    expect(text).toContain('https://marsprojectwebsitev10.vercel.app/#shows');
    expect(autoReplyText.length).toBe(0); // takes no arguments: nothing the visitor typed can get in
  });

  test('verifyGmail logs in without sending', async () => {
    verify.mockResolvedValue(true);
    await verifyGmail();
    expect(verify).toHaveBeenCalled();
    expect(sendMail).not.toHaveBeenCalled();
  });

  test('explainGmailError points at the app password for an auth failure', () => {
    expect(explainGmailError({ code: 'EAUTH', responseCode: 535 })).toContain('GMAIL_APP_PASSWORD');
    expect(explainGmailError(new Error('Connection timeout'))).toBe('Connection timeout');
  });
});

describe('checkResend and sendAlert', () => {
  test('checkResend needs a 200 from the domains endpoint', async () => {
    fetchMock.mockResolvedValue(new Response('{"data":[]}', { status: 200 }));
    await checkResend();
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.resend.com/domains');
    fetchMock.mockResolvedValue(new Response('{}', { status: 401 }));
    await expect(checkResend()).rejects.toBeInstanceOf(MailError);
  });

  test('sendAlert emails one message listing every failure with its fix', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
    await sendAlert([
      { name: 'gmail', detail: 'Gmail rejected the login', fix: 'Make a new app password' },
      { name: 'supabase', detail: 'Supabase answered 401', fix: 'Check SUPABASE_SECRET_KEY' },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = resendBody();
    expect(body.subject).toBe('⚠ Website contact form problem');
    expect(body.to).toBe('band@example.com');
    for (const s of ['gmail', 'Gmail rejected the login', 'Make a new app password', 'supabase', 'Check SUPABASE_SECRET_KEY']) {
      expect(body.text).toContain(s);
    }
  });
});
