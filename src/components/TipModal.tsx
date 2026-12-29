import React, { useState } from 'react';
import { initializePaystackPayment, verifyPaystackPayment } from '../services/apiClient';

interface TipModalProps {
  isOpen: boolean;
  onClose: () => void;
  creatorName: string;
  creatorHandle?: string;
  onTipSuccess: (amount: string) => void;
}

export default function TipModal({
  isOpen,
  onClose,
  creatorName,
  creatorHandle,
  onTipSuccess,
}: TipModalProps) {
  const [selectedTip, setSelectedTip] = useState<number>(100);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [hasNote, setHasNote] = useState<boolean>(true);
  const [noteText, setNoteText] = useState<string>(
    'Loved your live session! Keep creating.'
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const tipPresets = [20, 50, 100, 250, 500, 1000];
  const effectiveAmount = customAmount ? Number(customAmount) : selectedTip;
  const resolvedHandle =
    creatorHandle ||
    `@${creatorName.toLowerCase().replace(/[^a-z0-9_]+/g, '_')}`;

  const handleSendTip = async () => {
    if (isSubmitting || !Number.isFinite(effectiveAmount) || effectiveAmount < 5) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const init = await initializePaystackPayment({
        paymentType: 'donation',
        amountZAR: Math.round(effectiveAmount),
        recipientHandle: resolvedHandle,
        recipientName: creatorName,
        title: `Direct Donation to ${creatorName}`,
        note: hasNote ? noteText.trim() : '',
      });

      if (!init.ok || !init.reference) {
        setErrorMsg(init.error || 'Please log in to donate via Paystack.');
        setIsSubmitting(false);
        return;
      }

      if (init.mode !== 'sandbox' && init.authorizationUrl) {
        window.open(init.authorizationUrl, '_blank', 'noopener,noreferrer');
      }

      const verified = await verifyPaystackPayment(init.reference);
      if (!verified.ok) {
        setErrorMsg(verified.error || 'Paystack verification pending.');
        setIsSubmitting(false);
        return;
      }

      setIsSubmitting(false);
      onTipSuccess(`R${Math.round(effectiveAmount)}`);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to process donation right now.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#0D0D12] text-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl border border-white/15 text-left relative flex flex-col">
        {/* Top Mini Header */}
        <div className="relative bg-[#14141C] p-4 pb-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-[#CCFF00]/60">
              <img
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"
                alt={creatorName}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-black text-white">{creatorName}</h4>
                <span className="w-2 h-2 rounded-full bg-[#CCFF00]" />
              </div>
              <p className="text-[10px] text-white/60">{resolvedHandle} · Paystack Direct</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white cursor-pointer transition-colors"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Modal Main Body */}
        <div className="p-5 space-y-4 bg-[#0D0D12]">
          <div>
            <h3 className="text-base font-black text-white tracking-tight">Send a Direct Donation</h3>
            <p className="text-xs text-white/65 mt-0.5">
              Paid via Paystack directly into {creatorName}&apos;s Blaka account — no escrow hold.
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-red-500/15 border border-red-500/40 px-3 py-2 text-[11px] font-bold text-red-200">
              {errorMsg}
            </div>
          )}

          {/* Quick Tip Chips */}
          <div className="grid grid-cols-3 gap-2">
            {tipPresets.map((tip) => {
              const isSelected = selectedTip === tip && !customAmount;
              return (
                <button
                  key={tip}
                  type="button"
                  onClick={() => {
                    setSelectedTip(tip);
                    setCustomAmount('');
                  }}
                  className={`py-2 text-xs font-black rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#CCFF00] border-[#CCFF00] text-[#000000] scale-[1.02]'
                      : 'bg-[#171720] border-white/10 text-white/85 hover:border-[#CCFF00]/50'
                  }`}
                >
                  R{tip >= 1000 ? '1,000' : tip}
                </button>
              );
            })}
          </div>

          {/* Custom Amount Input */}
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/50 text-xs font-bold">
              R
            </span>
            <input
              type="number"
              min={5}
              placeholder="Enter custom amount (e.g. 75)"
              value={customAmount}
              onChange={(e) => {
                setCustomAmount(e.target.value);
                setSelectedTip(0);
              }}
              className="w-full pl-8 pr-3 py-2.5 bg-[#171720] border border-white/15 rounded-xl text-xs font-semibold text-white placeholder-white/40 focus:outline-none focus:border-[#CCFF00]"
            />
          </div>

          {/* Thank You Note Toggle & Textarea */}
          <div className="space-y-2 pt-1 border-t border-white/10">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-white/80 flex items-center gap-1 cursor-pointer">
                <span>Add a shoutout note</span>
              </label>

              <button
                type="button"
                onClick={() => setHasNote(!hasNote)}
                className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${
                  hasNote ? 'bg-[#8941FF]' : 'bg-white/20'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                    hasNote ? 'translate-x-4' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {hasNote && (
              <div className="relative">
                <textarea
                  rows={2}
                  maxLength={120}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  className="w-full p-2.5 bg-[#171720] border border-white/15 rounded-xl text-xs text-white placeholder-white/40 focus:outline-none focus:border-[#CCFF00] resize-none"
                  placeholder="Leave an encouraging note for the creator..."
                />
                <div className="flex justify-between items-center text-[9px] text-white/45 px-1 mt-0.5">
                  <span className="uppercase tracking-wider font-semibold">Public note</span>
                  <span>{noteText.length}/120</span>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleSendTip}
            disabled={isSubmitting || effectiveAmount < 5}
            className="w-full py-3 bg-[#CCFF00] hover:bg-white disabled:opacity-50 active:scale-[0.98] text-[#000000] font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg cursor-pointer flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <span>Processing via Paystack...</span>
            ) : (
              <>
                <span>Pay R{effectiveAmount} via Paystack</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </>
            )}
          </button>

          <p className="text-[10px] text-center text-white/55 leading-relaxed">
            Direct to creator&apos;s Blaka account · No escrow · Payouts every Monday 00:00 AM
          </p>
        </div>
      </div>
    </div>
  );
}
