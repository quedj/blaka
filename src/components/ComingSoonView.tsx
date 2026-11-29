import React from 'react';

interface ComingSoonViewProps {
  featureName?: string;
  onBack: () => void;
}

export default function ComingSoonView({ featureName = 'This Feature', onBack }: ComingSoonViewProps) {
  return (
    <div className="min-h-full bg-white text-black flex flex-col items-center justify-center p-6 text-center antialiased">
      <div className="max-w-md w-full bg-neutral-50 rounded-3xl border border-neutral-200 p-8 shadow-xs space-y-4">
        <div className="w-16 h-16 rounded-full bg-black text-white flex items-center justify-center text-3xl mx-auto shadow-sm">
          <span className="material-symbols-outlined text-[32px]">hourglass_empty</span>
        </div>

        <div>
          <span className="text-[10px] font-black uppercase text-[#14532D] tracking-widest block">
            IN ACTIVE DEVELOPMENT
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-neutral-950 mt-1">
            {featureName} Coming Soon
          </h2>
          <p className="text-xs text-neutral-600 mt-2 leading-relaxed">
            We are polishing this module to match Blaka's production standards. Please return to explore live drops, timed auctions, or your storefront.
          </p>
        </div>

        <button
          onClick={onBack}
          className="w-full py-3 bg-black hover:bg-neutral-800 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span>Go Back</span>
        </button>
      </div>
    </div>
  );
}
