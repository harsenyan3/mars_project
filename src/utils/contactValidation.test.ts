import { validateContact } from './contactValidation';

const valid = { name: 'Dana', email: 'dana@example.com', phone: '4045551234', message: 'Can you play our party?' };

describe('validateContact', () => {
  test.each([null, 'x', [], 42])('rejects a body that is not an object (%s)', (raw) => {
    expect(validateContact(raw)).toMatchObject({ ok: false });
  });

  test('rejects a blank field', () => {
    expect(validateContact({ ...valid, name: ' ' })).toEqual({ ok: false, error: 'Please fill out all fields.' });
  });

  test('rejects a missing field', () => {
    const { message: _omit, ...rest } = valid;
    void _omit;
    expect(validateContact(rest)).toEqual({ ok: false, error: 'Please fill out all fields.' });
  });

  test('rejects a non-string field', () => {
    expect(validateContact({ ...valid, phone: 4045551234 })).toEqual({ ok: false, error: 'Please fill out all fields.' });
  });

  test('rejects a bad email', () => {
    expect(validateContact({ ...valid, email: 'dana@nowhere' })).toEqual({
      ok: false,
      error: 'Please enter a valid email address.',
    });
  });

  test('rejects a phone number without 10 digits', () => {
    expect(validateContact({ ...valid, phone: '(404) 555-123' })).toEqual({
      ok: false,
      error: 'Please enter a valid 10-digit phone number.',
    });
  });

  test('caps the name at 100 characters', () => {
    expect(validateContact({ ...valid, name: 'a'.repeat(100) })).toMatchObject({ ok: true });
    expect(validateContact({ ...valid, name: 'a'.repeat(101) })).toEqual({ ok: false, error: 'Your name is too long.' });
  });

  test('caps the email at 200 characters', () => {
    const long = `${'a'.repeat(195)}@b.com`;
    expect(validateContact({ ...valid, email: long })).toEqual({ ok: false, error: 'Your email is too long.' });
  });

  test('caps the message at 5,000 characters', () => {
    expect(validateContact({ ...valid, message: 'm'.repeat(5000) })).toMatchObject({ ok: true });
    expect(validateContact({ ...valid, message: 'm'.repeat(5001) })).toEqual({
      ok: false,
      error: 'Your message is too long (5,000 characters max).',
    });
  });

  test('strips control characters (a NUL byte would make the database refuse the row)', () => {
    expect(validateContact({ ...valid, name: 'Da\u0000na\u2028', message: 'a\u0000b\nc\td\u0007' })).toMatchObject({
      ok: true,
      data: { name: 'Dana', message: 'ab\nc\td' },
    });
  });

  test('a field that is only control characters counts as blank', () => {
    expect(validateContact({ ...valid, message: '\u0000\u0001' })).toEqual({ ok: false, error: 'Please fill out all fields.' });
  });

  test('trims values and normalizes the phone number', () => {
    expect(
      validateContact({ name: '  Dana ', email: ' dana@example.com ', phone: '404.555.1234', message: ' hi \n' }),
    ).toEqual({
      ok: true,
      data: { name: 'Dana', email: 'dana@example.com', phone: '(404) 555-1234', message: 'hi' },
    });
  });
});
