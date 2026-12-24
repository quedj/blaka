import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, LogIn } from 'lucide-react';

interface AndroidWelcomeSlideshowProps {
  onQuickTour: () => void;
  onSignIn: () => void;
  onSignUp: () => void;
}

interface WelcomeSlide {
  id: string;
  image: string;
  eyebrow: string;
  headline: string;
  subline: string;
  objectPosition: string;
}

const WELCOME_SLIDES: WelcomeSlide[] = [
  {
    id: 'live-studio',
    image: '/assets/android-welcome/slide-1-studio.jpg',
    eyebrow: 'LIVE VIDEO AUCTIONS',
    headline: 'A place for\nlive drops',
    subline: 'Watch South African sellers showcase sneakers, art & luxury live.',
    objectPosition: 'object-center',
  },
  {
    id: 'shop-anywhere',
    image: '/assets/android-welcome/slide-2-shop.jpg',
    eyebrow: 'ESCROW PROTECTED · ZAR',
    headline: 'Bid from\nyour couch',
    subline: 'Every win locks safely in escrow until PUDO or Courier Guy delivers.',
    objectPosition: 'object-center',
  },
  {
    id: 'creator-studio',
    image: '/assets/android-welcome/slide-3-creator.jpg',
    eyebrow: 'CREATOR STOREFRONTS',
    headline: 'Go live from\nyour studio',
    subline: 'Build your community, host timed drops, and get paid in ZAR.',
    objectPosition: 'object-[62%_center]',
  },
];

const SLIDE_DURATION_MS = 4800;

export default function AndroidWelcomeSlideshow({
  onQuickTour,
  onSignIn,
  onSignUp,
}: AndroidWelcomeSlideshowProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % WELCOME_SLIDES.length);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, []);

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

  const currentSlide = WELCOME_SLIDES[activeIndex];

  return (
    <div
      className="relative h-[100dvh] w-full overflow-hidden bg-[#0A0A0A] text-white select-none flex flex-col justify-between"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Full-Bleed Photographic Crossfade Slideshow (No Videos) */}
      {WELCOME_SLIDES.map((slide, idx) => {
        const isActive = idx === activeIndex;
        return (
          <img
            key={slide.id}
            src={slide.image}
            alt={slide.headline.replace('\n', ' ')}
            loading={idx === 0 ? 'eager' : 'lazy'}
            decoding="async"
            className={`absolute inset-0 h-full w-full object-cover ${slide.objectPosition} transition-all duration-700 ease-out ${
              isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none'
            }`}
          />
        );
      })}

      {/* Editorial Dark + Deep Forest Gradient Scrim for Crisp Readability */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-[#0A0A0A]/30 to-[#071A0F]/92"
        aria-hidden="true"
      />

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
                    ? 'w-full bg-[#7CE84E]'
                    : idx < activeIndex
                      ? 'w-full bg-white/80'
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

      {/* Centered Editorial Brand Lockup (Matching Image 5 Composition in Blaka Colors) */}
      <div className="relative z-20 pointer-events-none px-8 flex flex-col items-center text-center my-auto">
        {/* Crisp Blaka Emblem Mark */}
        <div className="w-14 h-14 rounded-2xl bg-[#7CE84E] shadow-[0_14px_34px_rgba(124,232,78,0.38)] flex items-center justify-center mb-5 border border-white/25">
          <img
            src="/assets/aistudio/image_5d41d7ca.png"
            alt="BLAKA"
            className="w-9 h-9 object-contain mix-blend-multiply"
          />
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[10px] font-black uppercase tracking-[0.18em] text-[#E4FCD6] mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-[#7CE84E]" />
          {currentSlide.eyebrow}
        </span>

        <h1
          key={currentSlide.id}
          className="text-[32px] sm:text-[36px] font-black tracking-tight leading-[1.08] text-white whitespace-pre-line drop-shadow-[0_4px_18px_rgba(0,0,0,0.45)] animate-blaka-slide-up"
        >
          {currentSlide.headline}
        </h1>

        <p
          key={`${currentSlide.id}-sub`}
          className="mt-3 max-w-[280px] text-[13px] font-medium leading-relaxed text-white/85 drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]"
        >
          {currentSlide.subline}
        </p>
      </div>

      {/* Bottom Stacked Full-Width Pill CTAs (Matching Image 5 in Blaka Theme Colors) */}
      <div className="relative z-20 px-6 pb-[max(env(safe-area-inset-bottom),28px)] pt-4">
        <div className="max-w-md mx-auto flex flex-col gap-3">
          {/* Primary Pill: White / Mint Pill matching Image 5 top CTA */}
          <button
            type="button"
            onClick={onQuickTour}
            className="w-full h-[54px] rounded-full bg-[#7CE84E] hover:bg-[#E4FCD6] active:scale-[0.98] text-[#0A0A0A] font-black text-[15px] tracking-tight shadow-[0_14px_30px_-8px_rgba(124,232,78,0.45)] flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span>Take a quick tour</span>
            <ArrowRight className="w-4 h-4 stroke-[2.6]" />
          </button>

          {/* Secondary Pill: Deep Obsidian Pill matching Image 5 bottom CTA */}
          <button
            type="button"
            onClick={onSignIn}
            className="w-full h-[54px] rounded-full bg-[#0A0A0A]/92 hover:bg-[#14532D] active:scale-[0.98] text-white border border-white/20 font-bold text-[15px] tracking-tight shadow-[0_14px_30px_-10px_rgba(0,0,0,0.6)] flex items-center justify-center gap-2.5 backdrop-blur-md transition-all cursor-pointer"
          >
            <LogIn className="w-4 h-4 text-[#7CE84E]" />
            <span>Sign in to Blaka</span>
          </button>

          {/* Subtle Create Account Link */}
          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={onSignUp}
              className="text-xs font-semibold text-white/80 hover:text-[#7CE84E] transition-colors cursor-pointer"
            >
              New to Blaka? <span className="font-black text-[#7CE84E] underline underline-offset-4">Create free account</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
