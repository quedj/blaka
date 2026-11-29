import React, { useState } from 'react';
import { Check } from 'lucide-react';
import BackButton from './BackButton';
import { submitContactMessage } from '../services/apiClient';

interface ContactUsProps {
  onBack: () => void;
  initialTopic?: 'Buyer Issue' | 'Seller Issue' | 'Technical Bug';
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info' | 'lock') => void;
}

const TOPICS: Array<'Buyer Issue' | 'Seller Issue' | 'Technical Bug'> = [
  'Buyer Issue',
  'Seller Issue',
  'Technical Bug',
];

export default function ContactUs({
  onBack,
  initialTopic = 'Buyer Issue',
  onShowToast,
}: ContactUsProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<'Buyer Issue' | 'Seller Issue' | 'Technical Bug'>(
    initialTopic
  );
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please complete your name, email address, and message before sending.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    const res = await submitContactMessage({
      name: name.trim(),
      email: email.trim(),
      topic,
      message: message.trim(),
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Could not submit your message right now. Please try again.');
      return;
    }

    setSubmitted(true);
    onShowToast?.('Your message has been received by Blaka Support.', 'success');
  };

  const handleReset = () => {
    setName('');
    setEmail('');
    setTopic(initialTopic);
    setMessage('');
    setError(null);
    setSubmitted(false);
  };

  return (
    <div className="min-h-full bg-white text-black">
      {/* Clean Monochrome Page Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-neutral-200">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <BackButton onClick={onBack} />
          <span className="text-xs font-semibold tracking-wide text-neutral-500 whitespace-nowrap">
            Contact Us
          </span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        {/* Header */}
        <section className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-black">
            We&apos;re here to help.
          </h1>
          <p className="text-base text-neutral-600 leading-relaxed">
            Send our team a message about your order, seller account, or technical feedback.
          </p>
        </section>

        {/* Form or Confirmation */}
        {submitted ? (
          <section className="p-6 sm:p-8 rounded-xl bg-neutral-100 border border-neutral-200 space-y-4">
            <div className="w-11 h-11 rounded-full bg-black text-white flex items-center justify-center">
              <Check className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-black">Message Sent</h2>
              <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                Thank you, {name.trim()}. We logged your <span className="font-semibold text-black">{topic}</span> inquiry and will reply to <span className="font-semibold text-black">{email.trim()}</span> shortly.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleReset}
                className="px-5 py-2.5 min-h-[44px] rounded-full bg-black hover:bg-neutral-800 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          </section>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {error && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-neutral-100 border border-black text-sm font-medium text-black"
              >
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="contact-name" className="block text-sm font-semibold text-black">
                Name
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full h-12 px-4 rounded-xl bg-white border border-neutral-300 text-sm sm:text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-email" className="block text-sm font-semibold text-black">
                Email
              </label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-12 px-4 rounded-xl bg-white border border-neutral-300 text-sm sm:text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-topic" className="block text-sm font-semibold text-black">
                Topic
              </label>
              <select
                id="contact-topic"
                value={topic}
                onChange={(e) =>
                  setTopic(e.target.value as 'Buyer Issue' | 'Seller Issue' | 'Technical Bug')
                }
                className="w-full h-12 px-4 rounded-xl bg-white border border-neutral-300 text-sm sm:text-base text-black focus:border-black focus:outline-none transition-colors"
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-message" className="block text-sm font-semibold text-black">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us how we can help..."
                className="w-full p-4 rounded-xl bg-white border border-neutral-300 text-sm sm:text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none transition-colors resize-y"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-6 min-h-[48px] rounded-full bg-black hover:bg-neutral-800 active:bg-neutral-900 disabled:opacity-60 text-white text-base font-semibold transition-colors cursor-pointer"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </div>
          </form>
        )}

        {/* Alternative Contact */}
        <div className="pt-6 border-t border-neutral-200 text-center">
          <p className="text-sm text-neutral-600">
            Or email us directly at{' '}
            <a
              href="mailto:support@blaka.co.za"
              className="font-semibold text-black underline underline-offset-4 hover:text-neutral-700"
            >
              support@blaka.co.za
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
