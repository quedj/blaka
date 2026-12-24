import React, { useEffect, useState } from 'react';
import { SignIn, SignUp } from '@clerk/react';
import { ArrowLeft, KeyRound } from 'lucide-react';
import { AppView, CurrentUser, UserRole } from '../types';
import { isClerkConfigured, useAppUser } from '../services/clerkAuth';
import { DEMO_ACCOUNTS, DemoAccountRecord, saveDemoSession } from '../services/demoAccounts';
import { BlakaMascot, BlakaSingleColorLogo } from './BlakaMascots';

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
  onLoginSuccess,
  showToast,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialTab);
  const { isLoaded, isSignedIn, clerkEnabled } = useAppUser();
  const clerkReady = clerkEnabled || isClerkConfigured();
  const [clerkTimedOut, setClerkTimedOut] = useState(false);

  useEffect(() => {
    setMode(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!clerkReady || isLoaded) {
      setClerkTimedOut(false);
      return;
    }
    const timer = window.setTimeout(() => setClerkTimedOut(true), 8000);
    return () => window.clearTimeout(timer);
  }, [clerkReady, isLoaded]);

  useEffect(() => {
    if (isSignedIn) {
      onNavigate('home');
    }
  }, [isSignedIn, onNavigate]);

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
    <div className="relative min-h-full w-full bg-[#000000] text-[#FFFFFF] flex flex-col items-center justify-center px-4 sm:px-6 py-8 antialiased overflow-hidden selection:bg-[#CCFF00] selection:text-[#000000]">
      {/* Ambient Brand Glows (#8941FF Electric Purple & #FF6915 Orange) */}
      <div className="pointer-events-none absolute -top-28 -left-24 w-96 h-96 rounded-full bg-[#8941FF]/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-24 w-96 h-96 rounded-full bg-[#FF6915]/18 blur-3xl" />

      {/* Playful Floating Corner Mascots */}
      <div className="pointer-events-none hidden sm:block absolute top-14 left-14 -rotate-12 opacity-90">
        <BlakaMascot name="star" color="#CCFF00" eyeColor="#000000" size={40} />
      </div>
      <div className="pointer-events-none hidden sm:block absolute bottom-16 left-20 rotate-6 opacity-90">
        <BlakaMascot name="rocket" color="#FF6915" eyeColor="#000000" size={34} />
      </div>
      <div className="pointer-events-none hidden sm:block absolute top-20 right-16 rotate-12 opacity-90">
        <BlakaMascot name="bubble" color="#8941FF" eyeColor="#FFFFFF" size={38} />
      </div>
      <div className="pointer-events-none hidden sm:block absolute bottom-14 right-20 -rotate-6 opacity-90">
        <BlakaMascot name="crown" color="#E4E4E4" eyeColor="#000000" size={32} />
      </div>

      <div className="relative z-10 w-full max-w-[460px] bg-[#0E0E13] rounded-3xl border border-[#525252]/50 shadow-[0_28px_80px_rgba(0,0,0,0.9)] px-6 sm:px-8 py-6 sm:py-7 flex flex-col space-y-5">
        {/* Top Utility Row */}
        <div className="w-full flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E4E4E4] hover:text-[#CCFF00] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <div className="inline-flex items-center gap-1 bg-[#1A1A21] p-1 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                onNavigate('login');
              }}
              className={`px-3 py-1 rounded-lg text-xs font-black transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#CCFF00] text-[#000000]'
                  : 'text-[#E4E4E4]/70 hover:text-[#FFFFFF]'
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
              className={`px-3 py-1 rounded-lg text-xs font-black transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[#CCFF00] text-[#000000]'
                  : 'text-[#E4E4E4]/70 hover:text-[#FFFFFF]'
              }`}
            >
              Sign Up
            </button>
          </div>
        </div>

        {/* Original Monochrome Single-Color Brand Mark & Title */}
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center justify-center gap-2.5 mx-auto">
            <BlakaSingleColorLogo color="#CCFF00" eyeColor="#000000" size="lg" showDot={false} />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-[#FFFFFF]">
            {mode === 'login' ? 'Welcome back to BLAKA' : 'Create your BLAKA account'}
          </h1>
          <p className="text-xs text-[#E4E4E4]/70 font-medium">
            {mode === 'login'
              ? 'Sign in securely so Blaka knows who is bidding, buying, or tipping.'
              : 'Create a buyer account first — you can apply to become a seller anytime after sign-up.'}
          </p>
        </div>

        {/* Clerk SignIn / SignUp */}
        {clerkReady ? (
          <div className="w-full flex flex-col items-center justify-center min-h-[220px]">
            {!isLoaded && !clerkTimedOut && (
              <div className="flex flex-col items-center gap-3 py-10 text-center">
                <div className="w-7 h-7 rounded-full border-2 border-[#CCFF00]/20 border-t-[#CCFF00] animate-spin" />
                <p className="text-xs font-semibold text-[#E4E4E4]/70">
                  Loading secure sign-in…
                </p>
              </div>
            )}
            {!isLoaded && clerkTimedOut && (
              <div className="w-full p-5 rounded-2xl bg-[#FF6915]/15 border border-[#FF6915]/45 text-left space-y-3">
                <p className="text-xs font-black text-[#FF6915]">
                  Unable to reach the sign-in service
                </p>
                <p className="text-xs text-[#E4E4E4]/80 leading-relaxed">
                  Check your internet connection and ensure nothing is blocking <span className="font-mono text-white">clerk.accounts.dev</span>, then retry.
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
          </div>
        ) : (
          <div className="p-5 rounded-2xl bg-[#8941FF]/15 border border-[#8941FF]/40 text-left space-y-3">
            <div className="flex items-center gap-2 text-[#CCFF00] font-black text-xs">
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>Connect Your Clerk Publishable Key</span>
            </div>
            <p className="text-xs text-[#E4E4E4]/80 leading-relaxed">
              Add <code className="px-1.5 py-0.5 bg-black rounded border border-white/15 font-mono text-[11px]">VITE_CLERK_PUBLISHABLE_KEY</code> and{' '}
              <code className="px-1.5 py-0.5 bg-black rounded border border-white/15 font-mono text-[11px]">CLERK_SECRET_KEY</code> to render live Clerk Auth.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="w-full min-h-[40px] py-2 rounded-xl bg-[#CCFF00] hover:bg-[#FFFFFF] text-[#000000] text-xs font-black transition-colors cursor-pointer"
            >
              Continue Browsing Marketplace
            </button>
          </div>
        )}

        {/* Quick Demo Accounts (Verified Seller, Platform Admin & Buyer Roles) */}
        <div className="pt-4 border-t border-white/10 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#CCFF00]">
              Demo Role Accounts (1-Click Sign In)
            </span>
            <span className="text-[10px] font-semibold text-white/45">Seller · Admin · Buyer</span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {DEMO_ACCOUNTS.map((acc: DemoAccountRecord) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => {
                  saveDemoSession(acc.user, acc.role);
                  showToast(`Signed in as ${acc.label} (${acc.handle})`, 'verified_user');
                  onLoginSuccess(acc.user, acc.role, { isNewSignup: false });
                  if (acc.role === 'admin') {
                    onNavigate('admin-dashboard');
                  } else if (acc.role === 'seller') {
                    onNavigate('seller-dashboard');
                  } else {
                    onNavigate('home');
                  }
                }}
                className="w-full p-2.5 rounded-xl bg-[#16161D] hover:bg-[#1E1E28] border border-white/10 hover:border-[#CCFF00]/60 text-left flex items-center justify-between gap-3 transition-all cursor-pointer group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-black text-white">{acc.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                        acc.role === 'admin'
                          ? 'bg-[#FF6915] text-white'
                          : acc.role === 'seller'
                            ? 'bg-[#8941FF] text-white'
                            : 'bg-[#CCFF00] text-[#000000]'
                      }`}
                    >
                      {acc.badge}
                    </span>
                  </div>
                  <p className="text-[10px] font-mono text-[#E4E4E4]/65 truncate mt-0.5">
                    {acc.email} · {acc.password}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#CCFF00] text-[#000000] text-[10px] font-black shrink-0 group-hover:bg-white transition-colors">
                  Login →
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Quiet Security Footer with Shield Mascot */}
        <div className="w-full flex items-center justify-center gap-2 text-[11px] text-[#E4E4E4]/65 pt-1">
          <BlakaMascot name="shield" color="#CCFF00" eyeColor="#000000" size={16} />
          <span>Secured by Clerk Auth &amp; Blaka ZAR Escrow</span>
        </div>
      </div>
    </div>
  );
}
