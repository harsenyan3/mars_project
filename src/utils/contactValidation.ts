import { formatPhone, phoneDigits } from './formatPhone.js';

/** The contact form's fields, as checked by both the browser and /api/contact. */
export interface ContactInput {
  name: string;
  email: string;
  phone: string;
  message: string;
}

export const LIMITS = { name: 100, email: 200, message: 5000 } as const;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELDS = ['name', 'email', 'phone', 'message'] as const;

// Control characters are dropped: Postgres refuses NUL, and none belong in a contact form.
// The message keeps tabs and line breaks; single-line fields lose them too.
// eslint-disable-next-line no-control-regex -- matching control characters is the point
const CONTROL_SINGLE_LINE = /[\u0000-\u001F\u007F-\u009F\u2028\u2029]/g;
// eslint-disable-next-line no-control-regex -- matching control characters is the point
const CONTROL_MULTILINE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u2028\u2029]/g;

export type ValidationResult = { ok: true; data: ContactInput } | { ok: false; error: string };

/**
 * Checks a contact submission. Shared by the form (before sending) and the server (never trusts
 * the browser). Returns trimmed values with the phone normalized to "(404) 555-1234".
 */
export function validateContact(raw: unknown): ValidationResult {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, error: 'Please fill out all fields.' };
  }
  const body = raw as Record<string, unknown>;
  const values = {} as ContactInput;
  for (const field of FIELDS) {
    const value = body[field];
    if (typeof value !== 'string') return { ok: false, error: 'Please fill out all fields.' };
    const clean = value.replace(field === 'message' ? CONTROL_MULTILINE : CONTROL_SINGLE_LINE, '').trim();
    if (!clean) return { ok: false, error: 'Please fill out all fields.' };
    values[field] = clean;
  }
  if (values.name.length > LIMITS.name) return { ok: false, error: 'Your name is too long.' };
  if (values.email.length > LIMITS.email) return { ok: false, error: 'Your email is too long.' };
  if (!EMAIL_REGEX.test(values.email)) return { ok: false, error: 'Please enter a valid email address.' };
  if (phoneDigits(values.phone).length !== 10) {
    return { ok: false, error: 'Please enter a valid 10-digit phone number.' };
  }
  if (values.message.length > LIMITS.message) {
    return { ok: false, error: 'Your message is too long (5,000 characters max).' };
  }
  return { ok: true, data: { ...values, phone: formatPhone(values.phone) } };
}
