import React, { useState } from 'react';
import { UserRole } from '../types';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (role: UserRole) => void;
  showToast: (msg: string, icon?: string) => void;
}

export default function OnboardingModal({
  isOpen,
  onClose,
  onComplete,
  showToast,
}: OnboardingModalProps) {
  const [role, setRole] = useState<UserRole>('buyer');
  const [step, setStep] = useState<number>(1);
  const [sellerName, setSellerName] = useState('thulaniram');
  const [sellerCategory, setSellerCategory] = useState('3D Prints & Art');
  const [isKycSubmitted, setIsKycSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleFinishBuyer = () => {
    showToast('Welcome to ShopX! $10 bonus credit added to your wallet.', 'celebration');
    onComplete('buyer');
    onClose();
  };

  const handleFinishSeller = () => {
    setIsKycSubmitted(true);
    setTimeout(() => {
      showToast('Seller KYC verified! Agora broadcaster studio unlocked.', 'verified');
      onComplete('seller');
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl relative text-neutral-900">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-500 hover:text-black cursor-pointer"
        >
          ✕
        </button>

        {step === 1 && (
          <div>
            <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-2xl flex items-center justify-center text-2xl mb-3 font-bold">
              ⚡
            </div>
            <h2 className="text-xl font-black tracking-tight text-neutral-900">Welcome to ShopX</h2>
            <p className="text-xs text-neutral-500 mt-1 mb-5">
              The premier live shopping platform for high-energy drop auctions &amp; phygital commerce.
            </p>

            <div className="space-y-3 mb-6">
              <div
                onClick={() => setRole('buyer')}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center gap-3.5 ${
                  role === 'buyer'
                    ? 'border-amber-400 bg-amber-50/60 shadow-xs'
                    : 'border-neutral-200 hover:border-neutral-300'
                }`}
              >
                <span className="text-2xl">🛍️</span>
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-neutral-900">I want to Discover &amp; Bid (Buyer)</h4>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    Watch TikTok-style live drops, place sudden death bids, and receive instant digital models.
                  </p>
                </div>
                {role === 'buyer' && <span className="text-amber-600 font-bold">✓</span>}
              </div>

              <div
                onClick={() => setRole('seller')}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center gap-3.5 ${
                  role === 'seller'
                    ? 'border-amber-400 bg-amber-50/60 shadow-xs'
                    : 'border-neutral-200 hover:border-neutral-300'
                }`}
              >
                <span className="text-2xl">🎙️</span>
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-neutral-900">I want to Host Shows &amp; Sell (Creator KYC)</h4>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    Broadcast mobile video with Agora, run sudden death timers, and receive automated escrow splits.
                  </p>
                </div>
                {role === 'seller' && <span className="text-amber-600 font-bold">✓</span>}
              </div>
            </div>

            <button
              onClick={() => setStep(2)}
              className="w-full py-3 bg-neutral-900 hover:bg-black text-white font-bold text-xs rounded-full transition-all cursor-pointer"
            >
              Continue as {role === 'buyer' ? 'Buyer' : 'Seller'}
            </button>
          </div>
        )}

        {step === 2 && role === 'buyer' && (
          <div>
            <h3 className="text-lg font-black text-neutral-900">Personalize Your Feed</h3>
            <p className="text-xs text-neutral-500 mt-1 mb-4">
              Select categories you like so we curate the best live rooms for your discovery feed.
            </p>

            <div className="grid grid-cols-2 gap-2 mb-6 text-xs">
              {['3D Prints & STL', 'Toys & Nerf Blasters', 'Everyday Electronics', 'Luxury Bags', 'Art & Sculptures', 'Action Figures'].map((cat) => (
                <div key={cat} className="p-2.5 rounded-xl border border-neutral-200 bg-neutral-50 font-semibold text-neutral-700 flex items-center justify-between">
                  <span>{cat}</span>
                  <span className="text-amber-500">✓</span>
                </div>
              ))}
            </div>

            <div className="bg-amber-100 p-3 rounded-2xl border border-amber-300 flex items-center gap-2 mb-5">
              <span className="text-xl">🎁</span>
              <span className="text-xs font-bold text-amber-900">
                You received $10.00 in welcome pre-bid credits!
              </span>
            </div>

            <button
              onClick={handleFinishBuyer}
              className="w-full py-3 bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs rounded-full transition-all cursor-pointer shadow-sm"
            >
              Start Exploring Live Rooms
            </button>
          </div>
        )}

        {step === 2 && role === 'seller' && (
          <div>
            <h3 className="text-lg font-black text-neutral-900">Seller KYC &amp; Broadcaster Setup</h3>
            <p className="text-xs text-neutral-500 mt-1 mb-4">
              Platform identity verification required before hosting live drop auctions.
            </p>

            <div className="space-y-3 mb-5 text-xs">
              <div>
                <label className="text-[11px] font-bold text-neutral-600 block mb-1">Seller Brand / Store Name</label>
                <input
                  type="text"
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-neutral-600 block mb-1">Primary Product Focus</label>
                <select
                  value={sellerCategory}
                  onChange={(e) => setSellerCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl font-bold"
                >
                  <option>3D Prints &amp; Art</option>
                  <option>Everyday Electronics &amp; Lights</option>
                  <option>Toys &amp; Collectibles</option>
                  <option>Luxury Goods &amp; Phygitals</option>
                </select>
              </div>

              <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-600">
                <span className="font-bold text-neutral-900 block mb-1">Agora Studio Permissions</span>
                <span className="text-[11px]">Hardware camera &amp; audio mixer authorized for live broadcasting.</span>
              </div>
            </div>

            <button
              onClick={handleFinishSeller}
              disabled={isKycSubmitted}
              className="w-full py-3 bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs rounded-full transition-all cursor-pointer shadow-sm flex items-center justify-center gap-2"
            >
              {isKycSubmitted ? (
                <>
                  <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  <span>Verifying KYC with Stripe...</span>
                </>
              ) : (
                <span>Submit KYC &amp; Activate Broadcaster Studio</span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
