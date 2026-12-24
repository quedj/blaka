import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  ArrowUpRight,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { LiveStream } from '../types';

export interface MobileVideoItem {
  id: string;
  creatorName: string;
  creatorHandle: string;
  creatorAvatar: string;
  category: string;
  subcategory: string;
  title: string;
  headline: string;
  currentBidZAR: number;
  bidCount: number;
  videoSrc?: string;
  tag: string;
  tagline: string;
  fallbackPoster: string;
  liveStream?: LiveStream;
}

const R2_SHOWCASE_BASE = 'https://pub-f9b4281225b243478dd20017894c3cab.r2.dev/showcase';
// Clean dark 1x1 SVG poster prevents Android WebView's giant default gray play-icon placeholder while R2 video buffers
const DARK_VIDEO_POSTER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 9 16'%3E%3Crect width='9' height='16' fill='%230A0A0A'/%3E%3C/svg%3E";

export const BRAND_SHOWCASE_REELS: MobileVideoItem[] = [
  {
    id: 'showcase_creatives',
    creatorName: 'Blaka Creatives',
    creatorHandle: '@blaka_creatives',
    creatorAvatar: '/assets/aistudio/image_5d41d7ca.png',
    category: 'Creatives & Art',
    subcategory: 'Original Works',
    title: 'Handcrafted Original Art & Sculptures',
    headline: 'Johannesburg’s live video auction floor.',
    currentBidZAR: 0,
    bidCount: 0,
    videoSrc: `${R2_SHOWCASE_BASE}/Artist_displaying_beaded_artwork_845621c6_1080p_267a32f7.mp4`,
    tag: 'Creatives',
    tagline: 'Watch real sellers showcase authentic pieces live, bid in ZAR, and win with escrow protection.',
    fallbackPoster: '',
  },
  {
    id: 'showcase_market',
    creatorName: 'Blaka Market',
    creatorHandle: '@blaka_market',
    creatorAvatar: '/assets/aistudio/image_5d41d7ca.png',
    category: 'The Market Live',
    subcategory: 'Local Artisans',
    title: 'Small-Batch South African Market Drops',
    headline: 'Shop small-batch local makers live on camera.',
    currentBidZAR: 0,
    bidCount: 0,
    videoSrc: `${R2_SHOWCASE_BASE}/Market_vendor_showcasing_spice_jars_f84748a7_1080p_f0e8c6c2.mp4`,
    tag: 'The Market',
    tagline: 'Meet verified South African vendors, ask questions in real time, and check out instantly.',
    fallbackPoster: '',
  },
  {
    id: 'showcase_vault',
    creatorName: 'Blaka Vault',
    creatorHandle: '@blaka_vault',
    creatorAvatar: '/assets/aistudio/image_5d41d7ca.png',
    category: 'The Vault',
    subcategory: 'Sneakers & Collectibles',
    title: 'Authenticated Rare Collectibles & Grails',
    headline: 'Rare sneakers & grails verified live on stream.',
    currentBidZAR: 0,
    bidCount: 0,
    videoSrc: `${R2_SHOWCASE_BASE}/Man_showcasing_vintage_sneakers___cd29e42f_1080p_fffd4692.mp4`,
    tag: 'The Vault',
    tagline: 'Inspect stitching, tags, and collector slabs up close in 9:16 video before every bid.',
    fallbackPoster: '',
  },
  {
    id: 'showcase_tech',
    creatorName: 'Blaka Tech',
    creatorHandle: '@blaka_tech',
    creatorAvatar: '/assets/aistudio/image_5d41d7ca.png',
    category: 'Tech & Clearout',
    subcategory: 'Electronics',
    title: 'Live Electronics & Clearout Auctions',
    headline: 'Tap, bid & win flagship tech in real time.',
    currentBidZAR: 0,
    bidCount: 0,
    videoSrc: `${R2_SHOWCASE_BASE}/Man_auctioning_smartphone_in_stream_461bed24_1080p_1__cfc4707a.mp4`,
    tag: 'Tech Drops',
    tagline: 'Fast ZAR bidding with PUDO Smart Locker and The Courier Guy nationwide dispatch.',
    fallbackPoster: '',
  },
];

export const MOBILE_EXPLORE_VIDEOS: MobileVideoItem[] = BRAND_SHOWCASE_REELS;

interface MobileExploreStackProps {
  streams?: LiveStream[];
  onSelectStream?: (stream: LiveStream) => void;
  onExploreClick?: (item: MobileVideoItem) => void;
  onBrowseClick?: () => void;
  onBecomeSellerClick?: () => void;
  onOpenLogin?: () => void;
  onOpenSignup?: () => void;
}

export default function MobileExploreStack({
  onExploreClick,
  onBrowseClick,
  onBecomeSellerClick,
}: MobileExploreStackProps) {
  // Always display the curated 9:16 landing page showcase videos (never replace with live auction stream thumbnails)
  const deckItems: MobileVideoItem[] = BRAND_SHOWCASE_REELS;

  const [activeIndex, setActiveIndex] = useState(0);
  const [loadedVideoIndices, setLoadedVideoIndices] = useState<Set<number>>(() => new Set([0]));
  const [isMuted, setIsMuted] = useState(true);
  const [videoProgress, setVideoProgress] = useState(0);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const didDragRef = useRef(false);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const lastWheelTimeRef = useRef(0);

  useEffect(() => {
    if (activeIndex >= deckItems.length) {
      setActiveIndex(0);
    }
  }, [deckItems.length, activeIndex]);

  useEffect(() => {
    setVideoProgress(0);
    setLoadedVideoIndices((prev) => {
      if (prev.has(activeIndex)) return prev;
      const next = new Set(prev);
      next.add(activeIndex);
      return next;
    });
    videoRefs.current.forEach((vid, idx) => {
      if (!vid) return;
      if (idx === activeIndex) {
        vid.currentTime = 0;
        vid.muted = isMuted;
        const playPromise = vid.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {});
        }
      } else {
        vid.pause();
      }
    });
  }, [activeIndex, deckItems.length]);

  const handleNext = useCallback(() => {
    if (deckItems.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % deckItems.length);
  }, [deckItems.length]);

  const handlePrev = useCallback(() => {
    if (deckItems.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + deckItems.length) % deckItems.length);
  }, [deckItems.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev]);

  const toggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    videoRefs.current.forEach((vid) => {
      if (vid) vid.muted = nextMuted;
    });
  };

  const triggerExplore = (item: MobileVideoItem) => {
    if (onBrowseClick) {
      onBrowseClick();
      return;
    }
    if (onExploreClick) {
      onExploreClick(item);
    }
  };

  const handleCardClick = (index: number) => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    if (index === activeIndex) {
      const target = deckItems[activeIndex];
      if (target) triggerExplore(target);
    } else {
      setActiveIndex(index);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    didDragRef.current = false;
    setIsDragging(true);
    setDragOffset({ x: 0, y: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
      didDragRef.current = true;
    }
    setDragOffset({
      x: Math.max(-180, Math.min(180, dx)),
      y: Math.max(-70, Math.min(70, dy * 0.35)),
    });
  };

  const finishDrag = () => {
    if (!isDragging) return;
    const threshold = 48;
    if (dragOffset.x < -threshold || dragOffset.y < -38) {
      handleNext();
    } else if (dragOffset.x > threshold || dragOffset.y > 38) {
      handlePrev();
    }
    dragStartRef.current = null;
    setIsDragging(false);
    setDragOffset({ x: 0, y: 0 });
  };

  const handleDeckWheel = (e: React.WheelEvent) => {
    const absX = Math.abs(e.deltaX);
    const absY = Math.abs(e.deltaY);
    if (absX > absY && absX > 18) {
      const now = Date.now();
      if (now - lastWheelTimeRef.current < 480) return;
      if (e.deltaX > 18) {
        handleNext();
        lastWheelTimeRef.current = now;
      } else if (e.deltaX < -18) {
        handlePrev();
        lastWheelTimeRef.current = now;
      }
    }
  };

  const activeItem = deckItems[activeIndex] || BRAND_SHOWCASE_REELS[0];

  const getSignedOffset = (index: number) => {
    const count = deckItems.length;
    let diff = (index - activeIndex + count) % count;
    if (diff > count / 2) {
      diff -= count;
    }
    return diff;
  };

  return (
    <section
      className="w-full min-h-[calc(100dvh-52px)] bg-[#E4FCD6] text-[#0A0A0A] relative overflow-hidden select-none flex flex-col justify-center"
      aria-label="BLAKA Live Video Showcase"
    >
      {/* Dynamic flowing green energy ribbons & soft glow across the hero backdrop */}
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full opacity-45"
        viewBox="0 0 1440 820"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M -60 660 C 220 560, 440 760, 760 640 C 1060 530, 1240 650, 1520 540"
          stroke="#7CE84E"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <path
          d="M -40 720 C 280 620, 520 800, 840 690 C 1140 590, 1300 710, 1520 620"
          stroke="#14532D"
          strokeWidth="3"
          strokeDasharray="10 10"
          strokeLinecap="round"
          opacity="0.35"
        />
      </svg>

      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full bg-[#7CE84E]/35 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-4 sm:pt-5 pb-10 sm:pb-12 flex flex-col items-center text-center">
        {/* ========================================================= */}
        {/* CENTERED BOLD HEADLINE DIRECTLY ABOVE THE VIDEO STAGE     */}
        {/* ========================================================= */}
        <div key={activeItem.id} className="max-w-2xl mx-auto mt-[3px] mb-3 sm:mb-4 animate-blaka-slide-up">
          <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-black tracking-tight text-[#0A0A0A] leading-[1.05]">
            {activeItem.headline}
          </h1>
        </div>

        {/* ========================================================= */}
        {/* CENTERED 9:16 VIDEO STAGE + ORBITING JOBURG PEOPLE        */}
        {/* ========================================================= */}
        <div className="relative w-full max-w-[600px] mt-[3px] flex flex-col items-center justify-center py-1 sm:py-2">
          {/* Vivid Lime Green Organic Centerpiece Backdrop */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] sm:w-[330px] lg:w-[360px] h-[310px] sm:h-[385px] lg:h-[415px] rounded-[44px] sm:rounded-[56px] bg-[#7CE84E] shadow-[inset_0_2px_0_rgba(255,255,255,0.45)]"
            aria-hidden="true"
          />

          {/* Subtle Kinetic Motion Streaks */}
          <span
            className="pointer-events-none hidden sm:block absolute left-[12%] top-[35%] w-10 h-1.5 rounded-full bg-[#14532D]/18 blur-[1px]"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none hidden sm:block absolute right-[11%] top-[36%] w-11 h-1.5 rounded-full bg-[#14532D]/18 blur-[1px]"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none hidden sm:block absolute left-[14%] bottom-[22%] w-9 h-1.5 rounded-full bg-[#7CE84E] opacity-90 blur-[1px]"
            aria-hidden="true"
          />

          {/* FLOATING JOHANNESBURG CHARACTER #1: TOP-LEFT (SELLER) */}
          <div
            className="pointer-events-none absolute -left-1 sm:left-3 lg:left-6 top-1 sm:top-2 z-30 flex flex-col items-center animate-blaka-float-a"
            aria-hidden="true"
          >
            <img
              src="/assets/aistudio/joburg_seller_sneakers.png"
              alt="Johannesburg sneaker seller"
              decoding="async"
              className="h-[80px] sm:h-[104px] lg:h-[118px] w-auto object-contain drop-shadow-[0_14px_20px_rgba(10,10,10,0.3)]"
            />
            <span className="-mt-1.5 px-2.5 py-0.5 rounded-full bg-[#0A0A0A] text-[#7CE84E] text-[9px] sm:text-[10px] font-black uppercase tracking-wider shadow-md">
              Seller
            </span>
          </div>

          {/* FLOATING JOHANNESBURG CHARACTER #2: MID-LEFT (BUYER) */}
          <div
            className="pointer-events-none absolute -left-2 sm:left-0 lg:left-2 top-[48%] sm:top-[49%] z-30 flex flex-col items-center animate-blaka-float-b"
            aria-hidden="true"
          >
            <img
              src="/assets/aistudio/joburg_buyer_bidding.png"
              alt="Johannesburg live auction buyer"
              decoding="async"
              className="h-[78px] sm:h-[102px] lg:h-[114px] w-auto object-contain drop-shadow-[0_14px_20px_rgba(10,10,10,0.28)]"
            />
            <span className="-mt-1.5 px-2.5 py-0.5 rounded-full bg-[#14532D] text-white text-[9px] sm:text-[10px] font-black uppercase tracking-wider shadow-md">
              Buyer
            </span>
          </div>

          {/* FLOATING JOHANNESBURG CHARACTER #3: TOP-RIGHT (SELLER) */}
          <div
            className="pointer-events-none absolute -right-1 sm:right-3 lg:right-6 top-2 sm:top-3 z-30 flex flex-col items-center animate-blaka-float-c"
            aria-hidden="true"
          >
            <img
              src="/assets/aistudio/joburg_seller_artist.png"
              alt="Johannesburg artisan seller"
              decoding="async"
              className="h-[80px] sm:h-[104px] lg:h-[118px] w-auto object-contain drop-shadow-[0_14px_20px_rgba(10,10,10,0.3)]"
            />
            <span className="-mt-1.5 px-2.5 py-0.5 rounded-full bg-[#0A0A0A] text-[#7CE84E] text-[9px] sm:text-[10px] font-black uppercase tracking-wider shadow-md">
              Seller
            </span>
          </div>

          {/* FLOATING JOHANNESBURG CHARACTER #4: MID-RIGHT (BUYER) */}
          <div
            className="pointer-events-none absolute -right-2 sm:right-0 lg:right-2 top-[49%] sm:top-[50%] z-30 flex flex-col items-center animate-blaka-float-d"
            aria-hidden="true"
          >
            <img
              src="/assets/aistudio/joburg_buyer_collector.png"
              alt="Johannesburg winning buyer"
              decoding="async"
              className="h-[78px] sm:h-[102px] lg:h-[114px] w-auto object-contain drop-shadow-[0_14px_20px_rgba(10,10,10,0.28)]"
            />
            <span className="-mt-1.5 px-2.5 py-0.5 rounded-full bg-[#14532D] text-white text-[9px] sm:text-[10px] font-black uppercase tracking-wider shadow-md">
              Buyer
            </span>
          </div>

          {/* ========================================================= */}
          {/* CENTERED 9:16 INTERACTIVE ANIMATED VIDEO CARD DECK        */}
          {/* ========================================================= */}
          <div
            className="relative z-20 w-full flex items-center justify-center touch-pan-y cursor-grab active:cursor-grabbing"
            style={{ perspective: '1200px' }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onPointerLeave={finishDrag}
            onWheel={handleDeckWheel}
          >
            {/* Strict 9:16 ratio sized so Browse button below is visible above the fold on landing */}
            <div className="relative aspect-[9/16] h-[min(52dvh,395px)] sm:h-[min(54vh,430px)] lg:h-[min(56vh,455px)] w-auto">
              {deckItems.map((item, index) => {
                const offset = getSignedOffset(index);
                const isCurrent = offset === 0;
                const isNext = offset === 1;
                const isPrev = offset === -1;

                let zIndex = 10;
                let transform = 'translate3d(0px, 26px, -140px) scale(0.8)';
                let opacity = 0;
                let filter = 'brightness(0.75)';
                let pointerEvents: 'auto' | 'none' = 'none';

                if (isCurrent) {
                  zIndex = 40;
                  const tilt = dragOffset.x * 0.045;
                  const lift = Math.min(1, Math.abs(dragOffset.x) / 180);
                  transform = `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0px) rotate(${tilt}deg) scale(${
                    1 - lift * 0.03
                  })`;
                  opacity = 1;
                  filter = 'brightness(1)';
                  pointerEvents = 'auto';
                } else if (isNext) {
                  zIndex = 30;
                  const dragPull = dragOffset.x < 0 ? Math.min(1, Math.abs(dragOffset.x) / 160) : 0;
                  const tx = 36 - dragPull * 18;
                  const ty = 10 - dragPull * 5;
                  const rot = 5.5 - dragPull * 2.5;
                  const sc = 0.9 + dragPull * 0.05;
                  transform = `translate3d(${tx}px, ${ty}px, -60px) rotate(${rot}deg) scale(${sc})`;
                  opacity = 0.88 + dragPull * 0.12;
                  filter = `brightness(${0.82 + dragPull * 0.14})`;
                  pointerEvents = 'auto';
                } else if (isPrev) {
                  zIndex = 25;
                  const dragPull = dragOffset.x > 0 ? Math.min(1, dragOffset.x / 160) : 0;
                  const tx = -36 + dragPull * 18;
                  const ty = 10 - dragPull * 5;
                  const rot = -5.5 + dragPull * 2.5;
                  const sc = 0.9 + dragPull * 0.05;
                  transform = `translate3d(${tx}px, ${ty}px, -60px) rotate(${rot}deg) scale(${sc})`;
                  opacity = 0.84 + dragPull * 0.14;
                  filter = `brightness(${0.78 + dragPull * 0.16})`;
                  pointerEvents = 'auto';
                } else {
                  zIndex = 15;
                  transform = 'translate3d(0px, 24px, -120px) scale(0.82)';
                  opacity = 0.35;
                  filter = 'brightness(0.65)';
                  pointerEvents = 'none';
                }

                return (
                  <div
                    key={item.id}
                    onClick={() => handleCardClick(index)}
                    style={{
                      zIndex,
                      transform,
                      opacity,
                      filter,
                      pointerEvents,
                      willChange: 'transform, opacity',
                      transition:
                        isDragging && isCurrent
                          ? 'none'
                          : 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1), opacity 520ms cubic-bezier(0.22, 1, 0.36, 1), filter 520ms ease',
                    }}
                    className={`absolute inset-0 aspect-[9/16] rounded-[28px] overflow-hidden bg-[#0A0A0A] select-none ${
                      isCurrent
                        ? 'ring-[3.5px] ring-[#0A0A0A] shadow-[0_24px_52px_-14px_rgba(10,10,10,0.52)]'
                        : 'ring-2 ring-[#0A0A0A]/40 shadow-[0_16px_32px_-12px_rgba(10,10,10,0.35)]'
                    }`}
                  >
                    {item.videoSrc ? (
                      <video
                        ref={(el) => {
                          videoRefs.current[index] = el;
                        }}
                        src={isCurrent || loadedVideoIndices.has(index) ? item.videoSrc : undefined}
                        autoPlay={isCurrent}
                        muted={isMuted}
                        playsInline
                        preload={isCurrent ? 'auto' : 'none'}
                        loop={false}
                        onEnded={() => {
                          if (index === activeIndex) {
                            handleNext();
                          }
                        }}
                        onTimeUpdate={(e) => {
                          if (index === activeIndex) {
                            const vid = e.currentTarget;
                            if (vid.duration && Number.isFinite(vid.duration)) {
                              setVideoProgress((vid.currentTime / vid.duration) * 100);
                            }
                          }
                        }}
                        poster={item.fallbackPoster || DARK_VIDEO_POSTER}
                        className="w-full h-full object-cover object-center"
                      />
                    ) : (
                      <div className="relative w-full h-full bg-[#0A0A0A]">
                        {item.fallbackPoster && (
                          <img
                            src={item.fallbackPoster}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-center"
                          />
                        )}
                      </div>
                    )}

                    {/* Clean top & bottom scrim */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/65 via-black/25 to-transparent" />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />

                    {/* Top Bar inside Active 9:16 Video: Tag + Mute */}
                    {isCurrent && (
                      <div className="absolute top-3 inset-x-3 z-20 flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-[#0A0A0A]/75 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-wider border border-white/15">
                          {item.tag}
                        </span>

                        <button
                          type="button"
                          onClick={toggleSound}
                          className="w-8 h-8 rounded-full bg-[#0A0A0A]/75 hover:bg-[#0A0A0A] backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
                          title={isMuted ? 'Unmute video' : 'Mute video'}
                          aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                        >
                          {isMuted ? (
                            <VolumeX className="w-3.5 h-3.5 text-white/80" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5 text-[#7CE84E]" />
                          )}
                        </button>
                      </div>
                    )}

                    {/* Bottom Video Browse CTA (No white bold text above button) */}
                    {isCurrent && (
                      <div className="absolute inset-x-0 bottom-0 z-20 p-3.5 pb-4">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            triggerExplore(item);
                          }}
                          className="w-full py-2 px-3.5 rounded-full bg-[#7CE84E] hover:bg-white text-[#0A0A0A] font-black text-[11px] uppercase tracking-wider inline-flex items-center justify-between shadow-lg transition-colors cursor-pointer"
                        >
                          <span>Browse</span>
                          <span className="w-5 h-5 rounded-full bg-[#0A0A0A] text-white flex items-center justify-center">
                            <ArrowUpRight className="w-3 h-3 stroke-[2.6]" />
                          </span>
                        </button>
                      </div>
                    )}

                    {/* Playback Progress Line */}
                    {isCurrent && (
                      <div className="absolute bottom-0 inset-x-0 h-1 bg-white/15 z-30">
                        <div
                          className="h-full bg-[#7CE84E] transition-[width] duration-150 ease-linear"
                          style={{ width: `${videoProgress}%` }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Compact Controls & Pagination Dots Directly Under the 9:16 Deck */}
          <div className="relative z-30 flex items-center justify-center gap-3 pt-3.5">
            <button
              type="button"
              onClick={handlePrev}
              className="w-8 h-8 rounded-full bg-[#0A0A0A] hover:bg-[#14532D] text-white flex items-center justify-center transition-all hover:scale-105 active:scale-90 shadow-md cursor-pointer"
              title="Previous video"
              aria-label="Previous video"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-2 px-1.5">
              {deckItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    activeIndex === idx
                      ? 'w-7 bg-[#0A0A0A]'
                      : 'w-2 bg-[#14532D]/30 hover:bg-[#14532D]/60'
                  }`}
                  title={`View reel 0${idx + 1}: ${item.title}`}
                  aria-label={`View reel 0${idx + 1}`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="w-8 h-8 rounded-full bg-[#0A0A0A] hover:bg-[#14532D] text-white flex items-center justify-center transition-all hover:scale-105 active:scale-90 shadow-md cursor-pointer"
              title="Next video"
              aria-label="Next video"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* CENTERED LEARN MORE BUTTON BELOW THE VIDEO STAGE          */}
        {/* ========================================================= */}
        {onBecomeSellerClick && (
          <div className="flex items-center justify-center pt-3">
            <button
              type="button"
              onClick={onBecomeSellerClick}
              className="px-7 py-3 rounded-full bg-white/90 hover:bg-white border border-[#14532D]/20 hover:border-[#0A0A0A] active:scale-[0.98] text-[#0A0A0A] font-bold text-sm inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shadow-xs"
            >
              <span>Learn more</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
