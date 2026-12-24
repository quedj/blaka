import React, { useState } from 'react';
import { PreBidLot } from '../types';

interface ProductDetailModalProps {
  lot: PreBidLot | null;
  isOpen: boolean;
  onClose: () => void;
  onPreBidSuccess: (lotId: string, amountZAR: number) => void;
  showToast: (msg: string, icon?: string) => void;
}

export default function ProductDetailModal({
  lot,
  isOpen,
  onClose,
  onPreBidSuccess,
  showToast,
}: ProductDetailModalProps) {
  if (!isOpen || !lot) return null;

  const basePrice = lot.startingBidZAR;
  const bidOptions = [basePrice, Math.round(basePrice * 1.2), Math.round(basePrice * 1.45)];
  const [selectedBid, setSelectedBid] = useState<number>(basePrice);
  const [customBid, setCustomBid] = useState<string>('');
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [is3dRotating, setIs3dRotating] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const effectiveBid = customBid ? Number(customBid) : selectedBid;

  const handleConfirmPreBid = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      onPreBidSuccess(lot.id, effectiveBid);
      showToast(`Pre-bid of R${effectiveBid} locked in for ${lot.fullTitle}!`, 'verified');
      onClose();
    }, 600);
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`https://blaka.co.za/lot/${lot.id}`);
      showToast('Lot link copied to clipboard!', 'share');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#fbfbfc] text-[#0d0f14] rounded-3xl max-w-md w-full max-h-[92vh] flex flex-col shadow-2xl border border-neutral-300 overflow-hidden relative">
        {/* Header Bar */}
        <div className="px-4 py-3 bg-white border-b border-neutral-200 flex items-center justify-between shrink-0">
          <button
            onClick={onClose}
            className="flex items-center gap-1 text-xs font-bold text-neutral-800 hover:text-black cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Lot Details</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center text-neutral-600 hover:text-black cursor-pointer"
              title="Share Lot"
            >
              <span className="material-symbols-outlined text-[18px]">share</span>
            </button>
            <button
              onClick={() => {
                setIsSaved(!isSaved);
                showToast(isSaved ? 'Removed from saved lots' : 'Saved to your watchlist!', 'bookmark');
              }}
              className={`w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center cursor-pointer ${
                isSaved ? 'text-[#8941FF]' : 'text-neutral-600 hover:text-black'
              }`}
              title="Save Lot"
            >
              <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: isSaved ? "'FILL' 1" : "'FILL' 0" }}>
                bookmark
              </span>
            </button>
            <div className="w-7 h-7 rounded-full bg-neutral-900 text-white flex items-center justify-center text-[10px] font-bold">
              T
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Edition / Lot Tag */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold tracking-widest text-neutral-500 uppercase">
              {lot.edition}
            </span>
            <span className="text-[10px] font-bold text-neutral-400">
              {lot.scheduleInfo || 'Verified Live Drop'}
            </span>
          </div>

          {/* Hero Image Showcase */}
          <div className="relative rounded-2xl overflow-hidden bg-neutral-950 aspect-square flex items-center justify-center border border-neutral-800 group shadow-inner">
            <img
              src={lot.imageUrl}
              alt={lot.fullTitle}
              className={`w-full h-full object-cover transition-transform duration-700 ${
                is3dRotating ? 'scale-110 rotate-2 filter brightness-110' : 'group-hover:scale-105'
              }`}
            />

            {/* 3D Tour Overlay Pill */}
            <button
              onClick={() => setIs3dRotating(!is3dRotating)}
              className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-black/80 hover:bg-black text-white text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-md border border-white/20 flex items-center gap-1 cursor-pointer shadow-lg"
            >
              <span className="material-symbols-outlined text-[14px] text-[#8941FF]">
                3d_rotation
              </span>
              <span>{is3dRotating ? 'Resting' : '3D Tour'}</span>
            </button>
          </div>

          {/* Title & Badge */}
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#8941FF] block mb-1">
              {lot.badge}
            </span>
            <h2 className="text-xl font-black text-neutral-950 tracking-tight leading-snug">
              {lot.fullTitle}
            </h2>
            <div className="flex items-center gap-2 mt-1.5 text-xs text-neutral-600">
              <span className="font-extrabold text-neutral-900">
                STARTING BID R{lot.startingBidZAR} ZAR
              </span>
              <span>â€¢</span>
              <span>{lot.viewsCount} views</span>
              <span>â€¢</span>
              <span className="text-[#8941FF] font-bold">{lot.preBiddersCount} Pre-bidders</span>
            </div>
          </div>

          {/* Seller Row */}
          <div className="flex items-center justify-between p-3 bg-white rounded-2xl border border-neutral-200">
            <div className="flex items-center gap-3">
              <img
                src={lot.sellerAvatar}
                alt={lot.sellerName}
                className="w-10 h-10 rounded-full object-cover ring-2 ring-[#ff5a1f]/30"
              />
              <div>
                <div className="flex items-center gap-1">
                  <h4 className="text-xs font-bold text-neutral-900">{lot.sellerName}</h4>
                  <span className="material-symbols-outlined text-[14px] text-[#8941FF]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    verified
                  </span>
                </div>
                <p className="text-[10px] text-neutral-500">{lot.sellerHandle} â€¢ {lot.sellerRole}</p>
              </div>
            </div>

            <div className="flex items-center gap-1 text-xs font-black text-neutral-900">
              <span className="text-amber-500">â˜…</span>
              <span>{lot.sellerRating}</span>
            </div>
          </div>

          {/* Archival Overview */}
          <div className="space-y-2">
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-400">
              Archival Overview
            </h3>
            <p className="text-xs text-neutral-700 leading-relaxed">
              {lot.description}
            </p>

            {/* Spec Tags */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {lot.specTags.map((spec) => (
                <span
                  key={spec}
                  className="px-2.5 py-1 rounded-lg bg-neutral-100 text-neutral-800 text-[10px] font-bold border border-neutral-200"
                >
                  âœ“ {spec}
                </span>
              ))}
            </div>
          </div>

          {/* Lock In Maximum Pre-Bid Box */}
          <div className="p-4 bg-white rounded-2xl border-2 border-neutral-900 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-neutral-900">
                Lock In Maximum Pre-Bid
              </h4>
              <span className="text-[9px] font-extrabold text-[#8941FF] uppercase tracking-wider bg-[#8941FF]/10 px-2 py-0.5 rounded-full">
                Guaranteed Time
              </span>
            </div>

            {/* Selector Pills */}
            <div className="grid grid-cols-4 gap-2">
              {bidOptions.map((opt) => (
                <button
                  key={opt}
                  onClick={() => {
                    setSelectedBid(opt);
                    setCustomBid('');
                  }}
                  className={`py-2 text-xs font-extrabold rounded-xl border transition-all cursor-pointer ${
                    selectedBid === opt && !customBid
                      ? 'bg-[#8941FF] border-[#8941FF] text-white shadow-sm'
                      : 'bg-neutral-50 border-neutral-200 text-neutral-800 hover:bg-neutral-100'
                  }`}
                >
                  R{opt}
                </button>
              ))}
              <div className="relative">
                <input
                  type="number"
                  placeholder="Custom"
                  value={customBid}
                  onChange={(e) => setCustomBid(e.target.value)}
                  className={`w-full h-full text-center py-2 text-xs font-extrabold rounded-xl border transition-all outline-none ${
                    customBid
                      ? 'bg-[#8941FF] border-[#8941FF] text-white placeholder-white'
                      : 'bg-neutral-50 border-neutral-200 text-neutral-800 placeholder-neutral-400'
                  }`}
                />
              </div>
            </div>

            {/* Orange CTA Button */}
            <button
              onClick={handleConfirmPreBid}
              disabled={isSubmitting || effectiveBid < basePrice}
              className="w-full py-3 bg-[#8941FF] hover:bg-[#e04e18] active:scale-[0.99] text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-md shadow-[#ff5a1f]/20 cursor-pointer flex items-center justify-center gap-1.5"
            >
              {isSubmitting ? (
                <span>Locking Pre-bid...</span>
              ) : (
                <>
                  <span>Pre-Bid R{effectiveBid}</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </>
              )}
            </button>

            {/* Escrow note */}
            <div className="flex items-center gap-1.5 text-[10px] text-neutral-500 pt-1">
              <span className="material-symbols-outlined text-[14px] text-emerald-600 shrink-0">
                shield
              </span>
              <span>
                <strong>Buyer Escrow Protected</strong> â€¢ Instant refund if outbid before live show. Funds held securely until lot verification.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
