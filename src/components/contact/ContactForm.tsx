import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Send } from 'lucide-react';

export default function ContactForm() {
  const [submitting, setSubmitting] = useState(false);

  const [result, setResult] = useState<'idle' | 'success' | 'error'>('idle');
  const inFlight = useRef(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY?.trim();
    if (!accessKey) {
      setResult('error');
      return;
    }
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form));
    inFlight.current = true;
    setSubmitting(true);
    setResult('idle');
    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          ...payload,
          access_key: accessKey,
          from_name: 'Ronnie’s portfolio',
        }),
        signal: AbortSignal.timeout(20000),
      });
      const data = await response.json();
      if (!response.ok || data.success !== true) throw new Error('Delivery failed');
      form.reset();
      setResult('success');
    } catch {
      setResult('error');
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form
      className="contact-form"
      method="POST"
      onSubmit={onSubmit}
      aria-label="Send Ronnie a message"
    >
      <div className="form-honeypot" aria-hidden="true" style={{ display: 'none' }}>
        <label htmlFor="contact-website">Leave this field empty</label>
        <input
          id="contact-website"
          name="botcheck"
          type="checkbox"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="form-row">
        <div className="form-field">
          <label htmlFor="contact-name">
            Your name <span>(required)</span>
          </label>
          <input
            id="contact-name"
            disabled={submitting}
            name="name"
            autoComplete="name"
            placeholder="How should I call you?"
            required
            maxLength={100}
          />
        </div>
        <div className="form-field">
          <label htmlFor="contact-email">
            Your email <span>(required)</span>
          </label>
          <input
            id="contact-email"
            disabled={submitting}
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Where can I reply?"
            required
            maxLength={254}
          />
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="contact-subject">
          Subject <span>(required)</span>
        </label>
        <input
          id="contact-subject"
          disabled={submitting}
          name="subject"
          placeholder="What would you like to talk about?"
          required
          maxLength={200}
        />
      </div>
      <div className="form-field">
        <label htmlFor="contact-message">
          Your message <span>(required)</span>
        </label>
        <textarea
          id="contact-message"
          disabled={submitting}
          name="message"
          placeholder="Tell me a little about your idea, project, or opportunity…"
          rows={6}
          required
          minLength={10}
          maxLength={10000}
        />
      </div>

      <div className="form-submit-row">
        <button className="button primary" type="submit" disabled={submitting}>
          {submitting ? 'Sending…' : 'Send message'} <Send size={17} />
        </button>
        <p className="form-note">
          Your message is sent privately to Ronnie through{' '}
          <a href="https://web3forms.com/" target="_blank" rel="noreferrer">
            Web3Forms
          </a>
          .
        </p>
      </div>
      <p className="form-result" role="status" aria-live="polite">
        {submitting && 'Sending your message…'}
        {result === 'success' && 'Thanks! Your message was sent. Ronnie will reply to your email.'}
      </p>
      {result === 'error' && (
        <p className="form-result form-result-error" role="alert">
          We couldn’t send your message. Your text is saved here; please try again later.
        </p>
      )}
    </form>
  );
}
