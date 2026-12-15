import type { ReactNode } from 'react';
import { Brackets } from '../../components/ui/Brackets';
import { Button } from '../../components/ui/Button';
import { HudLabel } from '../../components/ui/HudLabel';
import { Panel } from '../../components/ui/Panel';
import { ContactFormData } from '../../types';
import './ContactForm.css';

interface ContactFormProps {
  formData: ContactFormData;
  onFieldChange: (field: keyof ContactFormData, value: string) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
}

/** Input wrapper: brackets lock onto the field while it has focus. */
function Field({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={`form-field-wrap has-brackets ${wide ? 'form-field-wrap--wide' : ''}`}>
      <Brackets trigger="hover" />
      {children}
    </div>
  );
}

export function ContactForm({ formData, onFieldChange, onSubmit, isSubmitting }: ContactFormProps) {
  return (
    <Panel className="contact-form-panel">
      <HudLabel as="h3" className="contact-panel-label">
        Send us a message
      </HudLabel>
      <form
        className="contact-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <div className="contact-form-row">
          <Field>
            <input
              type="text"
              name="name"
              autoComplete="name"
              placeholder="Your Name"
              aria-label="Your name"
              value={formData.name}
              onChange={(e) => onFieldChange('name', e.target.value)}
              className="form-field"
            />
          </Field>
          <Field>
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="Your Email"
              aria-label="Your email"
              value={formData.email}
              onChange={(e) => onFieldChange('email', e.target.value)}
              className="form-field"
            />
          </Field>
        </div>
        <Field>
          <input
            type="tel"
            name="phone"
            autoComplete="tel-national"
            placeholder="Your Phone Number"
            aria-label="Your phone number"
            value={formData.phone}
            onChange={(e) => onFieldChange('phone', e.target.value)}
            className="form-field"
            maxLength={14}
          />
        </Field>
        <Field>
          <textarea
            name="message"
            placeholder="Your Message"
            aria-label="Your message"
            rows={4}
            value={formData.message}
            onChange={(e) => onFieldChange('message', e.target.value)}
            className="form-field form-field--textarea"
          ></textarea>
        </Field>
        <Button type="submit" busy={isSubmitting} className="contact-form-submit">
          {isSubmitting ? 'Transmitting…' : 'Send message'}
        </Button>
      </form>
    </Panel>
  );
}
