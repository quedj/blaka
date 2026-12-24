import React, { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { LiveStream } from '../types';
import { BlakaMascot, BlakaMascotName, BlakaSingleColorLogo } from './BlakaMascots';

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

const R2_SHOWCASE_BASE = 'https://pub-f9b4281225b243478dd20017894c3cab.r2.dev/showcase';

export default function WebCinematicLanding({
  isAuthenticated = false,
  isVerifiedSeller = false,
  onBrowseClick,
  onOpenStreamers,
  onOpenShop,
  onBecomeSellerClick,
  onOpenLogin,
  onOpenSignup,
  onSelectCategory,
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

  // 5 Fanned Editorial Cards in Blaka's New 7-Color Palette
  const fannedCards = [
    {
      id: 'card-lime',
      title: 'DROP IN\nLIME',
      tag: 'Fashion & Kicks',
      mascot: 'rocket' as BlakaMascotName,
      bg: '#CCFF00',
      text: '#000000',
      eyeColor: '#CCFF00',
      mascotColor: '#000000',
      rotate: '-rotate-6',
      zIndex: 'z-10',
      image: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=500&auto=format&fit=crop&q=80',
      onClick: () => (onSelectCategory ? onSelectCategory('market_live') : onBrowseClick()),
    },
    {
      id: 'card-offwhite',
      title: 'ART &\nJEWELRY',
      tag: '@zanele_art',
      mascot: 'palette' as BlakaMascotName,
      bg: '#E4E4E4',
      text: '#000000',
      eyeColor: '#E4E4E4',
      mascotColor: '#000000',
      rotate: '-rotate-3',
      zIndex: 'z-20',
      image: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=500&auto=format&fit=crop&q=80',
      onClick: () => (onSelectCategory ? onSelectCategory('spark') : onBrowseClick()),
    },
    {
      id: 'card-orange-center',
      title: 'GO LIVE\nNOW',
      tag: '@lwazi_cpt · LIVE',
      mascot: 'star' as BlakaMascotName,
      bg: '#FF6915',
      text: '#FFFFFF',
      eyeColor: '#FF6915',
      mascotColor: '#FFFFFF',
      rotate: 'rotate-0',
      zIndex: 'z-30',
      isCenterVideo: true,
      image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&auto=format&fit=crop&q=80',
      videoUrl: `${R2_SHOWCASE_BASE}/Man_showcasing_vintage_sneakers___cd29e42f_1080p_fffd4692.mp4`,
      onClick: onBrowseClick,
    },
    {
      id: 'card-black',
      title: 'COLLECT\nGRAILS',
      tag: 'Collectibles',
      mascot: 'wizard' as BlakaMascotName,
      bg: '#000000',
      text: '#CCFF00',
      eyeColor: '#000000',
      mascotColor: '#CCFF00',
      rotate: 'rotate-3',
      zIndex: 'z-20',
      image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop&q=80',
      onClick: () => (onSelectCategory ? onSelectCategory('vault') : onBrowseClick()),
    },
    {
      id: 'card-grey',
      title: 'STREAM\nSHOWS',
      tag: 'Streamers',
      mascot: 'bubble' as BlakaMascotName,
      bg: '#525252',
      text: '#FFFFFF',
      eyeColor: '#525252',
      mascotColor: '#FFFFFF',
      rotate: 'rotate-6',
      zIndex: 'z-10',
      image: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=500&auto=format&fit=crop&q=80',
      onClick: () => (onOpenStreamers ? onOpenStreamers() : onBrowseClick()),
    },
  ];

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
      {/* SINGLE UNIFIED HERO: ELECTRIC PURPLE (#8941FF) FANNED-CARD STAGE    */}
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
        <div className="pointer-events-none hidden lg:block absolute bottom-28 right-1/4 -rotate-12 z-10 opacity-95 animate-blaka-float-d">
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

        {/* CENTER STAGE: GIANT EDGE-TO-EDGE "BLAKA" WATERMARK + 5 FANNED CARDS */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center my-auto py-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center justify-center overflow-hidden select-none"
          >
            <span className="text-[31vw] sm:text-[30vw] lg:text-[29vw] font-black uppercase tracking-[-0.06em] leading-[0.82] text-[#FFFFFF] opacity-95 whitespace-nowrap transform scale-y-125">
              BLAKA
            </span>
          </div>

          <div className="relative z-10 w-full max-w-6xl mx-auto flex items-center justify-center px-2 py-6">
            <div className="flex items-center justify-center -space-x-5 sm:-space-x-5 lg:-space-x-4">
              {fannedCards.map((card, idx) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={card.onClick}
                  style={{ backgroundColor: card.bg, color: card.text }}
                  className={`group relative overflow-hidden rounded-[22px] sm:rounded-[26px] p-3 sm:p-4 text-left flex flex-col justify-between shadow-[0_26px_65px_rgba(0,0,0,0.42)] border border-black/10 transition-all duration-300 hover:-translate-y-4 hover:rotate-0 hover:z-40 cursor-pointer shrink-0 ${card.rotate} ${card.zIndex} ${
                    card.isCenterVideo
                      ? 'w-[180px] sm:w-[220px] lg:w-[255px] h-[255px] sm:h-[310px] lg:h-[355px]'
                      : idx === 0 || idx === 4
                        ? 'hidden md:flex w-[170px] lg:w-[215px] h-[235px] lg:h-[295px]'
                        : 'w-[140px] sm:w-[190px] lg:w-[230px] h-[215px] sm:h-[275px] lg:h-[320px]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-sm sm:text-lg lg:text-[22px] font-black uppercase tracking-[-0.03em] leading-[0.95] whitespace-pre-line">
                      {card.title}
                    </h2>
                    <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-bold opacity-85 shrink-0">
                      <BlakaMascot
                        name={card.mascot}
                        color={card.mascotColor}
                        eyeColor={card.eyeColor}
                        size={16}
                      />
                      <span className="hidden lg:inline">{card.tag}</span>
                    </span>
                  </div>

                  <div className="relative w-full flex-1 mt-3 rounded-2xl overflow-hidden bg-black/25">
                    {card.isCenterVideo && card.videoUrl ? (
                      <>
                        <video
                          src={card.videoUrl}
                          poster={card.image}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15 group-hover:bg-black/5 transition-colors">
                          <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/85 backdrop-blur-sm flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
                            <Play className="w-6 h-6 sm:w-7 sm:h-7 text-[#FF6915] fill-[#FF6915] ml-1" />
                          </span>
                        </div>
                      </>
                    ) : (
                      <img
                        src={card.image}
                        alt={card.tag}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* BOTTOM BAR: LEFT EDITORIAL STATEMENT + RIGHT SCROLL CUE */}
        <div className="relative z-20 w-full max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-5 pt-2">
          <div className="max-w-xl space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-bold text-[#E4E4E4]">
              <BlakaMascot name="star" color="#CCFF00" eyeColor="#000000" size={16} />
              <span>South Africa&apos;s Live Shopping &amp; Creator Stage · ZAR Escrow</span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-[40px] font-black uppercase tracking-[-0.025em] leading-[1.0] text-[#FFFFFF]">
              Turn attention into
              <br />
              Paying Customers
            </h1>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onBrowseClick}
                className="px-5 py-2.5 rounded-full bg-[#CCFF00] hover:bg-[#FFFFFF] text-[#000000] text-xs font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer shadow-xl"
              >
                Watch Live Feed →
              </button>
              <button
                type="button"
                onClick={() => (onOpenShop ? onOpenShop() : onBrowseClick())}
                className="px-5 py-2.5 rounded-full bg-[#000000] hover:bg-[#FF6915] text-[#FFFFFF] text-xs font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer"
              >
                Explore Shop
              </button>
              <button
                type="button"
                onClick={() => (onOpenStreamers ? onOpenStreamers() : onBrowseClick())}
                className="px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-[#FFFFFF] text-xs font-bold transition-all cursor-pointer"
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
              <p className="text-[10px] font-semibold text-white/65">How buying &amp; selling works</p>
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
