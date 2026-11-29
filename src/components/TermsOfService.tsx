import React from 'react';
import BackButton from './BackButton';

interface TermsOfServiceProps {
  onBack: () => void;
}

const TERMS_SECTIONS = [
  {
    heading: '1. Acceptance of Terms',
    paragraphs: [
      'By creating an account, watching a live drop, placing a bid, or listing items on Blaka, you agree to be bound by these Terms of Service and all applicable South African e-commerce and consumer protection laws. If you do not agree to these terms, you must discontinue use of the platform immediately.',
      'We may revise these Terms periodically as new auction formats, escrow rules, or shipping partners are introduced. Continued participation on Blaka following an update constitutes acceptance of the revised Terms.',
    ],
  },
  {
    heading: '2. Seller Obligations (Shipping & Authenticity)',
    paragraphs: [
      'All sellers must complete identity verification (KYC) and Seller Onboarding before hosting live broadcasts or publishing fixed-price listings. Sellers warrant that every item offered is 100% authentic, legally owned, and accurately represented on camera, including any wear, defects, or missing accessories.',
      'Once an item sells and Escrow payment is confirmed, sellers must package the order securely and dispatch it within 48 business hours using an approved tracked partner such as PUDO or The Courier Guy. Valid tracking details must be recorded inside Seller Studio.',
    ],
  },
  {
    heading: '3. Buyer Obligations (Payment & Escrow)',
    paragraphs: [
      'Every live auction bid and timed auction offer submitted by a verified buyer is a binding legal commitment to purchase the item at the winning ZAR amount plus applicable delivery fees. Non-payment or repeated bid retraction may result in account restriction.',
      'Payments are processed in South African Rand (ZAR) and held in Blaka Escrow until delivery is confirmed. Buyers are responsible for inspecting delivered parcels promptly and raising any claim within 48 hours of confirmed courier delivery.',
    ],
  },
  {
    heading: '4. Prohibited Items (Counterfeits, Weapons)',
    paragraphs: [
      'Blaka strictly prohibits the listing, promotion, or sale of counterfeit goods, replicas, unauthorized knockoffs, stolen property, firearms, ammunition, weapons, illegal substances, hazardous materials, or any item restricted under South African law.',
      'Any account found attempting to list prohibited or counterfeit merchandise faces immediate listing removal, Escrow freeze, forfeiture of seller privileges, and permanent account termination.',
    ],
  },
  {
    heading: '5. Dispute Resolution',
    paragraphs: [
      'If a buyer reports that an item never arrived, arrived counterfeit, or is significantly not as described, Blaka Escrow holds the disputed funds while our Trust & Safety team reviews broadcast recordings, waybill scans, and photographic evidence from both parties.',
      'Blaka will issue a binding administrative determination to either refund the buyer in full or release Escrow proceeds to the seller. Any unresolved legal dispute arising under these Terms shall be governed by the laws of the Republic of South Africa.',
    ],
  },
];

export default function TermsOfService({ onBack }: TermsOfServiceProps) {
  return (
    <div className="min-h-full bg-white text-black">
      {/* Clean Monochrome Page Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-neutral-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <BackButton onClick={onBack} />
          <span className="text-xs font-semibold tracking-wide text-neutral-500 whitespace-nowrap">
            Terms of Service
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
            Terms of Service
          </h1>
          <p className="text-base text-neutral-600 leading-relaxed">
            Please read these terms carefully before bidding, purchasing, or hosting live auctions on Blaka.
          </p>
        </section>

        {/* Scrolling Legal Sections */}
        <article className="space-y-10">
          {TERMS_SECTIONS.map((section) => (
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
