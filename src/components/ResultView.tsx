import React from 'react';
import { ArrowLeft, Sparkles, Tag, ShieldAlert, ArrowRight, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ScanResultData } from '../types';

interface ResultViewProps {
  result: ScanResultData;
  onBack: () => void;
  onListAuction: (result: ScanResultData) => void;
  isSeller?: boolean;
}

export default function ResultView({
  result,
  onBack,
  onListAuction,
  isSeller = false,
}: ResultViewProps) {
  const isCollectibles = result.mode === 'Collectibles';

  return (
    <div className="min-h-full bg-white text-black flex flex-col items-center justify-between p-4 sm:p-6 pb-28 antialiased selection:bg-black selection:text-white">
      {/* Top Header with Back button */}
      <div className="w-full max-w-md">
        <div className="flex items-center justify-between pt-1">
          <button
            onClick={onBack}
            className="p-2 -ml-2 rounded-full hover:bg-neutral-100 text-black transition-colors cursor-pointer"
            aria-label="Back to scanner"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div className="text-center">
            <span className="text-xs font-black uppercase tracking-widest text-neutral-900 block">
              Blaka Appraisal
            </span>
            <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">
              Market Value in South African Rands (ZAR)
            </span>
          </div>
          <div className="w-6" /> {/* Spacer */}
        </div>
      </div>

      {/* Main Analysis Card with Soft Shadow */}
      <div className="w-full max-w-md my-4 space-y-4">
        {/* Scanned Image Preview Thumbnail */}
        {result.imagePreview && (
          <div className="w-full h-48 sm:h-56 rounded-3xl overflow-hidden bg-neutral-100 border border-neutral-200 relative shadow-sm">
            <img
              src={result.imagePreview}
              alt="Scanned item preview"
              className="w-full h-full object-cover"
            />
            <div className="absolute top-3 left-3 bg-black/80 backdrop-blur-md text-white text-[10px] font-black uppercase px-2.5 py-1 rounded-full flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>Verified Appraisal</span>
            </div>
            <div className="absolute bottom-3 right-3 bg-white/90 backdrop-blur-md text-black text-[10px] font-black px-2.5 py-1 rounded-full shadow-xs">
              ZAR / Rands
            </div>
          </div>
        )}

        {/* Valuation Details Card */}
        <div className="bg-white border border-neutral-200 rounded-3xl p-6 shadow-[0_12px_36px_-8px_rgba(0,0,0,0.08)] space-y-4">
          {/* Low Confidence Score Warning */}
          {result.confidence_score === 'Low' && (
            <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 flex items-start gap-2.5 text-amber-900 animate-fadeIn">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-xs font-bold leading-snug">
                We couldn't verify the exact reference number. Please double-check the model before listing.
              </p>
            </div>
          )}

          {isCollectibles ? (
            /* ========================================================= */
            /* COLLECTIBLES RESULT LAYOUT */
            /* ========================================================= */
            <>
              {/* Header: item_name & reference number */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl sm:text-2xl font-black text-black tracking-tight leading-snug">
                    {result.exact_item_name || result.item_name}
                  </h2>
                </div>

                {/* Badges: market_demand, confidence_score, and reference number */}
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-black text-white rounded-full text-xs font-black tracking-wide">
                    🔥 {result.market_demand || 'HIGH'} DEMAND
                  </span>

                  {result.confidence_score && (
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        result.confidence_score === 'High'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : result.confidence_score === 'Low'
                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                          : 'bg-neutral-100 text-neutral-800 border border-neutral-300'
                      }`}
                    >
                      Confidence: {result.confidence_score}
                    </span>
                  )}

                  {result.reference_number_found && result.reference_number_found !== 'Not visible' && (
                    <span className="px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-800 text-[10px] font-mono font-bold border border-neutral-300">
                      Ref: {result.reference_number_found}
                    </span>
                  )}
                </div>
              </div>

              {/* Large text display for estimated_value in ZAR */}
              <div className="py-2.5 border-y border-neutral-100">
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                  Estimated Real-Time Market Comps (ZAR)
                </p>
                <p className="text-3xl sm:text-4xl font-black text-black tracking-tight mt-0.5 font-mono">
                  {result.estimated_value_zar || result.estimated_value}
                </p>
              </div>

              {/* Gray quote for hype_message */}
              <blockquote className="border-l-2 border-black pl-3.5 italic text-sm text-neutral-700 font-medium leading-relaxed">
                "{result.hype_message}"
              </blockquote>
            </>
          ) : (
            /* ========================================================= */
            /* CLEAROUT RESULT LAYOUT */
            /* ========================================================= */
            <>
              {/* Header: item_type */}
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-black text-black tracking-tight leading-snug">
                  {result.item_type}
                </h2>
                {/* Pill badge for best_bundling_strategy */}
                <div className="pt-1">
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-black text-white rounded-full text-xs font-black tracking-wide">
                    📦 {result.best_bundling_strategy}
                  </span>
                </div>
              </div>

              {/* Pricing comparison */}
              <div className="py-3 border-y border-neutral-100 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-500 font-bold uppercase tracking-wider text-[10px]">
                    Est. Retail Value
                  </span>
                  <span className="line-through text-neutral-400 font-extrabold text-sm font-mono">
                    {result.estimated_retail_value.startsWith('R')
                      ? result.estimated_retail_value
                      : `R ${result.estimated_retail_value}`}
                  </span>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                    Recommended Opening Bid
                  </p>
                  <p className="text-3xl sm:text-4xl font-black text-black tracking-tight mt-0.5 font-mono">
                    {result.clearout_auction_start.startsWith('R')
                      ? result.clearout_auction_start
                      : `R ${result.clearout_auction_start}`}
                  </p>
                </div>
              </div>

              {/* Gray quote for hype_message */}
              <blockquote className="border-l-2 border-black pl-3.5 italic text-sm text-neutral-700 font-medium leading-relaxed">
                "{result.hype_message}"
              </blockquote>
            </>
          )}

          {/* Recent Market Sales / Comps Box (Sources completely hidden) */}
          {result.scrapedComps && result.scrapedComps.length > 0 && (
            <div className="pt-3 border-t border-neutral-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-neutral-500 tracking-wider">
                  Recent Market Sales ({result.scrapedComps.length})
                </span>
                <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Verified Sales</span>
                </span>
              </div>
              <div className="space-y-1.5">
                {result.scrapedComps.map((comp: any) => (
                  <div 
                    key={comp.id}
                    className="p-3 rounded-2xl bg-neutral-50 border border-neutral-200/80 flex items-center justify-between gap-3 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-neutral-900 truncate">
                        {comp.title}
                      </p>
                      <p className="text-[11px] text-neutral-500 line-clamp-1 mt-0.5">
                        {comp.condition || 'Verified pre-owned in collector condition'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono font-black text-sm text-black block">
                        R {comp.priceZAR.toLocaleString()}
                      </span>
                      <span className="text-[9px] text-emerald-600 font-bold block">
                        Sold Price
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Grounded Web Market Reference Sources */}
          {result.groundingSources && result.groundingSources.length > 0 && (
            <div className="pt-3 border-t border-neutral-100 space-y-1.5">
              <span className="text-[10px] font-black uppercase text-neutral-500 tracking-wider block">
                Market Reference Sources ({result.groundingSources.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {result.groundingSources.slice(0, 5).map((src, idx) => (
                  <a
                    key={`${src.uri}-${idx}`}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-[11px] font-semibold transition-colors max-w-full truncate"
                  >
                    <span className="truncate max-w-[200px]">{src.title}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Action Button & Bottom Disclaimer */}
      <div className="w-full max-w-md space-y-3 pt-2">
        {/* Massive black button */}
        <button
          type="button"
          onClick={() => onListAuction(result)}
          className="w-full py-4 px-6 bg-black hover:bg-neutral-900 active:scale-[0.99] text-white rounded-full text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-black/15 transition-all cursor-pointer"
        >
          <Tag className="w-4 h-4" />
          <span>
            {isCollectibles ? 'List on Blaka' : 'Start Clearout Auction'}
          </span>
          <ArrowRight className="w-4 h-4 ml-1" />
        </button>

        {!isSeller && (
          <p className="text-center text-[11px] text-neutral-500 font-bold">
            💡 Tap to activate your instant seller account &amp; launch your live lot!
          </p>
        )}

        {/* Bottom disclaimer in small gray text */}
        <div className="flex items-center justify-center gap-1 text-center pt-1">
          <ShieldAlert className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          <p className="text-[11px] text-neutral-400 font-medium">
            AI estimates are appraised via Gemini. Always verify authenticity before the hammer falls.
          </p>
        </div>
      </div>
    </div>
  );
}
