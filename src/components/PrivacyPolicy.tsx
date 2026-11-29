import React from 'react';
import BackButton from './BackButton';

interface PrivacyPolicyProps {
  onBack: () => void;
}

const PRIVACY_SECTIONS = [
  {
    heading: '1. Information We Collect (Identity, Payment, Device)',
    paragraphs: [
      'When you register on Blaka, we collect identity and contact information including your full name, username handle, verified email address, mobile number, and South African delivery addresses. Sellers who apply to host live auctions also submit KYC verification records (South African ID or passport details and payout banking details).',
      'We collect transaction and payment metadata required to process ZAR Escrow settlements via our payment partners, as well as standard device and technical diagnostics (browser type, IP address, session timestamps, and live stream playback telemetry) to secure accounts and prevent fraud.',
    ],
  },
  {
    heading: '2. How We Use Data (To facilitate live auctions and Escrow)',
    paragraphs: [
      'Your personal information is used strictly to operate the Blaka marketplace: verifying buyer and seller accounts, authenticating live bids, holding and releasing ZAR Escrow funds, generating PUDO and The Courier Guy waybills, mediating Buyer Protection claims, and sending essential transactional notifications.',
      'We do not sell your personal contact information to third-party data brokers. Access to sensitive contact fields and KYC documents is restricted via role-based access controls and encrypted storage.',
    ],
  },
  {
    heading: '3. Your Rights (POPIA Compliance for South Africa)',
    paragraphs: [
      'Blaka processes personal information in accordance with South Africa’s Protection of Personal Information Act, 2013 (POPIA). You have the right to request access to the personal data we hold about you, request correction of inaccurate information, object to non-essential communications, and request permanent deletion of your account.',
      'You can update your profile details or permanently delete your account directly from Account Settings at any time, or contact our Information Officer at privacy@blaka.co.za for formal POPIA requests.',
    ],
  },
];

export default function PrivacyPolicy({ onBack }: PrivacyPolicyProps) {
  return (
    <div className="min-h-full bg-white text-black">
      {/* Clean Monochrome Page Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-neutral-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <BackButton onClick={onBack} />
          <span className="text-xs font-semibold tracking-wide text-neutral-500 whitespace-nowrap">
            Privacy Policy
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        {/* Title & Last Updated */}
        <section className="space-y-3 pb-8 border-b border-neutral-200">
          <p className="text-xs font-semibold text-neutral-500">
            Last Updated: November 2026
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-black">
            Privacy Policy
          </h1>
          <p className="text-base text-neutral-600 leading-relaxed">
            How Blaka collects, safeguards, and uses your personal information across South Africa.
          </p>
        </section>

        {/* Scrolling Privacy Sections */}
        <article className="space-y-10">
          {PRIVACY_SECTIONS.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-xl font-bold text-black tracking-tight">
                {section.heading}
              </h2>
              <div className="space-y-3">
                {section.paragraphs.map((text, idx) => (
                  <p
                    key={idx}
                    className="text-sm sm:text-base text-neutral-600 leading-relaxed"
                  >
                    {text}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </article>
      </main>
    </div>
  );
}
