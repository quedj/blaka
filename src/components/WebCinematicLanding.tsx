import React, { useEffect, useRef, useState } from 'react';
import { LiveStream } from '../types';
import { BlakaMascot, BlakaSingleColorLogo } from './BlakaMascots';

interface WebCinematicLandingProps {
  streams?: LiveStream[];
  isAuthenticated?: boolean;
  isVerifiedSeller?: boolean;
  onBrowseClick: () => void;
  onOpenStreamers?: () => void;
  onOpenShop?: () => void;
  onBecomeSellerClick: () => void;
  onOpenLogin: () => void;
  onOpenSignup: () => void;
  onSelectCategory?: (macroId: string) => void;
  onScrollToDetails: () => void;
}

export default function WebCinematicLanding({
  isAuthenticated = false,
  isVerifiedSeller = false,
  onBrowseClick,
  onOpenStreamers,
  onOpenShop,
  onBecomeSellerClick,
  onOpenLogin,
  onOpenSignup,
  onScrollToDetails,
}: WebCinematicLandingProps) {
  const [isDarkNav, setIsDarkNav] = useState(false);
  const heroRef = useRef<HTMLElement | null>(null);

  // Adaptive navbar: Electric Purple #8941FF on Hero, Pure Black #000000 with #CCFF00 logo once scrolled down
  useEffect(() => {
    const updateNavTheme = () => {
      const heroEl = heroRef.current;
      if (!heroEl) return;
      setIsDarkNav(heroEl.getBoundingClientRect().bottom <= 84);
    };
    updateNavTheme();
    window.addEventListener('scroll', updateNavTheme, { passive: true });
    window.addEventListener('resize', updateNavTheme, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateNavTheme);
      window.removeEventListener('resize', updateNavTheme);
    };
  }, []);

  const scrollToHero = () => {
    heroRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="relative w-full bg-[#000000] text-[#FFFFFF] antialiased">
      {/* =================================================================== */}
      {/* ADAPTIVE STICKY TOP NAVBAR (Original Single-Color BLAKA Logo)       */}
      {/* =================================================================== */}
      <header
        className={`fixed top-0 inset-x-0 z-50 h-16 sm:h-[72px] px-5 sm:px-10 lg:px-14 flex items-center justify-between transition-colors duration-300 ${
          isDarkNav
            ? 'bg-[#000000]/92 backdrop-blur-xl text-[#FFFFFF] border-b border-white/[0.08]'
            : 'bg-[#8941FF]/95 backdrop-blur-md text-[#FFFFFF]'
        }`}
      >
        {/* Left: Restored Original Monochrome Single-Color BLAKA Logo */}
        <button
          type="button"
          onClick={scrollToHero}
          className="flex items-center cursor-pointer shrink-0 hover:opacity-85 transition-opacity"
        >
          <BlakaSingleColorLogo
            color={isDarkNav ? '#CCFF00' : '#FFFFFF'}
            eyeColor={isDarkNav ? '#000000' : '#8941FF'}
            size="md"
            showDot={false}
          />
        </button>

        {/* Center: Clean Minimal Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-xs sm:text-sm font-bold">
          <button
            type="button"
            onClick={onBrowseClick}
            className="text-white/90 hover:text-[#CCFF00] transition-colors cursor-pointer"
          >
            Feed
          </button>
          <button
            type="button"
            onClick={() => (onOpenStreamers ? onOpenStreamers() : onBrowseClick())}
            className="text-white/90 hover:text-[#CCFF00] transition-colors cursor-pointer"
          >
            Streamers
          </button>
          <button
            type="button"
            onClick={() => (onOpenShop ? onOpenShop() : onBrowseClick())}
            className="text-white/90 hover:text-[#CCFF00] transition-colors cursor-pointer"
          >
            Shop
          </button>
          <button
            type="button"
            onClick={onBecomeSellerClick}
            className="text-white/90 hover:text-[#CCFF00] transition-colors cursor-pointer"
          >
            {isVerifiedSeller ? 'Seller Studio' : 'Become a Seller'}
          </button>
        </nav>

        {/* Right: Clean Auth Actions */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {!isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={onOpenLogin}
                className="px-4 py-2 rounded-full text-xs sm:text-sm font-bold text-white hover:text-[#CCFF00] transition-colors cursor-pointer"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={onOpenSignup}
                className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-black transition-all active:scale-95 cursor-pointer ${
                  isDarkNav
                    ? 'bg-[#CCFF00] hover:bg-white text-[#000000]'
                    : 'bg-[#000000] hover:bg-[#CCFF00] text-[#FFFFFF] hover:text-[#000000]'
                }`}
              >
                Sign up
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onBrowseClick}
              className="px-5 py-2 rounded-full bg-[#CCFF00] hover:bg-white text-[#000000] text-xs sm:text-sm font-black transition-all active:scale-95 cursor-pointer"
            >
              Open Live Feed
            </button>
          )}
        </div>
      </header>

      {/* =================================================================== */}
      {/* SINGLE UNIFIED HERO: ELECTRIC PURPLE (#8941FF) EDITORIAL STAGE      */}
      {/* =================================================================== */}
      <section
        ref={heroRef}
        id="blaka-hero"
        className="relative min-h-[100dvh] w-full bg-[#8941FF] text-[#FFFFFF] flex flex-col justify-between overflow-hidden pt-20 pb-7 px-5 sm:px-10 lg:px-14"
      >
        {/* Playful Floating Small-Medium Blaka Mascots Framing the Hero */}
        <div className="pointer-events-none hidden sm:block absolute top-24 left-8 lg:left-14 -rotate-12 z-10 animate-blaka-float-a">
          <BlakaMascot name="star" color="#CCFF00" eyeColor="#000000" size={38} />
        </div>
        <div className="pointer-events-none hidden md:block absolute top-28 right-12 lg:right-20 rotate-12 z-10 animate-blaka-float-b">
          <BlakaMascot name="rocket" color="#FF6915" eyeColor="#000000" size={44} />
        </div>
        <div className="pointer-events-none hidden lg:block absolute top-44 left-1/4 rotate-6 z-10 opacity-90 animate-blaka-float-c">
          <BlakaMascot name="ghost" color="#FFFFFF" eyeColor="#8941FF" size={26} />
        </div>
        <div className="pointer-events-none hidden lg:block absolute bottom-28 right-24 -rotate-12 z-10 opacity-95 animate-blaka-float-d">
          <BlakaMascot name="crown" color="#CCFF00" eyeColor="#000000" size={32} />
        </div>
        <div className="pointer-events-none hidden sm:block absolute top-[44%] left-4 lg:left-8 rotate-12 z-10 opacity-90">
          <BlakaMascot name="bubble" color="#000000" eyeColor="#CCFF00" size={28} />
        </div>
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 70% 55% at 50% 46%, rgba(255,255,255,0.12) 0%, rgba(137,65,255,0) 68%)',
          }}
        />

        {/* ================================================================= */}
        {/* LAYERED EDITORIAL STAGE: GIANT "BLAKA" + SUBJECT WEAVE AT "A"-"K" */}
        {/* ================================================================= */}
        {/* Layer 1 (z-10): Back giant edge-to-edge "BLAKA" wordmark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[36%] sm:top-[41%] lg:top-[42%] -translate-y-1/2 z-10 flex items-center justify-center overflow-hidden select-none"
        >
          <span className="inline-flex items-center text-[31vw] sm:text-[30vw] lg:text-[29vw] font-black uppercase tracking-[-0.06em] leading-[0.82] text-[#FFFFFF] opacity-95 whitespace-nowrap transform scale-y-125">
            <span>B</span>
            <span>L</span>
            <span>A</span>
            <span>K</span>
            <span>A</span>
          </span>
        </div>

        {/* Layer 2 (z-20): Buyer cutout breaking cleanly through between "A" and "K" */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-[62%] sm:left-[63%] lg:left-[62.5%] -translate-x-1/2 z-20 flex items-end justify-center select-none"
        >
          <img
            src="/assets/buyer-hero-shopper.png"
            alt=""
            className="h-[60vh] sm:h-[75vh] lg:h-[83vh] max-h-[810px] w-auto max-w-none object-contain object-bottom drop-shadow-[0_22px_38px_rgba(0,0,0,0.42)]"
          />
        </div>

        {/* Layer 3 (z-30): Foreground interlock — lower strokes of "A" & "K" slicing in front of skirt */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[36%] sm:top-[41%] lg:top-[42%] -translate-y-1/2 z-30 flex items-center justify-center overflow-hidden select-none"
        >
          <span
            style={{ clipPath: 'inset(70% 0 0 0)' }}
            className="inline-flex items-center text-[31vw] sm:text-[30vw] lg:text-[29vw] font-black uppercase tracking-[-0.06em] leading-[0.82] whitespace-nowrap transform scale-y-125 drop-shadow-[0_4px_12px_rgba(0,0,0,0.22)]"
          >
            <span className="text-transparent">B</span>
            <span className="text-transparent">L</span>
            <span className="text-[#FFFFFF] opacity-95">A</span>
            <span className="text-[#FFFFFF] opacity-95">K</span>
            <span className="text-transparent">A</span>
          </span>
        </div>

        {/* Mobile readability gradient behind bottom text only */}
        <div
          aria-hidden="true"
          className="pointer-events-none sm:hidden absolute inset-x-0 bottom-0 h-[52%] z-30 bg-gradient-to-t from-[#8941FF] via-[#8941FF]/90 to-transparent"
        />

        {/* Flexible spacer keeping bottom bar anchored at base of Hero */}
        <div className="flex-1 min-h-[260px] sm:min-h-[340px]" />

        {/* BOTTOM BAR: LEFT BUYER HERO STATEMENT + RIGHT SCROLL CUE */}
        <div className="relative z-40 w-full max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-5 pt-2">
          <div className="max-w-[360px] sm:max-w-[390px] lg:max-w-[445px] space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-bold text-[#E4E4E4]">
              <BlakaMascot name="star" color="#CCFF00" eyeColor="#000000" size={16} />
              <span>South Africa&apos;s Live Shopping &amp; Auction Stage</span>
            </div>

            <h1 className="text-2xl sm:text-[28px] lg:text-[36px] font-black uppercase tracking-[-0.025em] leading-[0.98] text-[#FFFFFF] drop-shadow-[0_2px_12px_rgba(0,0,0,0.22)]">
              Shop Live. Bid Bold.
              <br />
              <span className="text-[#CCFF00]">Win The Rare Stuff.</span>
            </h1>

            <p className="text-xs sm:text-[13px] font-medium text-white/90 max-w-[380px] leading-relaxed drop-shadow-[0_1px_6px_rgba(0,0,0,0.25)]">
              Jump into live video drops, inspect coveted pieces up close, and buy now or outbid the room for valuable finds in seconds.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onBrowseClick}
                className="px-4 sm:px-5 py-2.5 rounded-full bg-[#CCFF00] hover:bg-[#FFFFFF] text-[#000000] text-xs font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer shadow-xl"
              >
                Start Bidding Live →
              </button>
              <button
                type="button"
                onClick={() => (onOpenShop ? onOpenShop() : onBrowseClick())}
                className="px-4 sm:px-5 py-2.5 rounded-full bg-[#000000] hover:bg-[#FF6915] text-[#FFFFFF] text-xs font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer"
              >
                Explore Shop
              </button>
              <button
                type="button"
                onClick={() => (onOpenStreamers ? onOpenStreamers() : onBrowseClick())}
                className="px-3.5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-[#FFFFFF] text-xs font-bold transition-all cursor-pointer"
              >
                Streamers
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onScrollToDetails}
            className="self-start sm:self-end inline-flex items-center gap-3 text-right group cursor-pointer"
          >
            <div>
              <p className="text-[11px] font-bold text-white/90 group-hover:text-[#CCFF00] transition-colors">
                Scroll to explore
              </p>
              <p className="text-[10px] font-semibold text-white/70">Live drops, auctions &amp; rare finds</p>
            </div>
            <span className="w-6 h-10 rounded-full border-[1.5px] border-white/60 group-hover:border-[#CCFF00] flex items-start justify-center p-1.5 transition-colors">
              <span className="w-1 h-2 rounded-full bg-[#CCFF00] animate-bounce" />
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
