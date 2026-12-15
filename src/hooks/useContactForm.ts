import { useRef, useState } from 'react';
import { sendContactMessage } from '../services/sendContactMessage';
import { ContactFormData } from '../types';
import { validateContact } from '../utils/contactValidation';
import { formatPhone } from '../utils/formatPhone';

const EMPTY_FORM: ContactFormData = { name: '', email: '', phone: '', message: '' };
const SUCCESS_FLASH_MS = 2000;

/** Owns the contact form's state, validation, inline error and submission to /api/contact. */
export function useContactForm() {
  const [formData, setFormData] = useState<ContactFormData>(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessFlash, setShowSuccessFlash] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Hidden field only bots fill in; sent so the server can drop their messages.
  const [honeypot, setHoneypot] = useState('');
  // Time since the form appeared; the server drops instant (bot) submissions.
  const shownAt = useRef(Date.now());
  // State updates aren't visible within the same click, so a ref blocks double submits.
  const submitting = useRef(false);

  const onFieldChange = (field: keyof ContactFormData, value: string) => {
    setError(null);
    setFormData((prev) => ({ ...prev, [field]: field === 'phone' ? formatPhone(value) : value }));
  };

  const onSubmit = async () => {
    if (submitting.current) return;
    const checked = validateContact(formData);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    submitting.current = true;
    setError(null);
    setIsSubmitting(true);
    try {
      await sendContactMessage(checked.data, { company: honeypot, elapsedMs: Date.now() - shownAt.current });
      setShowSuccessFlash(true);
      setFormData(EMPTY_FORM);
      setTimeout(() => setShowSuccessFlash(false), SUCCESS_FLASH_MS);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  return { formData, onFieldChange, onSubmit, isSubmitting, showSuccessFlash, error, honeypot, setHoneypot };
}
