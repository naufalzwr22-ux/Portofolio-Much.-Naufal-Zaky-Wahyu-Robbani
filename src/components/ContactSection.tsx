import { useState, type FormEvent } from 'react';
import { ArrowRight, ExternalLink, Mail, Pencil } from 'lucide-react';
import type { AppearanceConfig, ContactInfo } from '../types/portfolio';

interface ContactSectionProps {
  contact: ContactInfo;
  appearance: AppearanceConfig;
  radiusPx: number;
  canEdit?: boolean;
  onEditContact: () => void;
}

export function ContactSection({
  contact,
  appearance,
  radiusPx,
  canEdit = false,
  onEditContact,
}: ContactSectionProps) {
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !senderEmail.trim() || !message.trim()) {
      setError('Please enter your name, email address, and project message.');
      return;
    }
    setError('');
    setSent(true);

    // If user configured a real email address, also offer mailto launch cleanly
    if (contact.email.trim()) {
      const subject = encodeURIComponent(`Portfolio Inquiry from ${senderName}`);
      const body = encodeURIComponent(
        `From: ${senderName} (${senderEmail})\n\n${message}`
      );
      const link = document.createElement('a');
      link.href = `mailto:${contact.email.trim()}?subject=${subject}&body=${body}`;
      link.click();
    }

    setSenderName('');
    setSenderEmail('');
    setMessage('');
  };

  const contactEntries = [
    {
      label: 'Email Address',
      value: contact.email,
      href: contact.email ? `mailto:${contact.email}` : '',
      placeholder: 'Add your email in Edit Portfolio',
    },
    {
      label: 'WhatsApp',
      value: contact.whatsapp,
      href: contact.whatsapp
        ? `https://wa.me/${contact.whatsapp.replace(/[^0-9]/g, '')}`
        : '',
      placeholder: 'Add your WhatsApp number',
    },
    {
      label: 'LinkedIn',
      value: contact.linkedin,
      href: contact.linkedin,
      placeholder: 'Add your LinkedIn profile URL',
    },
    {
      label: 'Instagram',
      value: contact.instagram,
      href: contact.instagram,
      placeholder: 'Add your Instagram profile URL',
    },
    {
      label: 'Behance',
      value: contact.behance,
      href: contact.behance,
      placeholder: 'Add your Behance profile URL',
    },
    {
      label: 'Other Portfolio Link',
      value: contact.otherLink,
      href: contact.otherLink,
      placeholder: 'Add another portfolio link',
    },
  ];

  return (
    <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
      <div
        className="border border-[#202020]/15 bg-white p-5 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10"
        style={{ borderRadius: `${radiusPx}px` }}
      >
        {/* Left: Headline & Contact Channels */}
        <div className="lg:col-span-6 min-w-0 space-y-6 sm:space-y-8">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
              <p className="font-mono text-xs uppercase tracking-widest text-[#777777]">
                Contact
              </p>
              {canEdit && (
                <button
                  type="button"
                  onClick={onEditContact}
                  className="inline-flex items-center gap-1.5 min-h-[40px] py-1.5 text-xs font-semibold text-[#202020] underline underline-offset-4 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit Contact Info</span>
                </button>
              )}
            </div>

            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#202020] break-words">
              {contact.headline}
            </h2>
            <p className="text-sm sm:text-base text-[#202020]/75 leading-relaxed">
              {contact.supportingText}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#202020]/10">
            {contactEntries
              .filter((entry) => canEdit || Boolean(entry.value))
              .map((entry) => (
                <div key={entry.label} className="space-y-1 min-w-0">
                  <p className="font-mono text-[11px] uppercase text-[#777777]">{entry.label}</p>
                  {entry.value ? (
                    <a
                      href={entry.href}
                      target={entry.href.startsWith('http') ? '_blank' : undefined}
                      rel={entry.href.startsWith('http') ? 'noreferrer' : undefined}
                      className="inline-flex items-center gap-1.5 min-h-[36px] py-1 text-sm font-semibold text-[#202020] underline underline-offset-4 hover:opacity-75 break-all max-w-full"
                    >
                      <span className="break-all">{entry.value}</span>
                      {entry.href.startsWith('http') && (
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={onEditContact}
                      className="min-h-[36px] py-1 text-xs text-[#777777] hover:text-[#202020] underline underline-offset-2 text-left cursor-pointer break-words"
                    >
                      {entry.placeholder}
                    </button>
                  )}
                </div>
              ))}
            {!canEdit && contactEntries.every((entry) => !entry.value) && (
              <p className="text-xs text-[#777777] sm:col-span-2">
                Use the message form to reach out directly for collaborations or roles.
              </p>
            )}
          </div>
        </div>

        {/* Right: Message Composer */}
        <form onSubmit={handleSubmit} className="lg:col-span-6 min-w-0 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="min-w-0">
              <label
                htmlFor="contact-sender-name"
                className="block text-xs font-medium text-[#202020] mb-1.5"
              >
                Your Name
              </label>
              <input
                id="contact-sender-name"
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Recruiter or collaborator name"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[#202020]/15 bg-[#FAFAF7] text-base sm:text-sm text-[#202020] focus:outline-none focus:ring-2 focus:ring-[#202020]"
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="contact-sender-email"
                className="block text-xs font-medium text-[#202020] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="contact-sender-email"
                type="email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[#202020]/15 bg-[#FAFAF7] text-base sm:text-sm text-[#202020] focus:outline-none focus:ring-2 focus:ring-[#202020]"
              />
            </div>
          </div>

          <div className="min-w-0">
            <label
              htmlFor="contact-sender-message"
              className="block text-xs font-medium text-[#202020] mb-1.5"
            >
              Message / Opportunity Details
            </label>
            <textarea
              id="contact-sender-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share role details, project scope, or creative collaboration ideas..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#202020]/15 bg-[#FAFAF7] text-base sm:text-sm text-[#202020] focus:outline-none focus:ring-2 focus:ring-[#202020]"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-600" role="alert">
              {error}
            </p>
          )}

          {sent && (
            <p className="text-xs font-medium text-emerald-700" role="status">
              Message prepared.{' '}
              {contact.email
                ? `Opening your mail client to ${contact.email}.`
                : 'Thank you for reaching out.'}
            </p>
          )}

          <button
            type="submit"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[44px] py-3 rounded-lg text-sm font-semibold text-[#202020] border border-[#202020]/15 cursor-pointer hover:opacity-90"
            style={{ backgroundColor: appearance.primaryYellow }}
          >
            <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{contact.ctaButtonLabel}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </form>
      </div>
    </section>
  );
}
