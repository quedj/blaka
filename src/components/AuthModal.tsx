import React, { useEffect, useState } from 'react';
import { SignIn, SignUp } from '@clerk/react';
import { X, KeyRound } from 'lucide-react';
import { CurrentUser, UserRole } from '../types';
import { isClerkConfigured, useAppUser } from '../services/clerkAuth';
import { DEMO_ACCOUNTS, saveDemoSession } from '../services/demoAccounts';
import { BlakaMascot, BlakaSingleColorLogo } from './BlakaMascots';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'login' | 'signup';
  onLoginSuccess: (
    user: CurrentUser,
    role: UserRole,
    options?: { isNewSignup?: boolean }
  ) => void;
  showToast: (msg: string, icon?: string) => void;
  onBrowseDrops?: () => void;
  onPendingVerificationChange?: (email: string | null) => void;
  onGuestAccess?: (email: string) => void;
}

export default function AuthModal({
  isOpen,
  onClose,
  initialTab = 'login',
  onLoginSuccess,
  showToast,
  onBrowseDrops,
}: AuthModalProps) {
  const [tab, setTab] = useState<'login' | 'signup'>(initialTab);
  const { isLoaded, isSignedIn, clerkEnabled } = useAppUser();
  const clerkReady = clerkEnabled || isClerkConfigured();
  const [clerkTimedOut, setClerkTimedOut] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!isOpen || !clerkReady || isLoaded) {
      setClerkTimedOut(false);
      return;
    }
    const timer = window.setTimeout(() => setClerkTimedOut(true), 8000);
    return () => window.clearTimeout(timer);
  }, [isOpen, clerkReady, isLoaded]);

  useEffect(() => {
    if (isOpen && isSignedIn) {
      onClose();
    }
  }, [isOpen, isSignedIn, onClose]);

  if (!isOpen) return null;

  const clerkAppearance = {
    variables: {
      colorPrimary: '#CCFF00',
      colorTextOnPrimaryBackground: '#000000',
      colorBackground: '#0E0E13',
      colorInputBackground: '#18181F',
      colorNeutral: '#FFFFFF',
      colorText: '#FFFFFF',
      colorTextSecondary: '#E4E4E4',
      colorInputText: '#FFFFFF',
      borderRadius: '0.75rem',
    },
    elements: {
      rootBox: 'w-full',
      cardBox: 'w-full shadow-none border-0 bg-transparent',
      card: 'w-full shadow-none border-0 bg-transparent p-0',
      headerTitle: 'hidden',
      headerSubtitle: 'hidden',
      formButtonPrimary:
        '!bg-[#CCFF00] hover:!bg-[#FFFFFF] !text-[#000000] font-black rounded-xl min-h-[44px] py-2.5 text-xs normal-case shadow-none',
      socialButtonsBlockButton:
        'rounded-xl !bg-[#18181F] !border !border-[#525252]/70 hover:!border-[#CCFF00] !text-[#FFFFFF] min-h-[44px] py-2.5 text-xs font-bold',
      socialButtonsBlockButtonText: '!text-[#FFFFFF] font-bold',
      socialButtonsProviderIcon: 'brightness-110',
      dividerLine: '!bg-white/20',
      dividerText: '!text-[#E4E4E4] text-xs font-semibold',
      formFieldLabel: '!text-[#FFFFFF] text-xs font-bold',
      formFieldInput:
        'rounded-xl !bg-[#18181F] !border !border-[#525252]/70 focus:!border-[#CCFF00] !text-[#FFFFFF] placeholder:!text-[#E4E4E4]/50 min-h-[44px] py-2.5 text-xs',
      formFieldAction: '!text-[#CCFF00] hover:!text-[#FFFFFF] font-bold',
      identityPreviewText: '!text-[#FFFFFF]',
      identityPreviewEditButton: '!text-[#CCFF00]',
      footerActionText: '!text-[#E4E4E4] text-xs',
      footerActionLink: '!text-[#CCFF00] hover:!text-[#FFFFFF] font-black',
      footer: '!bg-transparent border-t border-white/10',
      footerPagesLink: '!text-[#E4E4E4]/70 hover:!text-[#FFFFFF]',
    },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className="relative w-full max-w-md bg-[#0E0E13] rounded-3xl shadow-[0_32px_90px_rgba(0,0,0,0.95)] border border-[#525252]/60 overflow-hidden z-10 flex flex-col text-[#FFFFFF]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 pt-5 pb-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BlakaSingleColorLogo color="#CCFF00" eyeColor="#000000" size="md" showDot={false} />
            <BlakaMascot name="star" color="#8941FF" eyeColor="#FFFFFF" size={18} />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-[#E4E4E4] hover:text-[#FFFFFF] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1.5 bg-[#18181F] mx-6 mt-4 rounded-2xl border border-white/10">
          <button
            type="button"
            onClick={() => setTab('login')}
            className={`flex-1 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              tab === 'login'
                ? 'bg-[#CCFF00] text-[#000000]'
                : 'text-[#E4E4E4]/70 hover:text-[#FFFFFF]'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => setTab('signup')}
            className={`flex-1 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              tab === 'signup'
                ? 'bg-[#CCFF00] text-[#000000]'
                : 'text-[#E4E4E4]/70 hover:text-[#FFFFFF]'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Clerk Auth Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {clerkReady ? (
            <div className="w-full flex flex-col items-center justify-center min-h-[200px]">
              {!isLoaded && !clerkTimedOut && (
                <div className="flex flex-col items-center gap-3 py-10 text-center">
                  <div className="w-7 h-7 rounded-full border-2 border-[#CCFF00]/20 border-t-[#CCFF00] animate-spin" />
                  <p className="text-xs font-semibold text-[#E4E4E4]/70">
                    Loading secure sign-in…
                  </p>
                </div>
              )}
              {!isLoaded && clerkTimedOut && (
                <div className="w-full p-5 rounded-2xl bg-[#FF6915]/15 border border-[#FF6915]/45 space-y-3">
                  <p className="text-xs font-black text-[#FF6915]">
                    Unable to reach the sign-in service
                  </p>
                  <p className="text-xs text-[#E4E4E4]/80 leading-relaxed">
                    Check your internet connection and retry.
                  </p>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="w-full py-2.5 rounded-xl bg-[#CCFF00] hover:bg-[#FFFFFF] text-[#000000] text-xs font-black cursor-pointer"
                  >
                    Retry Sign In
                  </button>
                </div>
              )}
              <div className={isLoaded ? 'w-full flex justify-center' : 'hidden'}>
                {tab === 'login' ? (
                  <SignIn routing="hash" appearance={clerkAppearance} />
                ) : (
                  <SignUp routing="hash" appearance={clerkAppearance} />
                )}
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-[#8941FF]/15 border border-[#8941FF]/40 space-y-3">
              <div className="flex items-center gap-2 text-[#CCFF00] font-black text-xs">
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>Clerk Authentication Setup Required</span>
              </div>
              <p className="text-xs text-[#E4E4E4]/80 leading-relaxed">
                Add <code className="font-mono text-[11px] bg-black px-1 rounded">VITE_CLERK_PUBLISHABLE_KEY</code> to enable Clerk Sign In and Sign Up.
              </p>
              {onBrowseDrops && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onBrowseDrops();
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#CCFF00] hover:bg-[#FFFFFF] text-[#000000] text-xs font-black cursor-pointer"
                >
                  Browse Marketplace
                </button>
              )}
            </div>
          )}
          {/* Quick Demo Role Switcher (Seller / Admin / Buyer) */}
          <div className="pt-4 mt-2 border-t border-white/10 space-y-2">
            <p className="text-[10px] font-black uppercase tracking-wider text-[#CCFF00]">
              Quick Demo Role Sign-In
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => {
                    saveDemoSession(acc.user, acc.role);
                    showToast(`Signed in as ${acc.label} (${acc.handle})`, 'verified_user');
                    onLoginSuccess(acc.user, acc.role, { isNewSignup: false });
                    onClose();
                  }}
                  className="py-2 px-2 rounded-xl bg-[#181820] hover:bg-[#22222C] border border-white/12 hover:border-[#CCFF00] text-[10px] font-black text-white cursor-pointer transition-all"
                >
                  {acc.role === 'seller' ? 'Seller' : acc.role === 'admin' ? 'Admin' : 'Buyer'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
