import React, { useState } from 'react';

interface TipModalProps {
  isOpen: boolean;
  onClose: () => void;
  creatorName: string;
  onTipSuccess: (amount: string) => void;
}

export default function TipModal({
  isOpen,
  onClose,
  creatorName,
  onTipSuccess,
}: TipModalProps) {
  const [selectedTip, setSelectedTip] = useState<number>(100);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [hasNote, setHasNote] = useState<boolean>(true);
  const [noteText, setNoteText] = useState<string>(
    'Loved your last mecha resin stream! Keep creating.'
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  if (!isOpen) return null;

  const tipPresets = [20, 50, 100, 250, 500, 1000];
  const effectiveAmount = customAmount ? Number(customAmount) : selectedTip;

  const handleSendTip = () => {
    setIsSubmitting(true);
    const amountStr = `R${effectiveAmount}`;
    setTimeout(() => {
      setIsSubmitting(false);
      onTipSuccess(amountStr);
      onClose();
    }, 500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#12151d] text-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl border border-neutral-800 text-left relative flex flex-col">
        {/* Top Mini Header with live session tag */}
        <div className="relative bg-[#1a1f2c] p-4 pb-5 border-b border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-[#ff5a1f]/50">
              <img
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"
                alt={creatorName}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-black text-white">{creatorName}</h4>
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              </div>
              <p className="text-[10px] text-neutral-400">@helen_sculpts â€¢ Mecha Sculptor</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-300 hover:text-white cursor-pointer transition-colors"
          >
            âœ•
          </button>
        </div>

        {/* Modal Main Body */}
        <div className="p-5 space-y-4 bg-[#12151d]">
          <div>
            <h3 className="text-base font-black text-white tracking-tight">Send a tip</h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              Support Helen directly without an auction purchase.
            </p>
          </div>

          {/* Quick Tip Chips (Screen 3 style) */}
          <div className="grid grid-cols-3 gap-2">
            {tipPresets.map((tip) => {
              const isSelected = selectedTip === tip && !customAmount;
              return (
                <button
                  key={tip}
                  onClick={() => {
                    setSelectedTip(tip);
                    setCustomAmount('');
                  }}
                  className={`py-2 text-xs font-black rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#8941FF] border-[#8941FF] text-white shadow-md shadow-[#ff5a1f]/20 scale-[1.02]'
                      : 'bg-[#1b202c] border-neutral-700/60 text-neutral-200 hover:bg-[#232938]'
                  }`}
                >
                  R{tip >= 1000 ? '1,000' : tip}
                </button>
              );
            })}
          </div>

          {/* Custom Amount Input */}
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 text-xs font-bold">
              R
            </span>
            <input
              type="number"
              placeholder="Enter custom amount (e.g. 75)"
              value={customAmount}
              onChange={(e) => {
                setCustomAmount(e.target.value);
                setSelectedTip(0);
              }}
              className="w-full pl-8 pr-3 py-2.5 bg-[#1a1f2c] border border-neutral-700 rounded-xl text-xs font-semibold text-white placeholder-neutral-500 focus:outline-none focus:border-[#8941FF]"
            />
          </div>

          {/* Thank You Note Toggle & Textarea */}
          <div className="space-y-2 pt-1 border-t border-neutral-800">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-neutral-300 flex items-center gap-1 cursor-pointer">
                <span>Add a thank you note</span>
                <span className="text-[10px] text-neutral-500">â™¡</span>
              </label>

              {/* Toggle switch */}
              <button
                type="button"
                onClick={() => setHasNote(!hasNote)}
                className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${
                  hasNote ? 'bg-[#8941FF]' : 'bg-neutral-700'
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
                  className="w-full p-2.5 bg-[#1a1f2c] border border-neutral-700 rounded-xl text-xs text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-[#8941FF] resize-none"
                  placeholder="Leave an encouraging note for the artist..."
                />
                <div className="flex justify-between items-center text-[9px] text-neutral-500 px-1 mt-0.5">
                  <span className="uppercase tracking-wider font-semibold">Public note</span>
                  <span>{noteText.length}/120</span>
                </div>
              </div>
            )}
          </div>

          {/* Orange CTA Button */}
          <button
            onClick={handleSendTip}
            disabled={isSubmitting || effectiveAmount <= 0}
            className="w-full py-3 bg-[#8941FF] hover:bg-[#e04e18] active:scale-[0.98] text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-[#ff5a1f]/20 cursor-pointer flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <span>Processing Tip...</span>
            ) : (
              <>
                <span>R{effectiveAmount} â€¢ Instant Tip</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </>
            )}
          </button>

          {/* Zero Platform Cut Notice */}
          <p className="text-[10px] text-center text-neutral-500">
            Instant payout via platform escrow â€¢ Zero platform cut
          </p>
        </div>
      </div>
    </div>
  );
}
