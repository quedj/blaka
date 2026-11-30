import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface HowBuyingWorksSectionProps {
  isAuthenticated: boolean;
  onPrimaryAction: () => void;
}

interface StepCard {
  id: number;
  label: string;
  title: string;
  desc: string;
  bgClass: string;
  textClass: string;
  subtextClass: string;
  borderClass: string;
  restTransform: string;
  restZ: string;
}

const BUYING_STEPS: StepCard[] = [
  {
    id: 1,
    label: 'Step #1',
    title: 'Create Your Account',
    desc: 'Sign up free as a Buyer with email or Google, verify your inbox, and set your preferred SA courier.',
    bgClass: 'bg-[#7CE84E]',
    textClass: 'text-[#0A0A0A]',
    subtextClass: 'text-[#0A0A0A]/80',
    borderClass: 'border-[#0A0A0A]/12',
    restTransform: 'lg:-rotate-[6deg] lg:translate-y-3',
    restZ: 'z-10',
  },
  {
    id: 2,
    label: 'Step #2',
    title: 'Browse Live Rooms',
    desc: 'Watch live video streams openly anytime and see what is Up Next before bidding opens.',
    bgClass: 'bg-[#0A0A0A]',
    textClass: 'text-white',
    subtextClass: 'text-white/75',
    borderClass: 'border-white/10',
    restTransform: 'lg:rotate-[2.5deg] lg:translate-y-7',
    restZ: 'z-20',
  },
  {
    id: 3,
    label: 'Step #3',
    title: 'Escrow & Dispatch',
    desc: 'When you win, funds lock safely in escrow while the seller ships via PUDO Smart Locker or The Courier Guy.',
    bgClass: 'bg-[#D9F99D]',
    textClass: 'text-[#0A0A0A]',
    subtextClass: 'text-[#14532D]/90',
    borderClass: 'border-[#14532D]/15',
    restTransform: 'lg:-rotate-[2deg] lg:translate-y-1',
    restZ: 'z-20',
  },
  {
    id: 4,
    label: 'Step #4',
    title: 'Inspect & Confirm',
    desc: 'Check your parcel on arrival to release seller funds—or apply anytime to host your own live drops.',
    bgClass: 'bg-[#14532D]',
    textClass: 'text-white',
    subtextClass: 'text-[#E4FCD6]/85',
    borderClass: 'border-[#7CE84E]/25',
    restTransform: 'lg:rotate-[4.5deg] lg:translate-y-5',
    restZ: 'z-10',
  },
];

function StepIllustration({ stepId, isHovered }: { stepId: number; isHovered: boolean }) {
  const animClass = `w-36 h-32 sm:w-40 sm:h-36 mx-auto transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
    isHovered ? 'scale-110 -translate-y-1.5 -rotate-2' : 'scale-100 rotate-0'
  }`;

  if (stepId === 1) {
    // Editorial ink illustration: Buyer holding up a verified account card
    return (
      <svg viewBox="0 0 180 150" fill="none" className={animClass} aria-hidden="true">
        {/* Sparkles */}
        <path d="M28 34 L31 24 L34 34 L44 37 L34 40 L31 50 L28 40 L18 37 Z" fill="#0A0A0A" />
        <circle cx="148" cy="112" r="4" fill="#0A0A0A" />
        <path d="M150 28 L158 22 M154 38 L164 36" stroke="#0A0A0A" strokeWidth="2.5" strokeLinecap="round" />

        {/* Profile / ID Card held aloft */}
        <rect
          x="84"
          y="18"
          width="66"
          height="52"
          rx="10"
          transform="rotate(6 84 18)"
          fill="#FFFFFF"
          stroke="#0A0A0A"
          strokeWidth="3.2"
        />
        <circle cx="104" cy="40" r="8" fill="#0A0A0A" />
        <path d="M118 38 H138 M118 47 H132" stroke="#0A0A0A" strokeWidth="3" strokeLinecap="round" />
        {/* Check badge on card */}
        <circle cx="136" cy="58" r="9" fill="#14532D" stroke="#0A0A0A" strokeWidth="2.5" />
        <path d="M132 58 L135 61 L141 54" stroke="#7CE84E" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {/* Stylized playful striding character */}
        <circle cx="62" cy="54" r="11" fill="#0A0A0A" />
        <path
          d="M52 50 C42 46 34 55 37 64 C40 60 47 59 53 60"
          fill="#0A0A0A"
        />
        {/* Torso & raised arm holding card */}
        <path
          d="M60 66 L50 100 L72 100 L68 72 L92 56"
          stroke="#0A0A0A"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M54 76 L34 88" stroke="#0A0A0A" strokeWidth="6.5" strokeLinecap="round" />
        {/* Striding legs */}
        <path d="M55 100 L42 132 L32 132" stroke="#0A0A0A" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M68 100 L86 128 L98 126" stroke="#0A0A0A" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        {/* Ground shadow line */}
        <ellipse cx="66" cy="138" rx="34" ry="4" fill="#0A0A0A" fillOpacity="0.16" />
      </svg>
    );
  }

  if (stepId === 2) {
    // Editorial ink illustration: Live stream mobile stage + bidding paddles & hearts
    return (
      <svg viewBox="0 0 180 150" fill="none" className={animClass} aria-hidden="true">
        {/* Live broadcast waves */}
        <path d="M30 44 C22 54 22 70 30 80" stroke="#7CE84E" strokeWidth="3" strokeLinecap="round" />
        <path d="M20 36 C8 52 8 74 20 88" stroke="#7CE84E" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.55" />

        {/* Vertical Phone / Live Room Frame */}
        <rect
          x="52"
          y="16"
          width="74"
          height="116"
          rx="16"
          fill="#15181C"
          stroke="#7CE84E"
          strokeWidth="3.2"
        />
        {/* Top LIVE pill */}
        <rect x="63" y="27" width="34" height="14" rx="7" fill="#7CE84E" />
        <circle cx="71" cy="34" r="3" fill="#0A0A0A" />
        <path d="M78 34 H90" stroke="#0A0A0A" strokeWidth="2.6" strokeLinecap="round" />

        {/* Host silhouette & spotlight item inside stream */}
        <circle cx="89" cy="64" r="11" fill="#FFFFFF" />
        <path d="M72 95 C72 82 106 82 106 95" fill="#FFFFFF" />
        {/* Bid bar */}
        <rect x="62" y="103" width="54" height="16" rx="8" fill="#7CE84E" />
        <path d="M72 111 H98" stroke="#0A0A0A" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M103 108 L108 111 L103 114" stroke="#0A0A0A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />

        {/* Floating bid bubble + auction gavel spark on right */}
        <rect x="116" y="34" width="46" height="26" rx="12" fill="#E4FCD6" stroke="#0A0A0A" strokeWidth="2.5" />
        <text x="139" y="51" textAnchor="middle" fill="#0A0A0A" fontSize="11" fontWeight="900" fontFamily="Lato, sans-serif">
          R450
        </text>
        <path
          d="M142 78 C142 73 149 71 151 76 C153 71 160 73 160 78 C160 85 151 91 151 91 C151 91 142 85 142 78 Z"
          fill="#7CE84E"
        />
        <circle cx="144" cy="106" r="3.5" fill="#FFFFFF" fillOpacity="0.6" />
        <circle cx="156" cy="116" r="2.5" fill="#7CE84E" />
      </svg>
    );
  }

  if (stepId === 3) {
    // Editorial ink illustration: Escrow shield lock + flying SA courier parcel with speed lines
    return (
      <svg viewBox="0 0 180 150" fill="none" className={animClass} aria-hidden="true">
        {/* Speed motion lines */}
        <path d="M18 52 H44 M12 68 H36 M22 84 H42" stroke="#14532D" strokeWidth="3" strokeLinecap="round" />
        <path d="M146 32 L156 26 M152 44 L164 42" stroke="#0A0A0A" strokeWidth="2.5" strokeLinecap="round" />

        {/* Dynamic Parcel Box */}
        <g transform="rotate(-7 92 78)">
          <rect
            x="48"
            y="44"
            width="84"
            height="70"
            rx="14"
            fill="#FFFFFF"
            stroke="#0A0A0A"
            strokeWidth="3.2"
          />
          {/* Box tape / ribbon */}
          <path d="M48 72 H132" stroke="#0A0A0A" strokeWidth="3" />
          <path d="M90 44 V72" stroke="#0A0A0A" strokeWidth="3" />
          {/* Shipping label */}
          <rect x="60" y="84" width="32" height="18" rx="4" fill="#E4FCD6" stroke="#0A0A0A" strokeWidth="2.2" />
          <path d="M66 90 H85 M66 96 H79" stroke="#0A0A0A" strokeWidth="2.2" strokeLinecap="round" />
        </g>

        {/* Escrow Shield Seal overlapping top-right */}
        <path
          d="M126 24 L152 34 V56 C152 72 140 82 126 88 C112 82 100 72 100 56 V34 L126 24 Z"
          fill="#14532D"
          stroke="#0A0A0A"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Lock inside shield */}
        <rect x="117" y="54" width="18" height="15" rx="3.5" fill="#7CE84E" />
        <path d="M121 54 V49 C121 45.5 131 45.5 131 49 V54" stroke="#7CE84E" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="126" cy="61" r="2" fill="#0A0A0A" />

        {/* Ground shadow */}
        <ellipse cx="90" cy="134" rx="44" ry="4.5" fill="#14532D" fillOpacity="0.18" />
      </svg>
    );
  }

  // Step 4: Editorial ink illustration: Open parcel inspection + confirmed checkmark + celebration sparks
  return (
    <svg viewBox="0 0 180 150" fill="none" className={animClass} aria-hidden="true">
      {/* Celebration bursts */}
      <path d="M32 38 L35 28 L38 38 L48 41 L38 44 L35 54 L32 44 L22 41 Z" fill="#7CE84E" />
      <circle cx="148" cy="40" r="5" fill="#7CE84E" />
      <circle cx="136" cy="24" r="3" fill="#E4FCD6" />
      <path d="M148 72 L158 68 M24 78 L34 74" stroke="#7CE84E" strokeWidth="2.8" strokeLinecap="round" />

      {/* Open Delivered Parcel */}
      <path
        d="M46 72 L90 54 L134 72 L126 122 L90 134 L54 122 Z"
        fill="#0A0A0A"
        stroke="#7CE84E"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Open flaps */}
      <path d="M46 72 L30 56 L72 44 L90 54 Z" fill="#E4FCD6" stroke="#0A0A0A" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M134 72 L150 56 L108 44 L90 54 Z" fill="#E4FCD6" stroke="#0A0A0A" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M90 88 V134" stroke="#7CE84E" strokeWidth="2.6" strokeOpacity="0.55" />

      {/* Verified Check Seal popping out of parcel */}
      <circle cx="90" cy="44" r="22" fill="#7CE84E" stroke="#0A0A0A" strokeWidth="3.2" />
      <path
        d="M80 44 L87 51 L101 36"
        stroke="#0A0A0A"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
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
      className="w-full bg-white py-14 sm:py-20 px-4 sm:px-8 lg:px-14 border-t border-[#14532D]/10"
    >
      <div className="max-w-6xl mx-auto">
        {/* Large Rounded Editorial Stage Container (Image 2 Layout in Blaka Mint Theme) */}
        <div className="relative overflow-hidden rounded-[36px] sm:rounded-[48px] bg-[#E4FCD6] border border-[#14532D]/12 px-6 sm:px-10 lg:px-14 pt-10 sm:pt-14 pb-16 sm:pb-24 shadow-[0_24px_60px_-28px_rgba(20,83,45,0.2)]">
          {/* Soft Organic Background Blobs echoing reference composition */}
          <div
            className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-white/55 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-16 w-80 h-80 rounded-full bg-[#7CE84E]/30 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-20 right-8 w-80 h-80 rounded-full bg-[#14532D]/10 blur-3xl"
            aria-hidden="true"
          />

          {/* Top 3-Zone Editorial Header */}
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-start justify-between gap-6 mb-10 sm:mb-14">
            {/* Left: Display Headline */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#14532D]">
                How Buying Works
              </p>
              <h2 className="text-4xl sm:text-5xl lg:text-[56px] font-black tracking-tight leading-[0.98] text-[#0A0A0A]">
                How it works
              </h2>
            </div>

            {/* Center: Playful Tilted Editorial Callout Note */}
            <div className="lg:pt-2 lg:-rotate-3 max-w-[230px]">
              <p className="text-xs sm:text-[13px] font-bold italic leading-snug text-[#14532D]">
                Four steps from stream to doorstep — verified rooms, ZAR escrow &amp; SA courier tracking.
              </p>
            </div>

            {/* Right: Circular Blaka Emblem + Pill CTA Button */}
            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-3">
              <div
                className="w-11 h-11 rounded-full bg-white border-2 border-[#0A0A0A] flex items-center justify-center shadow-xs"
                aria-hidden="true"
              >
                <span className="font-black text-base tracking-tighter text-[#0A0A0A]">B.</span>
              </div>
              <button
                type="button"
                onClick={onPrimaryAction}
                className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0A0A0A] hover:bg-[#14532D] text-white font-black text-xs uppercase tracking-wider shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer whitespace-nowrap"
              >
                <span>{isAuthenticated ? 'Browse live rooms' : 'Become a member'}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#7CE84E] transition-transform duration-300 group-hover:translate-x-1" />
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

              let dynamicStateClasses = `${card.restTransform} ${card.restZ} shadow-[0_14px_32px_-16px_rgba(10,10,10,0.28)]`;
              if (isHovered) {
                dynamicStateClasses =
                  'lg:rotate-0 -translate-y-4 lg:-translate-y-7 scale-[1.03] lg:scale-[1.06] z-30 shadow-[0_32px_64px_-16px_rgba(10,10,10,0.42)]';
              } else if (isLeftSibling) {
                dynamicStateClasses = `${card.restTransform} ${card.restZ} lg:-translate-x-3 lg:scale-[0.97] opacity-90 shadow-[0_10px_24px_-16px_rgba(10,10,10,0.22)]`;
              } else if (isRightSibling) {
                dynamicStateClasses = `${card.restTransform} ${card.restZ} lg:translate-x-3 lg:scale-[0.97] opacity-90 shadow-[0_10px_24px_-16px_rgba(10,10,10,0.22)]`;
              }

              return (
                <article
                  key={card.id}
                  tabIndex={0}
                  onMouseEnter={() => setHoveredId(card.id)}
                  onFocus={() => setHoveredId(card.id)}
                  onBlur={() => setHoveredId(null)}
                  className={`relative flex flex-col justify-between rounded-[28px] border ${card.bgClass} ${card.textClass} ${card.borderClass} p-6 sm:p-7 lg:w-[270px] lg:min-h-[370px] ${
                    index > 0 ? 'lg:-ml-5' : ''
                  } transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-[#0A0A0A]/30 ${dynamicStateClasses}`}
                >
                  {/* Top Centered Editorial Step Tag */}
                  <div className="text-center">
                    <span className="inline-block font-serif italic font-bold text-sm tracking-tight opacity-90">
                      {card.label}
                    </span>
                  </div>

                  {/* Center Bespoke Ink Illustration */}
                  <div className="my-4 sm:my-5 flex items-center justify-center">
                    <StepIllustration stepId={card.id} isHovered={isHovered} />
                  </div>

                  {/* Bottom Title + Description */}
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
