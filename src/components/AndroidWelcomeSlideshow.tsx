import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, LogIn } from 'lucide-react';
import { BlakaMascot, BlakaMascotName, BlakaSingleColorLogo } from './BlakaMascots';

interface AndroidWelcomeSlideshowProps {
  onQuickTour: () => void;
  onSignIn: () => void;
  onSignUp: () => void;
}

interface WelcomeSlide {
  id: string;
  eyebrow: string;
  headline: string;
  subline: string;
}

const WELCOME_SLIDES: WelcomeSlide[] = [
  {
    id: 'live-studio',
    eyebrow: 'LIVE VIDEO SHOPPING',
    headline: 'A place for\nlive drops',
    subline: 'Watch South African sellers showcase sneakers, art, classes & luxury live.',
  },
  {
    id: 'shop-anywhere',
    eyebrow: 'PAYSTACK ZAR · LIVE BIDS',
    headline: 'Bid from\nyour couch',
    subline: 'Shop live auctions, buy rare finds, and join paid classes with PUDO & Courier Guy delivery.',
  },
  {
    id: 'creator-studio',
    eyebrow: 'CREATOR STOREFRONTS',
    headline: 'Go live from\nyour studio',
    subline: 'Build your community, host live drops or classes, and get paid every Monday 00:00 AM.',
  },
];

// 3 Mascots from the Blaka Mascot Palette that bounce sequentially before morphing into the BLAKA logo on the 3rd bounce
const INTRO_BOUNCE_MASCOTS: {
  name: BlakaMascotName;
  color: string;
  eyeColor: string;
  glow: string;
}[] = [
  { name: 'star', color: '#CCFF00', eyeColor: '#000000', glow: 'rgba(204,255,0,0.45)' },
  { name: 'rocket', color: '#FF6915', eyeColor: '#000000', glow: 'rgba(255,105,21,0.45)' },
  { name: 'ghost', color: '#8941FF', eyeColor: '#FFFFFF', glow: 'rgba(137,65,255,0.55)' },
];

const SLIDE_DURATION_MS = 4800;

export default function AndroidWelcomeSlideshow({
  onQuickTour,
  onSignIn,
  onSignUp,
}: AndroidWelcomeSlideshowProps) {
  // Phase 1: Dedicated Welcome Splash with 3-Mascot Bounce -> Morph into BLAKA Logo
  // Phase 2: Auto-directs into the Solid Single-Color Onboarding Slideshow Screen
  const [screenPhase, setScreenPhase] = useState<'splash' | 'onboarding'>('splash');
  const [introStep, setIntroStep] = useState<0 | 1 | 2 | 3>(0);
  const [introCycle, setIntroCycle] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    if (screenPhase !== 'splash') return;
    setIntroStep(0);
    const t1 = window.setTimeout(() => setIntroStep(1), 620);
    const t2 = window.setTimeout(() => setIntroStep(2), 1240);
    const t3 = window.setTimeout(() => setIntroStep(3), 1860);
    const t4 = window.setTimeout(() => setScreenPhase('onboarding'), 2750);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [screenPhase, introCycle]);

  useEffect(() => {
    if (screenPhase !== 'onboarding') return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % WELCOME_SLIDES.length);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [screenPhase]);

  const goNext = () => setActiveIndex((prev) => (prev + 1) % WELCOME_SLIDES.length);
  const goPrev = () =>
    setActiveIndex((prev) => (prev - 1 + WELCOME_SLIDES.length) % WELCOME_SLIDES.length);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const dx = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (dx < -40) goNext();
    else if (dx > 40) goPrev();
  };

  // =========================================================================
  // PHASE 1: WELCOME SPLASH (3 Bouncing Mascots -> Morphs into BLAKA Logo)
  // =========================================================================
  if (screenPhase === 'splash') {
    const activeMascot = introStep < 3 ? INTRO_BOUNCE_MASCOTS[introStep] : null;
    return (
      <div
        onClick={() => setScreenPhase('onboarding')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') setScreenPhase('onboarding');
        }}
        aria-label="Blaka welcome animation"
        className="relative h-[100dvh] w-full overflow-hidden bg-[#000000] text-white select-none flex flex-col items-center justify-center cursor-pointer"
      >
        <div className="relative h-32 min-w-[200px] flex flex-col items-center justify-center">
          {activeMascot ? (
            <div
              key={`splash-bounce-${introCycle}-${introStep}`}
              className="relative flex flex-col items-center justify-center"
            >
              <div
                className="animate-blaka-welcome-bounce"
                style={{ filter: `drop-shadow(0 16px 32px ${activeMascot.glow})` }}
              >
                <BlakaMascot
                  name={activeMascot.name}
                  color={activeMascot.color}
                  eyeColor={activeMascot.eyeColor}
                  size={84}
                />
              </div>
              <span className="mt-2 w-12 h-2.5 rounded-full bg-white/15 blur-[3px] animate-blaka-welcome-shadow" />
            </div>
          ) : (
            <div
              key={`splash-logo-${introCycle}`}
              className="relative flex items-center justify-center"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute w-24 h-24 rounded-full border-2 border-[#CCFF00] animate-blaka-ring-burst"
              />
              <div className="animate-blaka-logo-morph">
                <BlakaSingleColorLogo color="#FFFFFF" eyeColor="#000000" size="lg" showDot={false} />
              </div>
            </div>
          )}
        </div>

        {/* Subtle 3-dot bounce progress indicator */}
        <div className="absolute bottom-14 flex items-center gap-2">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                introStep === dot
                  ? 'w-6 bg-[#CCFF00]'
                  : introStep > dot
                    ? 'w-2 bg-[#8941FF]'
                    : 'w-2 bg-white/25'
              }`}
            />
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // PHASE 2: FULL SINGLE-COLOR THEME ONBOARDING SCREEN (NO BACKGROUND IMAGES)
  // =========================================================================
  const currentSlide = WELCOME_SLIDES[activeIndex];

  return (
    <div
      className="relative h-[100dvh] w-full overflow-hidden bg-[#8941FF] text-white select-none flex flex-col justify-between animate-fadeIn"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Story-Style Slide Progress Indicators */}
      <div className="relative z-20 px-5 pt-[max(env(safe-area-inset-top),18px)]">
        <div className="flex items-center gap-2 max-w-md mx-auto">
          {WELCOME_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Slide ${idx + 1}`}
              className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden cursor-pointer"
            >
              <span
                className={`block h-full rounded-full transition-all duration-500 ${
                  idx === activeIndex
                    ? 'w-full bg-[#CCFF00]'
                    : idx < activeIndex
                      ? 'w-full bg-white/85'
                      : 'w-0 bg-transparent'
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Tap Left/Right Invisible Zones for Effortless Slide Browsing */}
      <div className="absolute inset-x-0 top-16 bottom-56 z-10 flex">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous onboarding slide"
          className="w-1/3 h-full bg-transparent cursor-pointer"
        />
        <button
          type="button"
          onClick={goNext}
          aria-label="Next onboarding slide"
          className="w-2/3 h-full bg-transparent cursor-pointer"
        />
      </div>

      {/* Centered Editorial Brand Lockup on Clean Single-Color #8941FF Background */}
      <div className="relative z-20 px-8 flex flex-col items-center text-center my-auto">
        <button
          type="button"
          onClick={() => {
            setIntroCycle((c) => c + 1);
            setScreenPhase('splash');
          }}
          aria-label="Replay Blaka welcome animation"
          className="mb-6 px-5 py-3 rounded-2xl bg-[#000000] border border-white/15 shadow-[0_16px_40px_rgba(0,0,0,0.35)] cursor-pointer active:scale-95 transition-transform"
        >
          <BlakaSingleColorLogo color="#FFFFFF" eyeColor="#000000" size="lg" showDot={false} />
        </button>

        <span className="pointer-events-none inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#000000]/30 border border-white/25 text-[10px] font-black uppercase tracking-[0.18em] text-[#CCFF00] mb-3.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00]" />
          {currentSlide.eyebrow}
        </span>

        <h1
          key={currentSlide.id}
          className="pointer-events-none text-[34px] sm:text-[38px] font-black tracking-tight leading-[1.06] text-white whitespace-pre-line animate-blaka-slide-up"
        >
          {currentSlide.headline}
        </h1>

        <p
          key={`${currentSlide.id}-sub`}
          className="pointer-events-none mt-3.5 max-w-[290px] text-[14px] font-medium leading-relaxed text-white/90"
        >
          {currentSlide.subline}
        </p>
      </div>

      {/* Bottom Stacked Full-Width Pill CTAs */}
      <div className="relative z-20 px-6 pb-[max(env(safe-area-inset-bottom),28px)] pt-4">
        <div className="max-w-md mx-auto flex flex-col gap-3">
          <button
            type="button"
            onClick={onQuickTour}
            className="w-full h-[54px] rounded-full bg-[#CCFF00] hover:bg-white active:scale-[0.98] text-[#000000] font-black text-[15px] tracking-tight shadow-[0_14px_30px_-8px_rgba(0,0,0,0.35)] flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span>Take a quick tour</span>
            <ArrowRight className="w-4 h-4 stroke-[2.6]" />
          </button>

          <button
            type="button"
            onClick={onSignIn}
            className="w-full h-[54px] rounded-full bg-[#000000] hover:bg-[#141418] active:scale-[0.98] text-white border border-white/20 font-black text-[15px] tracking-tight shadow-[0_14px_30px_-10px_rgba(0,0,0,0.45)] flex items-center justify-center gap-2.5 transition-all cursor-pointer"
          >
            <LogIn className="w-4 h-4 text-[#CCFF00]" />
            <span>Sign in to Blaka</span>
          </button>

          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={onSignUp}
              className="text-xs font-semibold text-white/90 hover:text-[#CCFF00] transition-colors cursor-pointer"
            >
              New to Blaka?{' '}
              <span className="font-black text-[#CCFF00] underline underline-offset-4">
                Create free account
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
