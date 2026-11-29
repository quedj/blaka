import React, { useEffect, useState } from 'react';
import { SignIn, SignUp } from '@clerk/react';
import { ArrowLeft, ShieldCheck, KeyRound } from 'lucide-react';
import { AppView, CurrentUser, UserRole } from '../types';
import { isClerkConfigured, useAppUser } from '../services/clerkAuth';

export interface AuthRedirectBanner {
  type: 'accountNotFound' | 'accountAlreadyExists' | 'verifyEmail';
  email?: string;
  message: string;
}

interface AuthPageProps {
  initialTab?: 'login' | 'signup';
  initialRecoveryMode?: boolean;
  authRedirectBanner?: AuthRedirectBanner | null;
  onClearRedirectBanner?: () => void;
  onRecoveryComplete?: () => void;
  onNavigate: (view: AppView) => void;
  onLoginSuccess: (
    user: CurrentUser,
    role: UserRole,
    options?: { isNewSignup?: boolean }
  ) => void;
  showToast: (msg: string, icon?: string) => void;
  onPendingVerificationChange?: (email: string | null) => void;
  onGuestAccess?: (email: string) => void;
}

export default function AuthPage({
  initialTab = 'login',
  onNavigate,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialTab);
  const { isSignedIn, clerkEnabled } = useAppUser();
  const clerkReady = clerkEnabled || isClerkConfigured();

  useEffect(() => {
    setMode(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (isSignedIn) {
      onNavigate('home');
    }
  }, [isSignedIn, onNavigate]);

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
    <div className="min-h-full w-full bg-[#E4FCD6] text-[#0A0A0A] flex flex-col items-center justify-center px-4 sm:px-6 py-8 antialiased selection:bg-[#0A0A0A] selection:text-[#7CE84E]">
      <div className="w-full max-w-[460px] bg-white rounded-3xl border border-[#14532D]/15 shadow-[0_24px_60px_-20px_rgba(10,10,10,0.2)] px-6 sm:px-8 py-6 sm:py-7 flex flex-col space-y-5">
        {/* Top Utility Row */}
        <div className="w-full flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14532D] hover:text-[#0A0A0A] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <div className="inline-flex items-center gap-1 bg-neutral-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                onNavigate('login');
              }}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#0A0A0A] shadow-2xs'
                  : 'text-neutral-500 hover:text-[#0A0A0A]'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                onNavigate('signup');
              }}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white text-[#0A0A0A] shadow-2xs'
                  : 'text-neutral-500 hover:text-[#0A0A0A]'
              }`}
            >
              Sign Up
            </button>
          </div>
        </div>

        {/* Brand Mark & Title */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center gap-2 mx-auto">
            <img
              src="/assets/aistudio/image_5d41d7ca.png"
              alt="BLAKA mark"
              referrerPolicy="no-referrer"
              className="h-9 w-9 object-contain mix-blend-multiply"
            />
            <img
              src="/assets/aistudio/image_fe01f239.png"
              alt="BLAKA"
              referrerPolicy="no-referrer"
              className="h-8 w-auto object-contain mix-blend-multiply"
            />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-[#0D0F14]">
            {mode === 'login' ? 'Welcome back to BLAKA' : 'Create your BLAKA account'}
          </h1>
          <p className="text-xs text-neutral-500 font-medium">
            {mode === 'login'
              ? 'Sign in securely with Clerk to bid, buy, or manage your storefront.'
              : 'Create a buyer account first — you can apply to become a seller anytime after sign-up.'}
          </p>
        </div>

        {/* Clerk SignIn / SignUp */}
        {clerkReady ? (
          <div className="w-full flex justify-center">
            {mode === 'login' ? (
              <SignIn
                routing="hash"
                fallbackRedirectUrl="/home"
                appearance={clerkAppearance}
              />
            ) : (
              <SignUp
                routing="hash"
                fallbackRedirectUrl="/home"
                appearance={clerkAppearance}
              />
            )}
          </div>
        ) : (
          <div className="p-5 rounded-2xl bg-[#F4FBF0] border border-[#14532D]/20 text-left space-y-3">
            <div className="flex items-center gap-2 text-[#14532D] font-black text-xs">
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>Connect Your Clerk Publishable Key</span>
            </div>
            <p className="text-xs text-neutral-700 leading-relaxed">
              Clerk authentication is wired up and ready. Add{' '}
              <code className="px-1.5 py-0.5 bg-white rounded border border-neutral-200 font-mono text-[11px]">
                VITE_CLERK_PUBLISHABLE_KEY
              </code>{' '}
              and{' '}
              <code className="px-1.5 py-0.5 bg-white rounded border border-neutral-200 font-mono text-[11px]">
                CLERK_SECRET_KEY
              </code>{' '}
              in your environment secrets to render the live Clerk {mode === 'login' ? 'Sign In' : 'Sign Up'} flow.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="w-full h-10 rounded-xl bg-[#14532D] hover:bg-[#0A0A0A] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Continue Browsing Marketplace
            </button>
          </div>
        )}

        {/* Quiet Security Footer */}
        <div className="w-full flex items-center justify-center gap-1.5 text-[11px] text-neutral-400 pt-1">
          <ShieldCheck className="w-3.5 h-3.5 text-[#14532D]" />
          <span>Secured by Clerk Auth &amp; Blaka ZAR Escrow</span>
        </div>
      </div>
    </div>
  );
}
