import React from 'react';
import { Camera, Layers, TrendingUp, Info } from 'lucide-react';
import BackButton from './BackButton';

interface AIScannerGuideProps {
  onBack: () => void;
  onOpenScanner?: () => void;
}

const STEPS = [
  {
    number: '01',
    title: 'Step 1',
    instruction: 'Snap a clear photo of the front, back, and any serial numbers or tags.',
    detail:
      'Use bright, even natural light on a plain surface. Close-up shots of stamps, stitching, hallmarks, or box labels help the scanner identify exact editions.',
    icon: Camera,
  },
  {
    number: '02',
    title: 'Step 2',
    instruction: 'Select your category (Vault, The Market, Motors).',
    detail:
      'Choosing the right Blaka category narrows model matching to the most relevant South African and global collector databases.',
    icon: Layers,
  },
  {
    number: '03',
    title: 'Step 3',
    instruction: 'Review the live market comps and estimated ZAR value.',
    detail:
      'Compare recent realized auction prices, check estimated condition grades, and use the suggested ZAR range to bid or set your reserve price with confidence.',
    icon: TrendingUp,
  },
];

export default function AIScannerGuide({ onBack, onOpenScanner }: AIScannerGuideProps) {
  return (
    <div className="min-h-full bg-white text-black">
      {/* Clean Monochrome Page Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-neutral-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <BackButton onClick={onBack} />
          <span className="text-xs font-semibold tracking-wide text-neutral-500 whitespace-nowrap">
            AI Scanner Guide
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        {/* Header */}
        <section className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-black">
            Master the AI Scanner.
          </h1>
          <p className="text-base text-neutral-600 leading-relaxed max-w-2xl">
            Identify rare collectibles, inspect market history, and estimate ZAR value in three straightforward steps before you bid or list.
          </p>
        </section>

        {/* 3 Instructional Steps */}
        <section className="space-y-4">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.number}
                className="p-6 rounded-xl bg-white border border-neutral-200 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-mono font-bold text-neutral-500 tabular-nums">
                      {step.number}
                    </span>
                    <h2 className="text-sm font-bold text-black">{step.title}</h2>
                  </div>
                  <Icon className="w-5 h-5 text-black shrink-0" aria-hidden="true" />
                </div>

                <p className="text-lg font-bold text-black leading-snug">
                  {step.instruction}
                </p>

                <p className="text-sm text-neutral-600 leading-relaxed">
                  {step.detail}
                </p>
              </article>
            );
          })}
        </section>

        {/* Optional Action */}
        {onOpenScanner && (
          <div>
            <button
              type="button"
              onClick={onOpenScanner}
              className="w-full sm:w-auto px-6 py-3 min-h-[44px] rounded-lg bg-black hover:bg-neutral-800 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Launch AI Scanner
            </button>
          </div>
        )}

        {/* Gray Disclaimer Box */}
        <section
          aria-label="Valuation Disclaimer"
          className="p-5 sm:p-6 rounded-xl bg-neutral-100 border border-neutral-200 flex items-start gap-3.5"
        >
          <Info className="w-5 h-5 text-black shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-black">Important Valuation Notice</h3>
            <p className="text-sm text-neutral-600 leading-relaxed">
              AI estimates are provided for guidance only and reflect available historical market data. Professional third-party grading and physical authentication are strongly recommended for high-value items, fine watches, rare sneakers, and investment-grade collectibles.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
