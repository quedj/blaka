import React, { useEffect, useState } from 'react';
import { SignIn, SignUp } from '@clerk/react';
import { X, KeyRound } from 'lucide-react';
import { CurrentUser, UserRole } from '../types';
import { isClerkConfigured, useAppUser } from '../services/clerkAuth';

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
  onBrowseDrops,
}: AuthModalProps) {
  const [tab, setTab] = useState<'login' | 'signup'>(initialTab);
  const { isSignedIn, clerkEnabled } = useAppUser();
  const clerkReady = clerkEnabled || isClerkConfigured();

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (isOpen && isSignedIn) {
      onClose();
    }
  }, [isOpen, isSignedIn, onClose]);

  if (!isOpen) return null;

  const clerkAppearance = {
    elements: {
      rootBox: 'w-full',
      cardBox: 'w-full shadow-none border-0 bg-transparent',
      card: 'w-full shadow-none border-0 bg-transparent p-0',
      headerTitle: 'hidden',
      headerSubtitle: 'hidden',
      formButtonPrimary:
        'bg-[#14532D] hover:bg-[#0A0A0A] text-white font-bold rounded-xl h-11 text-xs normal-case shadow-none',
      socialButtonsBlockButton:
        'rounded-xl border border-neutral-300 hover:border-[#0A0A0A] h-11 text-xs font-bold',
      formFieldInput:
        'rounded-xl border border-neutral-300 focus:border-[#0A0A0A] h-11 text-xs',
      footerActionLink: 'text-[#14532D] hover:text-[#0A0A0A] font-bold',
    },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-fadeIn">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-neutral-200 overflow-hidden z-10 flex flex-col text-neutral-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 pt-5 pb-4 border-b border-neutral-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/image_5d41d7ca.png"
              alt="BLAKA mark"
              referrerPolicy="no-referrer"
              className="h-8 w-8 object-contain shrink-0 mix-blend-multiply"
            />
            <img
              src="/assets/aistudio/image_fe01f239.png"
              alt="BLAKA"
              referrerPolicy="no-referrer"
              className="h-6 w-auto object-contain mix-blend-multiply"
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-500 hover:text-neutral-900 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1.5 bg-neutral-100 mx-6 mt-4 rounded-2xl border border-neutral-200/80">
          <button
            type="button"
            onClick={() => setTab('login')}
            className={`flex-1 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              tab === 'login'
                ? 'bg-white text-neutral-950 shadow-xs'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => setTab('signup')}
            className={`flex-1 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              tab === 'signup'
                ? 'bg-white text-neutral-950 shadow-xs'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Clerk Auth Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {clerkReady ? (
            <div className="w-full flex justify-center">
              {tab === 'login' ? (
                <SignIn routing="hash" appearance={clerkAppearance} />
              ) : (
                <SignUp routing="hash" appearance={clerkAppearance} />
              )}
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-[#F4FBF0] border border-[#14532D]/20 space-y-3">
              <div className="flex items-center gap-2 text-[#14532D] font-black text-xs">
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>Clerk Authentication Setup Required</span>
              </div>
              <p className="text-xs text-neutral-700 leading-relaxed">
                Add <code className="font-mono text-[11px] bg-white px-1 rounded">VITE_CLERK_PUBLISHABLE_KEY</code> and{' '}
                <code className="font-mono text-[11px] bg-white px-1 rounded">CLERK_SECRET_KEY</code> to enable Clerk Sign In and Sign Up.
              </p>
              {onBrowseDrops && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onBrowseDrops();
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#14532D] hover:bg-[#0A0A0A] text-white text-xs font-bold cursor-pointer"
                >
                  Browse Marketplace
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
