import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { BlakaMascot, BlakaMascotName, BlakaOriginalMark } from './BlakaMascots';

interface HowBuyingWorksSectionProps {
  isAuthenticated: boolean;
  onPrimaryAction: () => void;
}

interface StepCard {
  id: number;
  label: string;
  title: string;
  desc: string;
  mascot: BlakaMascotName;
  mascotColor: string;
  mascotEye: string;
  bgClass: string;
  textClass: string;
  subtextClass: string;
  borderClass: string;
  restTransform: string;
  restZ: string;
}

// Restyled 100% into the unified Blaka 7-Color Palette (#000000, #8941FF, #FF6915, #CCFF00, #525252, #E4E4E4, #FFFFFF)
const BUYING_STEPS: StepCard[] = [
  {
    id: 1,
    label: 'Step #1',
    title: 'Create Your Account',
    desc: 'Sign up free as a Buyer with email or Google, verify your inbox, and set your preferred SA courier.',
    mascot: 'star',
    mascotColor: '#000000',
    mascotEye: '#CCFF00',
    bgClass: 'bg-[#CCFF00]',
    textClass: 'text-[#000000]',
    subtextClass: 'text-[#000000]/80',
    borderClass: 'border-[#000000]/15',
    restTransform: 'lg:-rotate-[6deg] lg:translate-y-3',
    restZ: 'z-10',
  },
  {
    id: 2,
    label: 'Step #2',
    title: 'Browse Live Rooms',
    desc: 'Watch live video streams openly anytime and see what is Up Next in the queue before bidding opens.',
    mascot: 'rocket',
    mascotColor: '#CCFF00',
    mascotEye: '#000000',
    bgClass: 'bg-[#000000]',
    textClass: 'text-[#FFFFFF]',
    subtextClass: 'text-[#E4E4E4]/75',
    borderClass: 'border-[#525252]/60',
    restTransform: 'lg:rotate-[2.5deg] lg:translate-y-7',
    restZ: 'z-20',
  },
  {
    id: 3,
    label: 'Step #3',
    title: 'Protected Checkout & Dispatch',
    desc: 'When you win, your payment is protected by Blaka Buyer Protection while the seller ships via PUDO Smart Locker or The Courier Guy.',
    mascot: 'shield',
    mascotColor: '#CCFF00',
    mascotEye: '#000000',
    bgClass: 'bg-[#8941FF]',
    textClass: 'text-[#FFFFFF]',
    subtextClass: 'text-[#E4E4E4]/90',
    borderClass: 'border-white/15',
    restTransform: 'lg:-rotate-[2deg] lg:translate-y-1',
    restZ: 'z-20',
  },
  {
    id: 4,
    label: 'Step #4',
    title: 'Inspect & Confirm',
    desc: 'Check your parcel on arrival to release seller funds—or apply anytime to host your own live drops.',
    mascot: 'crown',
    mascotColor: '#000000',
    mascotEye: '#FF6915',
    bgClass: 'bg-[#FF6915]',
    textClass: 'text-[#FFFFFF]',
    subtextClass: 'text-[#FFFFFF]/90',
    borderClass: 'border-white/15',
    restTransform: 'lg:rotate-[4.5deg] lg:translate-y-5',
    restZ: 'z-10',
  },
];

function StepIllustration({ stepId, isHovered }: { stepId: number; isHovered: boolean }) {
  const animClass = `w-36 h-32 sm:w-40 sm:h-36 mx-auto transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
    isHovered ? 'scale-110 -translate-y-1.5 -rotate-2' : 'scale-100 rotate-0'
  }`;

  if (stepId === 1) {
    return (
      <svg viewBox="0 0 180 150" fill="none" className={animClass} aria-hidden="true">
        <path d="M28 34 L31 24 L34 34 L44 37 L34 40 L31 50 L28 40 L18 37 Z" fill="#000000" />
        <circle cx="148" cy="112" r="4" fill="#000000" />
        <rect
          x="84"
          y="18"
          width="66"
          height="52"
          rx="10"
          transform="rotate(6 84 18)"
          fill="#FFFFFF"
          stroke="#000000"
          strokeWidth="3.2"
        />
        <circle cx="104" cy="40" r="8" fill="#000000" />
        <path d="M118 38 H138 M118 47 H132" stroke="#000000" strokeWidth="3" strokeLinecap="round" />
        <circle cx="136" cy="58" r="9" fill="#8941FF" stroke="#000000" strokeWidth="2.5" />
        <path d="M132 58 L135 61 L141 54" stroke="#CCFF00" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="62" cy="54" r="11" fill="#000000" />
        <path d="M60 66 L50 100 L72 100 L68 72 L92 56" stroke="#000000" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M54 76 L34 88" stroke="#000000" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M55 100 L42 132 L32 132" stroke="#000000" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M68 100 L86 128 L98 126" stroke="#000000" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx="66" cy="138" rx="34" ry="4" fill="#000000" fillOpacity="0.18" />
      </svg>
    );
  }

  if (stepId === 2) {
    return (
      <svg viewBox="0 0 180 150" fill="none" className={animClass} aria-hidden="true">
        <path d="M30 44 C22 54 22 70 30 80" stroke="#CCFF00" strokeWidth="3" strokeLinecap="round" />
        <path d="M20 36 C8 52 8 74 20 88" stroke="#8941FF" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="52" y="16" width="74" height="116" rx="16" fill="#141418" stroke="#CCFF00" strokeWidth="3.2" />
        <rect x="63" y="27" width="34" height="14" rx="7" fill="#FF6915" />
        <circle cx="71" cy="34" r="3" fill="#FFFFFF" />
        <path d="M78 34 H90" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="89" cy="64" r="11" fill="#FFFFFF" />
        <path d="M72 95 C72 82 106 82 106 95" fill="#FFFFFF" />
        <rect x="62" y="103" width="54" height="16" rx="8" fill="#CCFF00" />
        <path d="M72 111 H98" stroke="#000000" strokeWidth="2.8" strokeLinecap="round" />
        <rect x="116" y="34" width="46" height="26" rx="12" fill="#CCFF00" stroke="#000000" strokeWidth="2.5" />
        <text x="139" y="51" textAnchor="middle" fill="#000000" fontSize="11" fontWeight="900" fontFamily="Lato, sans-serif">
          R450
        </text>
        <path
          d="M142 78 C142 73 149 71 151 76 C153 71 160 73 160 78 C160 85 151 91 151 91 C151 91 142 85 142 78 Z"
          fill="#FF6915"
        />
      </svg>
    );
  }

  if (stepId === 3) {
    return (
      <svg viewBox="0 0 180 150" fill="none" className={animClass} aria-hidden="true">
        <path d="M18 52 H44 M12 68 H36 M22 84 H42" stroke="#CCFF00" strokeWidth="3" strokeLinecap="round" />
        <g transform="rotate(-7 92 78)">
          <rect x="48" y="44" width="84" height="70" rx="14" fill="#FFFFFF" stroke="#000000" strokeWidth="3.2" />
          <path d="M48 72 H132" stroke="#000000" strokeWidth="3" />
          <path d="M90 44 V72" stroke="#000000" strokeWidth="3" />
          <rect x="60" y="84" width="32" height="18" rx="4" fill="#E4E4E4" stroke="#000000" strokeWidth="2.2" />
        </g>
        <path
          d="M126 24 L152 34 V56 C152 72 140 82 126 88 C112 82 100 72 100 56 V34 L126 24 Z"
          fill="#000000"
          stroke="#CCFF00"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect x="117" y="54" width="18" height="15" rx="3.5" fill="#CCFF00" />
        <path d="M121 54 V49 C121 45.5 131 45.5 131 49 V54" stroke="#CCFF00" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="126" cy="61" r="2" fill="#000000" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 180 150" fill="none" className={animClass} aria-hidden="true">
      <path d="M32 38 L35 28 L38 38 L48 41 L38 44 L35 54 L32 44 L22 41 Z" fill="#CCFF00" />
      <circle cx="148" cy="40" r="5" fill="#CCFF00" />
      <path
        d="M46 72 L90 54 L134 72 L126 122 L90 134 L54 122 Z"
        fill="#000000"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M46 72 L30 56 L72 44 L90 54 Z" fill="#E4E4E4" stroke="#000000" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M134 72 L150 56 L108 44 L90 54 Z" fill="#E4E4E4" stroke="#000000" strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="90" cy="44" r="22" fill="#CCFF00" stroke="#000000" strokeWidth="3.2" />
      <path d="M80 44 L87 51 L101 36" stroke="#000000" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function HowBuyingWorksSection({
  isAuthenticated,
  onPrimaryAction,
}: HowBuyingWorksSectionProps) {
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  return (
    <section
      id="how-it-works"
      className="w-full bg-[#000000] py-14 sm:py-22 px-4 sm:px-8 lg:px-14 border-t border-white/[0.08]"
    >
      <div className="max-w-6xl mx-auto">
        <div className="relative overflow-hidden rounded-[36px] sm:rounded-[48px] bg-[#0D0D11] border border-[#525252]/40 px-6 sm:px-10 lg:px-14 pt-10 sm:pt-14 pb-16 sm:pb-24 shadow-[0_28px_80px_rgba(0,0,0,0.8)]">
          {/* Subtle Brand Glow Accents (#8941FF, #CCFF00, #FF6915) */}
          <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-[#8941FF]/20 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 w-80 h-80 rounded-full bg-[#CCFF00]/12 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-20 right-8 w-80 h-80 rounded-full bg-[#FF6915]/14 blur-3xl" aria-hidden="true" />

          {/* Small-Medium Mixed-Size Playful Mascots Framing the Stage */}
          <div className="pointer-events-none hidden sm:block absolute top-6 left-[34%] -rotate-12 opacity-90 animate-blaka-float-a">
            <BlakaMascot name="star" color="#CCFF00" eyeColor="#000000" size={30} />
          </div>
          <div className="pointer-events-none hidden md:block absolute top-28 right-8 rotate-12 opacity-90 animate-blaka-float-b">
            <BlakaMascot name="bubble" color="#8941FF" eyeColor="#FFFFFF" size={42} />
          </div>
          <div className="pointer-events-none hidden sm:block absolute bottom-7 left-8 rotate-6 opacity-90 animate-blaka-float-c">
            <BlakaMascot name="ghost" color="#E4E4E4" eyeColor="#000000" size={34} />
          </div>
          <div className="pointer-events-none hidden sm:block absolute bottom-6 right-12 -rotate-12 opacity-95 animate-blaka-float-d">
            <BlakaMascot name="spark" color="#FF6915" eyeColor="#000000" size={28} />
          </div>

          {/* Top 3-Zone Editorial Header */}
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-start justify-between gap-6 mb-10 sm:mb-14">
            <div className="space-y-1.5">
              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#CCFF00]">
                How Buying Works
              </p>
              <h2 className="text-4xl sm:text-5xl lg:text-[56px] font-black tracking-tight leading-[0.98] text-[#FFFFFF]">
                How it works
              </h2>
            </div>

            <div className="lg:pt-2 lg:-rotate-3 max-w-[240px]">
              <p className="text-xs sm:text-[13px] font-bold italic leading-snug text-[#E4E4E4]/85">
                Four steps from stream to doorstep — verified rooms, Buyer Protection &amp; SA courier tracking.
              </p>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-3">
              <div
                className="w-11 h-11 rounded-full bg-[#000000] border-2 border-[#CCFF00] flex items-center justify-center shadow-md"
                aria-hidden="true"
              >
                <BlakaOriginalMark color="#CCFF00" knockoutColor="#000000" size={20} />
              </div>
              <button
                type="button"
                onClick={onPrimaryAction}
                className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#CCFF00] hover:bg-[#FFFFFF] text-[#000000] font-black text-xs uppercase tracking-wider shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer whitespace-nowrap"
              >
                <span>{isAuthenticated ? 'Browse live rooms' : 'Become a member'}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#000000] transition-transform duration-300 group-hover:translate-x-1" />
              </button>
            </div>
          </div>

          {/* 4 Overlapping Fanned Cards with Interactive Deck Hover Animation */}
          <div
            className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-stretch lg:justify-center gap-5 lg:gap-0 pt-2 pb-4"
            onMouseLeave={() => setHoveredId(null)}
          >
            {BUYING_STEPS.map((card, index) => {
              const isHovered = hoveredId === card.id;
              const isAnyHovered = hoveredId !== null;
              const isLeftSibling = isAnyHovered && card.id < hoveredId;
              const isRightSibling = isAnyHovered && card.id > hoveredId;

              let dynamicStateClasses = `${card.restTransform} ${card.restZ} shadow-[0_16px_38px_rgba(0,0,0,0.45)]`;
              if (isHovered) {
                dynamicStateClasses =
                  'lg:rotate-0 -translate-y-4 lg:-translate-y-7 scale-[1.03] lg:scale-[1.06] z-30 shadow-[0_32px_64px_rgba(0,0,0,0.75)]';
              } else if (isLeftSibling) {
                dynamicStateClasses = `${card.restTransform} ${card.restZ} lg:-translate-x-3 lg:scale-[0.97] opacity-90`;
              } else if (isRightSibling) {
                dynamicStateClasses = `${card.restTransform} ${card.restZ} lg:translate-x-3 lg:scale-[0.97] opacity-90`;
              }

              return (
                <article
                  key={card.id}
                  tabIndex={0}
                  onMouseEnter={() => setHoveredId(card.id)}
                  onFocus={() => setHoveredId(card.id)}
                  onBlur={() => setHoveredId(null)}
                  className={`relative flex flex-col justify-between rounded-[28px] border ${card.bgClass} ${card.textClass} ${card.borderClass} p-6 sm:p-7 lg:w-[258px] lg:min-h-[370px] ${
                    index > 0 ? 'lg:-ml-2' : ''
                  } transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-[#CCFF00]/50 ${dynamicStateClasses}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-block font-serif italic font-bold text-sm tracking-tight opacity-90">
                      {card.label}
                    </span>
                    <BlakaMascot
                      name={card.mascot}
                      color={card.mascotColor}
                      eyeColor={card.mascotEye}
                      size={20}
                    />
                  </div>

                  <div className="my-4 sm:my-5 flex items-center justify-center">
                    <StepIllustration stepId={card.id} isHovered={isHovered} />
                  </div>

                  <div className="space-y-2 mt-auto">
                    <h3 className="text-xl sm:text-[22px] font-black leading-[1.08] tracking-tight">
                      {card.title}
                    </h3>
                    <p className={`text-xs leading-relaxed font-medium ${card.subtextClass}`}>
                      {card.desc}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
