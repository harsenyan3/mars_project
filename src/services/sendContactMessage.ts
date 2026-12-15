import { CONTACT_EMAIL } from '../data/site';
import { ContactFormData } from '../types';

const FALLBACK = `Failed to send message. Please try again or email us directly at ${CONTACT_EMAIL}`;

/** Sends the contact form to our own backend (api/contact.ts). Throws with a message to show the visitor. */
export async function sendContactMessage(
  form: ContactFormData,
  meta: { company: string; elapsedMs: number },
): Promise<void> {
  let response: Response;
  try {
    response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, ...meta }),
    });
  } catch {
    throw new Error(FALLBACK);
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || FALLBACK);
  }
}
