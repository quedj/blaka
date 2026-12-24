import React, { useState, useEffect } from 'react';
import { UserRole, AppView, CurrentUser, LiveStream, PlatformReview } from '../types';
import { MACRO_CATEGORIES } from '../services/mockBackend';
import {
  ArrowRight,
  Store,
  Share2,
  Star,
} from 'lucide-react';
import WebCinematicLanding from './WebCinematicLanding';
import HowBuyingWorksSection from './HowBuyingWorksSection';
import SiteFooter from './SiteFooter';
import { BlakaMascot, BlakaMascotName } from './BlakaMascots';

interface OnboardingFlowProps {
  currentView: 'landing' | 'role-select' | 'buyer-onboarding';
  onNavigate: (view: AppView) => void;
  onSetRole: (role: UserRole) => void;
  showToast: (msg: string, icon?: string) => void;
  onOpenLogin?: () => void;
  onOpenSignup?: () => void;
  streams?: LiveStream[];
  onSelectStream?: (stream: LiveStream) => void;
  onSelectCategory?: (macroId: string) => void;
  onOpenWebTab?: (tab: 'feed' | 'streamers' | 'shop' | 'profile') => void;
  currentUser?: CurrentUser;
  onCompleteBuyerOnboarding?: (payload: {
    selectedCategories: string[];
    phone: string;
    location: string;
    preferredCourier: string;
    acceptedRules: boolean;
  }) => Promise<{ success: boolean; error?: string }>;
  onSignOut?: () => void;
  platformReviews?: PlatformReview[];
  platformAverageRating?: number;
  onOpenRateBlaka?: () => void;
}

export default function OnboardingFlow({
  currentView,
  onNavigate,
  onSetRole,
  showToast,
  onOpenLogin,
  onOpenSignup,
  streams,
  onSelectStream,
  onSelectCategory,
  onOpenWebTab,
  currentUser,
  onCompleteBuyerOnboarding,
  onSignOut,
  platformReviews = [],
  platformAverageRating = 0,
  onOpenRateBlaka,
}: OnboardingFlowProps) {
  const [activeSellerStep, setActiveSellerStep] = useState<number>(1);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Buyer Onboarding state
  const [buyerStep, setBuyerStep] = useState<1 | 2 | 3>(1);
  const [selectedPillars, setSelectedPillars] = useState<string[]>(
    currentUser?.selectedCategories && currentUser.selectedCategories.length > 0
      ? currentUser.selectedCategories
      : ['vault', 'spark']
  );
  const [buyerPhone, setBuyerPhone] = useState(currentUser?.phone || '');
  const [buyerLocation, setBuyerLocation] = useState(
    currentUser?.location && currentUser.location !== 'South Africa (ZAR)'
      ? currentUser.location
      : ''
  );
  const [preferredCourier, setPreferredCourier] = useState(
    currentUser?.preferredCourier || 'PUDO Smart Locker'
  );
  const [acceptedEscrowRules, setAcceptedEscrowRules] = useState(false);
  const [isSubmittingOnboarding, setIsSubmittingOnboarding] = useState(false);

  useEffect(() => {
    if (currentUser?.phone && !buyerPhone) setBuyerPhone(currentUser.phone);
    if (
      currentUser?.location &&
      currentUser.location !== 'South Africa (ZAR)' &&
      !buyerLocation
    ) {
      setBuyerLocation(currentUser.location);
    }
    if (currentUser?.selectedCategories && currentUser.selectedCategories.length > 0) {
      setSelectedPillars(currentUser.selectedCategories);
    }
  }, [currentUser?.id]);

  const togglePillar = (id: string) => {
    if (selectedPillars.includes(id)) {
      if (selectedPillars.length > 1) {
        setSelectedPillars(selectedPillars.filter((p) => p !== id));
      }
    } else {
      if (selectedPillars.length < 3) {
        setSelectedPillars([...selectedPillars, id]);
      } else {
        showToast('You can select up to 3 favorite categories', 'info');
      }
    }
  };

  // =========================================================================
  // 1. LANDING VIEW (Seamless Green + Black Theme, All-Devices 9:16 Videos)
  // =========================================================================
  if (currentView === 'landing') {
    const isAuthenticated = Boolean(currentUser?.id && currentUser.id.trim().length > 0);
    const isVerifiedSeller = Boolean(
      isAuthenticated && (currentUser?.role === 'seller' || currentUser?.isSeller)
    );

    const handleSellerSectionAction = () => {
      onNavigate(isVerifiedSeller ? 'seller-dashboard' : 'seller-onboarding');
    };

    return (
      <div className="min-h-full bg-[#000000] text-[#FFFFFF] flex flex-col justify-between antialiased selection:bg-[#CCFF00] selection:text-[#000000]">
        {/* ========================================================= */}
        {/* SECTION 1: UNIFIED VELA-STYLE HERO (#8941FF)              */}
        {/* ========================================================= */}
        <WebCinematicLanding
          streams={streams}
          isAuthenticated={isAuthenticated}
          isVerifiedSeller={isVerifiedSeller}
          onBrowseClick={() => (onOpenWebTab ? onOpenWebTab('feed') : onNavigate('home'))}
          onOpenStreamers={() => (onOpenWebTab ? onOpenWebTab('streamers') : onNavigate('home'))}
          onOpenShop={() => (onOpenWebTab ? onOpenWebTab('shop') : onNavigate('home'))}
          onBecomeSellerClick={handleSellerSectionAction}
          onOpenLogin={() => {
            if (onOpenLogin) onOpenLogin();
            else onNavigate('login');
          }}
          onOpenSignup={() => {
            if (onOpenSignup) onOpenSignup();
            else onNavigate('signup');
          }}
          onSelectCategory={onSelectCategory}
          onScrollToDetails={() => scrollToSection('how-it-works')}
        />

        {/* ========================================================= */}
        {/* SECTION 2: HOW BUYING WORKS (4 Tilted Cards in New Theme) */}
        {/* ========================================================= */}
        <HowBuyingWorksSection
          isAuthenticated={isAuthenticated}
          onPrimaryAction={() => {
            if (isAuthenticated) {
              onNavigate('home');
            } else if (onOpenSignup) {
              onOpenSignup();
            } else {
              onNavigate('signup');
            }
          }}
        />

        {/* ========================================================= */}
        {/* SECTION 3: HOW SELLING WORKS (4 Interactive Steps)        */}
        {/* ========================================================= */}
        <section
          id="become-a-seller"
          className="relative w-full bg-[#000000] text-[#FFFFFF] py-16 sm:py-24 px-5 sm:px-10 lg:px-16 border-t border-white/[0.06] overflow-hidden"
        >
          {/* Mixed-Size Playful Mascots Framing Selling Section */}
          <div className="pointer-events-none hidden md:block absolute top-14 left-12 -rotate-12 opacity-90 animate-blaka-float-a">
            <BlakaMascot name="rocket" color="#CCFF00" eyeColor="#000000" size={44} />
          </div>
          <div className="pointer-events-none hidden md:block absolute top-16 right-14 rotate-12 opacity-90 animate-blaka-float-b">
            <BlakaMascot name="palette" color="#FF6915" eyeColor="#000000" size={38} />
          </div>
          <div className="pointer-events-none hidden lg:block absolute bottom-12 left-20 rotate-6 opacity-90 animate-blaka-float-c">
            <BlakaMascot name="wizard" color="#8941FF" eyeColor="#FFFFFF" size={34} />
          </div>
          <div className="pointer-events-none hidden lg:block absolute bottom-14 right-20 -rotate-6 opacity-90 animate-blaka-float-d">
            <BlakaMascot name="bull" color="#E4E4E4" eyeColor="#000000" size={30} />
          </div>

          <div className="relative z-10 max-w-6xl mx-auto space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#FF6915]">
                <BlakaMascot name="star" color="#CCFF00" eyeColor="#000000" size={18} />
                <span>How selling on Blaka works, in 4 steps</span>
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#FFFFFF]">
                A new way of selling live
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
              {[
                {
                  num: 1,
                  title: 'Start with a Buyer Account',
                  desc: 'Create your free Blaka buyer account first and verify your inbox. Every seller on Blaka starts inside a verified buyer account.',
                  visualTag: 'BUYER VERIFIED',
                  mascot: 'star' as BlakaMascotName,
                  mascotColor: '#8941FF',
                },
                {
                  num: 2,
                  title: 'Apply & Pick Your Storefront',
                  desc: 'Submit your store name, SA ID / FICA details, and choose from 9 standalone shop templates with your own logo, cover art, and sections.',
                  visualTag: '9 SHOP TEMPLATES',
                  mascot: 'palette' as BlakaMascotName,
                  mascotColor: '#FF6915',
                },
                {
                  num: 3,
                  title: 'Queue Drops & Go Live',
                  desc: 'Stock your Seller Studio, assign items to New Arrivals, Best Sellers, Seasonal, or Clear Out, set Up Next, and auction live on camera.',
                  visualTag: 'LIVE + STOREFRONT',
                  mascot: 'rocket' as BlakaMascotName,
                  mascotColor: '#CCFF00',
                },
                {
                  num: 4,
                  title: 'Ship & Track Item Earnings',
                  desc: 'Winning bids lock safely in ZAR escrow. Dispatch via PUDO or The Courier Guy and inspect Views, Engagement, Shares, and Earnings per item.',
                  visualTag: 'ZAR ESCROW',
                  mascot: 'shield' as BlakaMascotName,
                  mascotColor: '#E4E4E4',
                },
              ].map((step) => {
                const isActive = activeSellerStep === step.num;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => setActiveSellerStep(step.num)}
                    onMouseEnter={() => setActiveSellerStep(step.num)}
                    className={`group text-left rounded-2xl p-6 sm:p-7 flex flex-col justify-between min-h-[340px] sm:min-h-[380px] transition-all duration-300 cursor-pointer border ${
                      isActive
                        ? 'bg-[#CCFF00] text-[#000000] border-[#CCFF00] shadow-2xl shadow-[#CCFF00]/15 -translate-y-1'
                        : 'bg-[#111115] text-[#FFFFFF] border-[#525252]/40 hover:border-[#8941FF]'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono text-sm font-black transition-colors ${
                            isActive
                              ? 'bg-[#000000] text-[#CCFF00]'
                              : 'bg-white/10 text-[#E4E4E4] group-hover:bg-[#8941FF] group-hover:text-white'
                          }`}
                        >
                          {step.num}
                        </div>
                        <BlakaMascot
                          name={step.mascot}
                          color={isActive ? '#000000' : step.mascotColor}
                          eyeColor={isActive ? '#CCFF00' : '#000000'}
                          size={isActive ? 28 : 22}
                        />
                      </div>

                      <h3
                        className={`text-lg sm:text-xl font-black tracking-tight leading-snug ${
                          isActive ? 'text-[#000000]' : 'text-[#FFFFFF]'
                        }`}
                      >
                        {step.title}
                      </h3>

                      <p
                        className={`text-xs sm:text-[13px] leading-relaxed ${
                          isActive ? 'text-[#000000]/80 font-medium' : 'text-[#E4E4E4]/65'
                        }`}
                      >
                        {step.desc}
                      </p>
                    </div>

                    <div className="pt-6 mt-auto">
                      {isActive ? (
                        <div className="relative h-24 w-full flex items-end justify-center overflow-hidden">
                          <div className="relative w-44 h-20">
                            <div className="absolute bottom-1 left-2 w-24 h-10 rounded-lg bg-[#000000] shadow-md -rotate-12 transform border border-white/15 flex items-center justify-center">
                              <span className="text-[9px] font-black tracking-widest text-[#CCFF00]">
                                {step.visualTag}
                              </span>
                            </div>
                            <div className="absolute bottom-4 right-2 w-24 h-10 rounded-lg bg-[#8941FF] shadow-md rotate-6 transform border border-white/20 flex items-center justify-center">
                              <span className="text-[9px] font-black tracking-widest text-[#FFFFFF]">
                                STEP 0{step.num}
                              </span>
                            </div>
                            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-28 h-8 rounded-lg bg-[#FF6915] shadow-sm -rotate-3 transform border border-[#000000]/15 flex items-center justify-center">
                              <span className="text-[9px] font-black tracking-wider text-[#FFFFFF]">
                                BLAKA STUDIO
                              </span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between pt-4 border-t border-white/[0.08] text-[11px] font-bold text-[#E4E4E4]/55">
                          <span>Step 0{step.num}</span>
                          <span className="text-[#CCFF00]/80 group-hover:text-[#CCFF00]">
                            Explore →
                          </span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={handleSellerSectionAction}
                className="px-8 py-4 rounded-full bg-[#CCFF00] hover:bg-[#FFFFFF] text-[#000000] font-black text-xs sm:text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2.5 shadow-lg transition-all cursor-pointer whitespace-nowrap"
              >
                <Store className="w-4 h-4" />
                <span>
                  {isVerifiedSeller
                    ? 'Open Seller Studio'
                    : isAuthenticated
                      ? 'Apply to Become a Seller'
                      : 'Create Buyer Account to Apply'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-xs text-[#E4E4E4]/65">
                Sign up as a buyer first, then apply inside your account.
              </span>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* SECTION 4: ABOUT BLAKA (Unified New 7-Color Split Band)   */}
        {/* ========================================================= */}
        <section id="about-us" className="w-full relative overflow-hidden bg-[#000000]">
          {/* Upper Electric Purple Band extending behind the top half of the 3 cards */}
          <div className="relative w-full bg-[#8941FF] pt-16 sm:pt-24 pb-36 sm:pb-44 px-5 sm:px-10 lg:px-16 overflow-hidden">
            {/* Small-Medium Mixed-Size Playful Mascots on the About Purple Band */}
            <div className="pointer-events-none hidden sm:block absolute top-8 right-12 rotate-12 opacity-95 animate-blaka-float-a">
              <BlakaMascot name="spark" color="#CCFF00" eyeColor="#000000" size={44} />
            </div>
            <div className="pointer-events-none hidden md:block absolute top-14 left-[42%] -rotate-6 opacity-90 animate-blaka-float-b">
              <BlakaMascot name="bubble" color="#FFFFFF" eyeColor="#8941FF" size={30} />
            </div>
            <div className="pointer-events-none hidden lg:block absolute top-28 right-[34%] rotate-12 opacity-90 animate-blaka-float-c">
              <BlakaMascot name="crown" color="#FF6915" eyeColor="#000000" size={34} />
            </div>
            <div className="pointer-events-none hidden sm:block absolute top-8 left-12 -rotate-12 opacity-90 animate-blaka-float-d">
              <BlakaMascot name="ghost" color="#000000" eyeColor="#CCFF00" size={26} />
            </div>

            <div className="relative z-10 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-7 flex items-end gap-5">
                <div className="hidden sm:flex flex-col items-center gap-3 pb-3 text-[#FFFFFF]/80">
                  <span
                    className="text-[10px] font-black uppercase tracking-[0.22em]"
                    style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                  >
                    About Blaka
                  </span>
                  <span className="w-[1.5px] h-10 bg-[#CCFF00]" />
                </div>
                <h2 className="text-6xl sm:text-7xl lg:text-[96px] font-black tracking-tighter leading-[0.88] text-[#FFFFFF] lowercase">
                  about.
                </h2>
              </div>

              <div className="lg:col-span-5 space-y-2.5 pb-1">
                <h3 className="text-xl sm:text-2xl font-black text-[#CCFF00] tracking-tight">
                  South Africa&apos;s Live Exchange
                </h3>
                <p className="text-sm text-[#FFFFFF]/90 leading-relaxed font-medium">
                  Real-time video auctions, independent creator storefronts, and ZAR escrow protection built for South African buyers and boutique sellers.
                </p>
              </div>
            </div>
          </div>

          {/* 3 Straddling Editorial Cards (Off-White · Pure Black · Vibrant Orange) */}
          <div className="max-w-6xl mx-auto px-5 sm:px-10 lg:px-16 -mt-28 sm:-mt-36 pb-16 sm:pb-24 relative z-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {[
                {
                  image: '/assets/aistudio/sample_3_16beb55a.PNG',
                  alt: 'Live video auction inspection on Blaka',
                  summary:
                    'Watch verified hosts hold up sneakers, trading cards, streetwear, and rare finds live on camera before placing a single bid.',
                  linkLabel: 'Live Video Inspection',
                  category: 'Real-Time Rooms',
                  variant: 'offwhite' as const,
                  onAction: () => (onOpenWebTab ? onOpenWebTab('feed') : onNavigate('home')),
                },
                {
                  image: '/assets/aistudio/sample_2_d75441bd.PNG',
                  alt: 'Escrow protected ZAR payouts and curated showcase',
                  summary:
                    'Winning bids lock securely in South African Rand escrow and release to sellers once delivery via PUDO or Courier Guy is confirmed.',
                  linkLabel: 'Escrow-Held ZAR Payouts',
                  category: 'Buyer & Seller Protection',
                  variant: 'black' as const,
                  onAction: () => scrollToSection('how-it-works'),
                },
                {
                  image: '/assets/aistudio/sample_1_8e9ea50d.PNG',
                  alt: 'Independent seller storefronts and analytics',
                  summary:
                    'Every verified seller gets a standalone custom storefront with their own logo, cover art, layout template, and live item analytics.',
                  linkLabel: 'Standalone Brand Storefronts',
                  category: 'Creator Commerce',
                  variant: 'orange' as const,
                  onAction: () => scrollToSection('become-a-seller'),
                },
              ].map((card) => (
                <article
                  key={card.linkLabel}
                  className={`flex flex-col rounded-2xl overflow-hidden transition-transform duration-300 hover:-translate-y-1 shadow-2xl ${
                    card.variant === 'black'
                      ? 'bg-[#0B0B0E] text-[#FFFFFF] border border-[#CCFF00]/40'
                      : card.variant === 'orange'
                        ? 'bg-[#FF6915] text-[#FFFFFF]'
                        : 'bg-[#E4E4E4] text-[#000000]'
                  }`}
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#000000]">
                    <img
                      src={card.image}
                      alt={card.alt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
                    <div className="space-y-4">
                      <p
                        className={`text-xs sm:text-[13px] leading-relaxed ${
                          card.variant === 'offwhite'
                            ? 'text-[#000000]/75'
                            : 'text-[#FFFFFF]/90'
                        }`}
                      >
                        {card.summary}
                      </p>
                      <button
                        type="button"
                        onClick={card.onAction}
                        className={`text-xs sm:text-sm font-black underline underline-offset-4 cursor-pointer text-left transition-opacity hover:opacity-80 ${
                          card.variant === 'black'
                            ? 'text-[#CCFF00] decoration-[#CCFF00]'
                            : card.variant === 'orange'
                              ? 'text-[#FFFFFF] decoration-[#FFFFFF]'
                              : 'text-[#000000] decoration-[#000000]'
                        }`}
                      >
                        {card.linkLabel}
                      </button>
                    </div>

                    <div
                      className={`pt-4 border-t flex items-center justify-between text-[11px] font-bold ${
                        card.variant === 'offwhite'
                          ? 'border-[#000000]/15 text-[#525252]'
                          : 'border-white/15 text-white/80'
                      }`}
                    >
                      <span>{card.category}</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (typeof navigator !== 'undefined' && navigator.clipboard) {
                            navigator.clipboard
                              .writeText(window.location.href)
                              .then(() => showToast('Blaka link copied to share!', 'share'))
                              .catch(() => {});
                          }
                        }}
                        className="inline-flex items-center gap-1 cursor-pointer hover:opacity-75"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* SECTION 5: PLATFORM REVIEWS (Unified Dark Palette)        */}
        {/* ========================================================= */}
        {platformReviews.length > 0 && (
          <section
            id="platform-reviews"
            className="w-full bg-[#000000] py-16 sm:py-24 px-5 sm:px-10 lg:px-16 border-t border-white/[0.08]"
          >
            <div className="max-w-6xl mx-auto space-y-10">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="space-y-2.5 max-w-2xl">
                  <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-[#CCFF00]">
                    <Star className="w-4 h-4 fill-[#CCFF00] text-[#CCFF00]" />
                    <span>
                      {platformAverageRating > 0
                        ? `${platformAverageRating.toFixed(1)} / 5.0 · ${platformReviews.length} ${
                            platformReviews.length === 1 ? 'Review' : 'Reviews'
                          }`
                        : `${platformReviews.length} Verified ${
                            platformReviews.length === 1 ? 'Review' : 'Reviews'
                          }`}
                    </span>
                  </div>
                  <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.05] text-[#FFFFFF]">
                    We do not lie about is said about us
                  </h2>
                </div>

                {onOpenRateBlaka && (
                  <button
                    type="button"
                    onClick={onOpenRateBlaka}
                    className="px-6 py-3.5 rounded-full bg-[#CCFF00] hover:bg-[#FFFFFF] text-[#000000] font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer self-start lg:self-auto"
                  >
                    <Star className="w-4 h-4 fill-[#000000] text-[#000000]" />
                    <span>Rate Blaka</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {platformReviews.slice(0, 6).map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-3xl bg-[#111115] border border-[#525252]/40 p-6 flex flex-col justify-between gap-5 text-[#FFFFFF]"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`w-4 h-4 ${
                                n <= rev.rating
                                  ? 'fill-[#CCFF00] text-[#CCFF00]'
                                  : 'text-[#525252]'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#8941FF] text-[#FFFFFF]">
                          {rev.authorRole || 'Member'}
                        </span>
                      </div>

                      {rev.headline && (
                        <h3 className="text-sm font-black text-[#FFFFFF] leading-snug">
                          {rev.headline}
                        </h3>
                      )}

                      <p className="text-xs sm:text-sm text-[#E4E4E4]/80 leading-relaxed">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </div>

                    <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                      <div className="min-w-0">
                        <p className="font-black text-[#FFFFFF] truncate">{rev.authorName}</p>
                        {rev.authorHandle && (
                          <p className="text-[11px] text-[#CCFF00] truncate">{rev.authorHandle}</p>
                        )}
                      </div>
                      <span className="text-[11px] text-[#E4E4E4]/50 shrink-0">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ========================================================= */}
        {/* SECTION 6: SIGN UP INVITATION CTA                         */}
        {/* ========================================================= */}
        <section className="w-full bg-[#0A0A0A] text-white py-16 sm:py-20 px-5 sm:px-10 lg:px-16">
          <div className="max-w-5xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-xl">
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#CCFF00]">
                Join Blaka Free
              </p>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
                Ready to browse South Africa’s next live drop?
              </h2>
              <p className="text-sm text-neutral-300 leading-relaxed">
                Create your Blaka account in under a minute to join live auction rooms, save watchlist lots, and get notified before rare drops go live.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (onOpenSignup) onOpenSignup();
                  else onNavigate('signup');
                }}
                className="px-7 py-3.5 rounded-full bg-[#CCFF00] hover:bg-white text-[#0A0A0A] font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer whitespace-nowrap"
              >
                <span>Create Free Account</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onOpenLogin) onOpenLogin();
                  else onNavigate('login');
                }}
                className="px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center transition-all cursor-pointer whitespace-nowrap"
              >
                Log In
              </button>
              {onOpenRateBlaka && (
                <button
                  type="button"
                  onClick={onOpenRateBlaka}
                  className="px-5 py-3.5 rounded-full bg-transparent hover:bg-white/10 border border-[#CCFF00]/40 text-[#CCFF00] font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Star className="w-3.5 h-3.5 fill-[#CCFF00]" />
                  <span>Rate Blaka</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* SECTION 7: STRUCTURED BLAKA FOOTER                        */}
        {/* ========================================================= */}
        <SiteFooter
          onNavigate={onNavigate}
          onSelectCategory={onSelectCategory}
          onOpenCreatives={() => onNavigate('creatives-explore')}
          onBecomeSeller={() => scrollToSection('become-a-seller')}
          onOpenScanner={() => onNavigate('scanner')}
          onOpenRateBlaka={onOpenRateBlaka}
        />
      </div>
    );
  }

  // =========================================================================
  // 2. ROLE SELECT VIEW
  // =========================================================================
  if (currentView === 'role-select') {
    return (
      <div className="min-h-full bg-white text-black flex flex-col justify-center items-center p-6 antialiased selection:bg-black selection:text-white">
        <div className="max-w-xl w-full space-y-6">
          <button
            onClick={() => onNavigate('landing')}
            className="flex items-center gap-1 text-xs font-bold text-neutral-500 hover:text-black cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>Back to Landing</span>
          </button>

          <div className="text-center space-y-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#8941FF] block">
              STEP 1 OF 2
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-neutral-950 tracking-tight">
              How do you want to use Blaka?
            </h2>
            <p className="text-xs text-neutral-500">
              Choose your primary role. You can always switch or become a creator later.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {/* Card 1: I want to Buy */}
            <div
              onClick={() => onNavigate('buyer-onboarding')}
              className="p-6 rounded-3xl border-2 border-neutral-200 hover:border-black bg-neutral-50/50 hover:bg-neutral-50 transition-all cursor-pointer group flex flex-col justify-between shadow-xs hover:shadow-xl space-y-4 text-left"
            >
              <div className="w-14 h-14 rounded-2xl bg-black text-white flex items-center justify-center text-2xl group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[28px]">shopping_bag</span>
              </div>

              <div>
                <h3 className="text-base font-black text-neutral-950 group-hover:text-black">
                  I want to Buy
                </h3>
                <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                  Bid in real-time on live streams, place 24/7 timed auction bids, appraise items with AI, and enjoy escrow buyer protection.
                </p>
              </div>

              <div className="pt-2 flex items-center gap-1.5 text-xs font-black text-black">
                <span>Continue as Collector / Buyer</span>
                <span className="material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform">
                  arrow_forward
                </span>
              </div>
            </div>

            {/* Card 2: I want to Sell */}
            <div
              onClick={() => onNavigate('seller-onboarding')}
              className="p-6 rounded-3xl border-2 border-neutral-200 hover:border-[#8941FF] bg-neutral-50/50 hover:bg-amber-50/40 transition-all cursor-pointer group flex flex-col justify-between shadow-xs hover:shadow-xl space-y-4 text-left"
            >
              <div className="w-14 h-14 rounded-2xl bg-[#8941FF] text-white flex items-center justify-center text-2xl group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[28px]">storefront</span>
              </div>

              <div>
                <h3 className="text-base font-black text-neutral-950 group-hover:text-[#8941FF]">
                  I want to Sell
                </h3>
                <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                  Broadcast live shows, list 1-of-1 rare finds or bulk Dragon City inventory, print PUDO waybills, and receive fast escrow payouts.
                </p>
              </div>

              <div className="pt-2 flex items-center gap-1.5 text-xs font-black text-[#8941FF]">
                <span>Launch Creator Studio</span>
                <span className="material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform">
                  arrow_forward
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. BUYER ONBOARDING VIEW (3-Step Post-Verification Buyer Onboarding)
  // =========================================================================
  if (currentView === 'buyer-onboarding') {
    const handleFinishBuyerOnboarding = async () => {
      if (!acceptedEscrowRules) {
        showToast('Please accept the Blaka Buyer Escrow & Binding Auction Rules.', 'warning');
        return;
      }
      setIsSubmittingOnboarding(true);
      try {
        if (onCompleteBuyerOnboarding) {
          const res = await onCompleteBuyerOnboarding({
            selectedCategories: selectedPillars,
            phone: buyerPhone.trim(),
            location: buyerLocation.trim(),
            preferredCourier,
            acceptedRules: true,
          });
          if (!res.success) {
            showToast(res.error || 'Could not complete buyer onboarding.', 'error');
            return;
          }
        } else {
          onSetRole('buyer');
          onNavigate('home');
          showToast('Buyer onboarding complete! Welcome to Curated Live Drops.', 'verified');
        }
      } finally {
        setIsSubmittingOnboarding(false);
      }
    };

    return (
      <div className="min-h-full bg-[#F5FEEF] text-[#0D0F14] flex flex-col justify-center items-center p-4 sm:p-8 pb-24 antialiased selection:bg-[#0D0F14] selection:text-white">
        <div className="max-w-xl w-full bg-white rounded-3xl border border-neutral-200 shadow-sm p-6 sm:p-8 space-y-6">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3">
            {buyerStep > 1 ? (
              <button
                type="button"
                onClick={() => setBuyerStep((prev) => (prev === 3 ? 2 : 1))}
                className="flex items-center gap-1 text-xs font-bold text-neutral-500 hover:text-black cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                <span>Back</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                <span className="material-symbols-outlined text-[14px]">verified</span>
                Email Verified
              </span>
            )}

            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider">
              {[1, 2, 3].map((step) => (
                <span
                  key={step}
                  className={`px-2.5 py-1 rounded-full ${
                    buyerStep === step
                      ? 'bg-[#8941FF] text-white'
                      : buyerStep > step
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-neutral-100 text-neutral-400'
                  }`}
                >
                  {buyerStep > step ? `✓ ${step}` : `Step ${step}/3`}
                </span>
              ))}
            </div>
          </div>

          {buyerStep === 1 && (
            <div className="space-y-5">
              <div className="text-center space-y-1.5">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#8941FF] block">
                  BUYER ONBOARDING • STEP 1 OF 3
                </span>
                <h2 className="text-2xl font-black text-neutral-950 tracking-tight">
                  Personalize Your Curated Drops
                </h2>
                <p className="text-xs text-neutral-500">
                  Welcome{currentUser?.name ? `, ${currentUser.name}` : ''}! Pick 1 to 3 collecting pillars to unlock Buyer access.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {MACRO_CATEGORIES.map((m) => {
                  const isSelected = selectedPillars.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      onClick={() => togglePillar(m.id)}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between space-y-2 text-left ${
                        isSelected
                          ? 'border-black bg-neutral-950 text-white shadow-md'
                          : 'border-neutral-200 bg-neutral-50 hover:border-neutral-400 text-neutral-900'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="material-symbols-outlined text-[24px]">{m.icon}</span>
                        <span
                          className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-neutral-200 text-neutral-700'
                          }`}
                        >
                          {isSelected ? '✓ Selected' : m.badge}
                        </span>
                      </div>
                      <div>
                        <h4 className="text-sm font-black">{m.title}</h4>
                        <p className={`text-[11px] mt-0.5 ${isSelected ? 'text-neutral-300' : 'text-neutral-500'}`}>
                          {m.tagline}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (selectedPillars.length === 0) {
                    showToast('Select at least 1 favorite category', 'warning');
                    return;
                  }
                  setBuyerStep(2);
                }}
                className="w-full py-3.5 bg-[#0D0F14] hover:bg-neutral-800 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Continue to Delivery &amp; Mobile Setup</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
            </div>
          )}

          {buyerStep === 2 && (
            <div className="space-y-4 text-left">
              <div className="text-center space-y-1.5">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#8941FF] block">
                  BUYER ONBOARDING • STEP 2 OF 3
                </span>
                <h2 className="text-2xl font-black text-neutral-950 tracking-tight">
                  Contact &amp; Courier Preferences
                </h2>
                <p className="text-xs text-neutral-500">
                  Required so sellers and PUDO / The Courier Guy can dispatch your auction wins safely.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  South African Mobile Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="+27 82 555 0192"
                  className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-xs font-mono font-bold outline-none focus:ring-2 focus:ring-[#8941FF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  City &amp; Province <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={buyerLocation}
                  onChange={(e) => setBuyerLocation(e.target.value)}
                  placeholder="e.g. Johannesburg, Gauteng"
                  className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-xs font-bold outline-none focus:ring-2 focus:ring-[#8941FF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                  Preferred South African Delivery Method
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(['PUDO Smart Locker', 'The Courier Guy'] as const).map((courier) => (
                    <button
                      key={courier}
                      type="button"
                      onClick={() => setPreferredCourier(courier)}
                      className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        preferredCourier === courier
                          ? 'border-[#0D0F14] bg-neutral-950 text-white'
                          : 'border-neutral-200 bg-neutral-50 hover:border-neutral-400 text-neutral-800'
                      }`}
                    >
                      <span className="text-xs font-black block">{courier}</span>
                      <span className={`text-[10px] block mt-0.5 ${preferredCourier === courier ? 'text-neutral-300' : 'text-neutral-500'}`}>
                        {courier === 'PUDO Smart Locker' ? '24/7 Locker Pickup Across SA' : 'Insured Door-to-Door Courier'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!buyerPhone.trim() || buyerPhone.trim().length < 8) {
                    showToast('Enter a valid South African mobile number', 'warning');
                    return;
                  }
                  if (!buyerLocation.trim()) {
                    showToast('Enter your city and province', 'warning');
                    return;
                  }
                  setBuyerStep(3);
                }}
                className="w-full py-3.5 bg-[#0D0F14] hover:bg-neutral-800 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 mt-2"
              >
                <span>Continue to Auction &amp; Escrow Rules</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
            </div>
          )}

          {buyerStep === 3 && (
            <div className="space-y-4 text-left">
              <div className="text-center space-y-1.5">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#8941FF] block">
                  BUYER ONBOARDING • STEP 3 OF 3
                </span>
                <h2 className="text-2xl font-black text-neutral-950 tracking-tight">
                  Blaka Escrow &amp; Live Bid Protection
                </h2>
                <p className="text-xs text-neutral-500">
                  One quick confirmation before unlocking live bidding &amp; Curated Live Drops.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-2 text-xs text-neutral-700 leading-relaxed">
                <p>
                  <strong className="text-neutral-950">1. Protected ZAR Escrow:</strong> Funds are held safely in Blaka Escrow and only released to the seller after delivery confirmation.
                </p>
                <p>
                  <strong className="text-neutral-950">2. Binding Live Bids:</strong> Every bid placed during a live drop or timed auction is a binding offer. Sudden-death bids in the last 5 seconds reset the timer.
                </p>
                <p>
                  <strong className="text-neutral-950">3. Become a Seller Later:</strong> Once you are inside the marketplace, you can apply anytime to verify your store and host live auctions.
                </p>
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-neutral-200 bg-white cursor-pointer hover:border-black transition-colors">
                <input
                  type="checkbox"
                  checked={acceptedEscrowRules}
                  onChange={(e) => setAcceptedEscrowRules(e.target.checked)}
                  className="mt-0.5 accent-[#8941FF]"
                />
                <span className="text-xs font-bold text-neutral-800">
                  I agree to the Blaka Buyer Escrow Guarantee &amp; Binding Auction Rules.
                </span>
              </label>

              <button
                type="button"
                disabled={isSubmittingOnboarding}
                onClick={handleFinishBuyerOnboarding}
                className="w-full py-4 bg-[#8941FF] hover:bg-[#0A0A0A] disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-lg shadow-[#8941FF]/20 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span>{isSubmittingOnboarding ? 'Saving Buyer Profile...' : 'Complete Buyer Onboarding & Enter Drops'}</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
            </div>
          )}

          {onSignOut && (
            <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-[11px] text-neutral-500">
              <span>Signed in as {currentUser?.email || currentUser?.handle}</span>
              <button
                type="button"
                onClick={onSignOut}
                className="font-bold text-neutral-700 hover:text-black cursor-pointer underline"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}
