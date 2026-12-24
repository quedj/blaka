import React from 'react';
import { AppView, CurrentUser } from '../types';

interface ProfilePageProps {
  currentUser?: CurrentUser;
  onNavigateHome: () => void;
  onNavigate: (view: AppView) => void;
  onBecomeSeller: () => void;
  showToast: (msg: string, icon?: string) => void;
  isModal?: boolean;
  onCloseModal?: () => void;
  onSignOut?: () => void;
  onOpenRateBlaka?: () => void;
}

export default function ProfilePage({
  currentUser,
  onNavigateHome,
  onNavigate,
  onBecomeSeller,
  showToast,
  isModal = false,
  onCloseModal,
  onSignOut,
  onOpenRateBlaka,
}: ProfilePageProps) {
  const handleNav = (targetView: AppView) => {
    if (onCloseModal) onCloseModal();
    onNavigate(targetView);
  };

  const displayName =
    currentUser?.name ||
    currentUser?.handle?.replace(/^@+/, '') ||
    'Guest';
  const displayInitial = (displayName.charAt(0) || 'S').toUpperCase();
  const followingCount = currentUser?.followingCount ?? 0;

  const content = (
    <div className="w-full max-w-md bg-white rounded-3xl border border-neutral-200 shadow-xl overflow-hidden flex flex-col font-sans select-none animate-fadeIn">
      {/* Top Header / Profile Info */}
      <div className="p-5 border-b border-neutral-100 flex items-center justify-between">
        <div
          onClick={() => handleNav('account-settings')}
          className="flex items-center gap-3.5 cursor-pointer group flex-1"
        >
          {/* Circular Avatar */}
          <div className="w-14 h-14 rounded-full bg-[#8941FF] text-white font-black text-2xl flex items-center justify-center shrink-0 shadow-sm ring-4 ring-[#ff5a1f]/10">
            {displayInitial}
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-black text-neutral-950 group-hover:text-[#8941FF] transition-colors truncate">
              {displayName}
            </h2>
            <div className="flex items-center gap-1.5 text-xs text-neutral-500 font-bold mt-0.5">
              <span><strong>{followingCount}</strong> following</span>
              <span>|</span>
              <span><strong>0</strong> followers</span>
            </div>
          </div>
        </div>

        <button
          onClick={() => handleNav('account-settings')}
          className="text-neutral-400 hover:text-neutral-900 cursor-pointer p-1"
          title="Account details"
        >
          <span className="material-symbols-outlined text-[20px]">chevron_right</span>
        </button>

        {isModal && onCloseModal && (
          <button
            onClick={onCloseModal}
            className="ml-2 w-7 h-7 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center cursor-pointer text-xs"
          >
            âœ•
          </button>
        )}
      </div>

      {/* Grid of Quick Action Cards (Matching image_40196336.png) */}
      <div className="p-4 border-b border-neutral-100">
        <div className="grid grid-cols-3 gap-2.5">
          {/* 1. Refer friends */}
          <button
            onClick={() => handleNav('refer-friends')}
            className="h-24 p-2 rounded-2xl border border-neutral-200 hover:border-neutral-400 hover:bg-neutral-50/70 transition-all flex flex-col items-center justify-center text-center cursor-pointer group shadow-2xs"
          >
            <span className="material-symbols-outlined text-2xl text-neutral-800 group-hover:text-[#8941FF] mb-1 transition-colors">
              featured_seasonal_and_gifts
            </span>
            <span className="text-[11px] font-bold text-neutral-800 leading-tight">
              Refer friends
            </span>
          </button>

          {/* 2. Become a Seller */}
          <button
            onClick={() => handleNav('seller-onboarding')}
            className="h-24 p-2 rounded-2xl border border-neutral-200 hover:border-[#8941FF] hover:bg-amber-50/40 transition-all flex flex-col items-center justify-center text-center cursor-pointer group shadow-2xs"
          >
            <span className="material-symbols-outlined text-2xl text-neutral-800 group-hover:text-[#8941FF] mb-1 transition-colors">
              storefront
            </span>
            <span className="text-[11px] font-bold text-neutral-800 leading-tight">
              Become a Seller
            </span>
          </button>

          {/* 3. Payments & Shipping */}
          <button
            onClick={() => handleNav('payments-shipping')}
            className="h-24 p-2 rounded-2xl border border-neutral-200 hover:border-neutral-400 hover:bg-neutral-50/70 transition-all flex flex-col items-center justify-center text-center cursor-pointer group shadow-2xs"
          >
            <span className="material-symbols-outlined text-2xl text-neutral-800 group-hover:text-[#8941FF] mb-1 transition-colors">
              credit_card
            </span>
            <span className="text-[11px] font-bold text-neutral-800 leading-tight">
              Payments &amp; Shipping
            </span>
          </button>

          {/* 4. Saved */}
          <button
            onClick={() => handleNav('saved')}
            className="h-24 p-2 rounded-2xl border border-neutral-200 hover:border-neutral-400 hover:bg-neutral-50/70 transition-all flex flex-col items-center justify-center text-center cursor-pointer group shadow-2xs"
          >
            <span className="material-symbols-outlined text-2xl text-neutral-800 group-hover:text-[#8941FF] mb-1 transition-colors">
              bookmark
            </span>
            <span className="text-[11px] font-bold text-neutral-800 leading-tight">
              Saved
            </span>
          </button>

          {/* 5. Offers */}
          <button
            onClick={() => handleNav('offers')}
            className="h-24 p-2 rounded-2xl border border-neutral-200 hover:border-neutral-400 hover:bg-neutral-50/70 transition-all flex flex-col items-center justify-center text-center cursor-pointer group shadow-2xs"
          >
            <span className="material-symbols-outlined text-2xl text-neutral-800 group-hover:text-[#8941FF] mb-1 transition-colors">
              percent
            </span>
            <span className="text-[11px] font-bold text-neutral-800 leading-tight">
              Offers
            </span>
          </button>

          {/* 6. Purchases */}
          <button
            onClick={() => handleNav('purchases')}
            className="h-24 p-2 rounded-2xl border border-neutral-200 hover:border-neutral-400 hover:bg-neutral-50/70 transition-all flex flex-col items-center justify-center text-center cursor-pointer group shadow-2xs"
          >
            <span className="material-symbols-outlined text-2xl text-neutral-800 group-hover:text-[#8941FF] mb-1 transition-colors">
              shopping_bag
            </span>
            <span className="text-[11px] font-bold text-neutral-800 leading-tight">
              Purchases
            </span>
          </button>

          {/* 7. Account Health */}
          <button
            onClick={() => handleNav('account-health')}
            className="h-24 p-2 rounded-2xl border border-neutral-200 hover:border-neutral-400 hover:bg-neutral-50/70 transition-all flex flex-col items-center justify-center text-center cursor-pointer group shadow-2xs"
          >
            <span className="material-symbols-outlined text-2xl text-neutral-800 group-hover:text-[#8941FF] mb-1 transition-colors">
              shield
            </span>
            <span className="text-[11px] font-bold text-neutral-800 leading-tight">
              Account Health
            </span>
          </button>
        </div>
      </div>

      {/* Secondary List Links (Friends, Settings, Help & Legal) */}
      <div className="divide-y divide-neutral-100 p-2">
        {/* Friends */}
        <button
          onClick={() => handleNav('friends')}
          className="w-full p-3 flex items-center justify-between hover:bg-neutral-50 rounded-xl transition-colors cursor-pointer text-left"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-xl text-neutral-800">forum</span>
            <span className="text-xs font-bold text-neutral-900">Friends</span>
          </div>
          <span className="material-symbols-outlined text-[18px] text-neutral-400">chevron_right</span>
        </button>

        {/* Account Settings */}
        <button
          onClick={() => handleNav('account-settings')}
          className="w-full p-3 flex items-center justify-between hover:bg-neutral-50 rounded-xl transition-colors cursor-pointer text-left"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-xl text-neutral-800">settings</span>
            <span className="text-xs font-bold text-neutral-900">Account Settings</span>
          </div>
          <span className="material-symbols-outlined text-[18px] text-neutral-400">chevron_right</span>
        </button>

        {/* Rate Blaka */}
        {onOpenRateBlaka && (
          <button
            onClick={() => {
              if (onCloseModal) onCloseModal();
              onOpenRateBlaka();
            }}
            className="w-full p-3 flex items-center justify-between hover:bg-neutral-50 rounded-xl transition-colors cursor-pointer text-left"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-xl text-[#8941FF]">star_rate</span>
              <span className="text-xs font-bold text-neutral-900">Rate Blaka</span>
            </div>
            <span className="material-symbols-outlined text-[18px] text-neutral-400">chevron_right</span>
          </button>
        )}

        {/* Help & Legal */}
        <button
          onClick={() => handleNav('help-legal')}
          className="w-full p-3 flex items-center justify-between hover:bg-neutral-50 rounded-xl transition-colors cursor-pointer text-left"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-xl text-neutral-800">info</span>
            <span className="text-xs font-bold text-neutral-900">Help &amp; Legal</span>
          </div>
          <span className="material-symbols-outlined text-[18px] text-neutral-400">chevron_right</span>
        </button>
      </div>

      {/* Bottom Sign Out Bar (Matching image_40196336.png) */}
      <div className="p-3 border-t border-neutral-100 bg-neutral-50/60">
        <button
          onClick={() => {
            if (onSignOut) {
              onSignOut();
            } else {
              showToast('Signed out of session. Session reset.', 'logout');
              onNavigateHome();
            }
            if (onCloseModal) onCloseModal();
          }}
          className="w-full py-2.5 px-4 rounded-xl border border-neutral-300 hover:bg-neutral-100 text-neutral-800 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">logout</span>
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-start justify-end p-2 sm:p-4 bg-black/50 backdrop-blur-xs animate-fadeIn">
        <div className="mt-12 mr-2 w-full max-w-sm">
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#fbfbfc] p-4 sm:p-8 flex items-center justify-center pb-24">
      {content}
    </div>
  );
}
