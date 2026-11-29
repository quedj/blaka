import React from 'react';
import BackButton from './BackButton';

interface AboutUsProps {
  onBack: () => void;
}

const STATS = [
  { value: '50,000+', label: 'Users' },
  { value: 'R10M+', label: 'Escrow Protected' },
  { value: '7', label: 'Categories' },
];

export default function AboutUs({ onBack }: AboutUsProps) {
  return (
    <div className="min-h-full bg-white text-black">
      {/* Clean Monochrome Page Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-neutral-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <BackButton onClick={onBack} />
          <span className="text-xs font-semibold tracking-wide text-neutral-500 whitespace-nowrap">
            About Us
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-12">
        {/* Hero */}
        <section className="space-y-4 pb-10 border-b border-neutral-200">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-black leading-[1.1] [text-wrap:balance]">
            Blaka. Where X is the rare item hard to find.
          </h1>
        </section>

        {/* Our Mission */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold tracking-wide text-neutral-500">
            Our Mission
          </h2>
          <p className="text-lg sm:text-xl text-neutral-800 leading-relaxed font-medium">
            To turn the thrill of the hunt into a live, interactive experience. We empower creators, vendors, and collectors to buy and sell rare items with absolute trust.
          </p>
        </section>

        {/* The Stats */}
        <section aria-label="Platform Statistics" className="pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {STATS.map((stat) => (
              <div
                key={stat.label}
                className="p-6 rounded-xl bg-neutral-100 border border-neutral-200 space-y-1.5"
              >
                <p className="text-3xl sm:text-4xl font-bold tracking-tight text-black tabular-nums">
                  {stat.value}
                </p>
                <p className="text-sm font-medium text-neutral-600">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Quiet Editorial Note */}
        <section className="pt-8 border-t border-neutral-200 space-y-2">
          <h2 className="text-lg font-bold text-black">Built for Collectors across South Africa</h2>
          <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
            From limited sneakers, fine watches, and archive streetwear in The Vault to independent studios in Creatives, Motors, Tech, The Market, and Clearout, every transaction is backed by real-time video verification and ZAR escrow protection.
          </p>
        </section>
      </main>
    </div>
  );
}
