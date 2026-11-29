import React from 'react';
import { ShieldCheck } from 'lucide-react';
import BackButton from './BackButton';

interface BuyerProtectionProps {
  onBack: () => void;
  onOpenDispute: () => void;
}

const COVERED_ITEMS = [
  {
    title: 'Item never arrived',
    detail:
      'If your order is not dispatched or fails to arrive according to verified courier tracking, your full ZAR payment is refunded from Escrow.',
  },
  {
    title: 'Item is significantly not as described',
    detail:
      'If the delivered item arrives damaged, incomplete, or materially different from what was shown during the live broadcast or listing photos.',
  },
  {
    title: 'Counterfeit items',
    detail:
      'Blaka enforces a strict zero-tolerance policy on replicas and fakes. Verified counterfeit claims qualify for full Buyer Protection reimbursement.',
  },
];

export default function BuyerProtection({ onBack, onOpenDispute }: BuyerProtectionProps) {
  return (
    <div className="min-h-full bg-white text-black">
      {/* Clean Monochrome Page Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-neutral-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <BackButton onClick={onBack} />
          <span className="text-xs font-semibold tracking-wide text-neutral-500 whitespace-nowrap">
            Buyer Protection
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        {/* Hero Section */}
        <section className="space-y-5 pb-8 border-b border-neutral-200">
          <div className="w-16 h-16 rounded-2xl bg-black text-white flex items-center justify-center">
            <ShieldCheck className="w-9 h-9 stroke-[2]" aria-hidden="true" />
          </div>
          <div className="space-y-2.5">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-black">
              Shop with Total Confidence.
            </h1>
            <p className="text-base text-neutral-600 leading-relaxed max-w-2xl">
              Every live auction win and instant purchase on Blaka is backed by our South African ZAR Escrow Protection framework.
            </p>
          </div>
        </section>

        {/* The Escrow Promise */}
        <section className="p-6 rounded-xl bg-neutral-100 border border-neutral-200 space-y-2.5">
          <h2 className="text-xl font-bold text-black tracking-tight">The Escrow Promise</h2>
          <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
            When you pay for an item on Blaka, your funds are never sent immediately to the seller. Instead, payment is held securely in Blaka Escrow until the courier delivers your parcel and you confirm delivery. If anything goes wrong, funds remain locked while our Trust &amp; Safety team investigates.
          </p>
        </section>

        {/* What's Covered */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-black tracking-tight">What&apos;s Covered</h2>
          <ul className="space-y-4 list-disc pl-5 marker:text-black">
            {COVERED_ITEMS.map((item) => (
              <li key={item.title} className="pl-1 space-y-1">
                <p className="text-base font-bold text-black">{item.title}</p>
                <p className="text-sm text-neutral-600 leading-relaxed">{item.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* CTA */}
        <section className="pt-4 border-t border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-neutral-600">
            Have an issue with a recent order? Report it within 48 hours of delivery.
          </p>
          <button
            type="button"
            onClick={onOpenDispute}
            className="w-full sm:w-auto px-7 py-3.5 min-h-[44px] rounded-lg bg-black hover:bg-neutral-800 active:bg-neutral-900 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Open a Dispute
          </button>
        </section>
      </main>
    </div>
  );
}
