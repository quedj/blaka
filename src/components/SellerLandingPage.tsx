import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  DollarSign,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  Users,
} from 'lucide-react';
import { CurrentUser } from '../types';
import { STREAM_TAXONOMY_CATEGORIES } from '../services/streamTaxonomy';
import { BlakaMascot, BlakaMascotName, BlakaSingleColorLogo } from './BlakaMascots';

interface SellerLandingPageProps {
  currentUser?: CurrentUser;
  isAuthenticated: boolean;
  isVerifiedSeller: boolean;
  onStartSellerWizard: () => void;
  onOpenSellerStudio: () => void;
  onBack: () => void;
  onOpenLogin: () => void;
}

const SELLER_FAQS = [
  {
    q: 'Do I need a buyer account first to become a seller?',
    a: 'No — both paths are supported. If you are already registered as a buyer, you simply convert your account in 4 quick steps. If you are brand new to Blaka, our step-by-step wizard registers your full account and sets up your Seller Studio in one flow.',
  },
  {
    q: 'What are the selling fees on Blaka?',
    a: 'Listing products and creating your custom standalone storefront is R0/month. When an item sells, Blaka charges a transparent 5% marketplace fee plus standard 2.9% ZAR payment processing — you keep over 92% of every sale.',
  },
  {
    q: 'How do payouts and South African shipping work?',
    a: 'Winning bids and Buy Now purchases lock immediately in Blaka ZAR Escrow. Ship nationwide via PUDO Smart Lockers or The Courier Guy; once delivery is confirmed, funds release straight to your South African bank account (FNB, Capitec, Standard Bank, Nedbank, ABSA, TymeBank, or Investec).',
  },
  {
    q: 'Can I host interactive classes or workshops, not just auctions?',
    a: 'Yes! Blaka supports 4 stream formats — DROP, AUCTION, LIVE, and CLASS. Education, Sports & Fitness, Tech & Gaming, Home & Lifestyle, Hair & Wigs/Skincare, and Music/Faith teachings can all run ticketed CLASS sessions with digital notes and 1-on-1 follow-ups.',
  },
];

export default function SellerLandingPage({
  isAuthenticated,
  isVerifiedSeller,
  onStartSellerWizard,
  onOpenSellerStudio,
  onBack,
  onOpenLogin,
}: SellerLandingPageProps) {
  const [activeStep, setActiveStep] = useState<number>(1);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const primaryAction = isVerifiedSeller ? onOpenSellerStudio : onStartSellerWizard;
  const primaryCtaLabel = isVerifiedSeller
    ? 'Open Seller Studio'
    : isAuthenticated
      ? 'Convert Buyer Account to Seller'
      : 'Create Seller Account Now';

  return (
    <div className="min-h-full w-full bg-[#000000] text-[#FFFFFF] antialiased selection:bg-[#CCFF00] selection:text-[#000000]">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 h-16 px-4 sm:px-8 lg:px-14 bg-[#000000]/92 backdrop-blur-xl border-b border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs font-bold text-white cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <BlakaSingleColorLogo color="#CCFF00" eyeColor="#000000" size="md" />
          <span className="hidden md:inline-block px-2.5 py-0.5 rounded-full bg-[#8941FF]/25 border border-[#8941FF]/50 text-[#E4E4E4] text-[10px] font-black uppercase tracking-wider">
            For Sellers
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {!isAuthenticated && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-4 py-2 rounded-full text-xs font-bold text-white/80 hover:text-[#CCFF00] cursor-pointer"
            >
              Log in
            </button>
          )}
          <button
            type="button"
            onClick={primaryAction}
            className="px-4 sm:px-5 py-2 rounded-full bg-[#CCFF00] hover:bg-white text-[#000000] text-xs font-black cursor-pointer transition-colors"
          >
            {isVerifiedSeller ? 'Seller Studio' : 'Start Selling'}
          </button>
        </div>
      </header>

      {/* ================================================================= */}
      {/* HERO: WHATNOT-INSPIRED SELLER LANDING HERO IN BLAKA 7-COLOR THEME */}
      {/* ================================================================= */}
      <section className="relative overflow-hidden bg-[#8941FF] text-white pt-14 sm:pt-20 pb-0 px-5 sm:px-10 lg:px-16">
        {/* Playful Mixed-Size Blaka Mascots Framing the Seller Hero */}
        <div className="pointer-events-none hidden sm:block absolute top-8 left-8 -rotate-12 opacity-95 animate-blaka-float-a">
          <BlakaMascot name="rocket" color="#CCFF00" eyeColor="#000000" size={44} />
        </div>
        <div className="pointer-events-none hidden md:block absolute top-10 left-[46%] rotate-12 opacity-95 animate-blaka-float-b">
          <BlakaMascot name="star" color="#FF6915" eyeColor="#000000" size={38} />
        </div>
        <div className="pointer-events-none hidden sm:block absolute top-10 right-10 lg:right-16 rotate-6 opacity-95 animate-blaka-float-c">
          <BlakaMascot name="crown" color="#CCFF00" eyeColor="#000000" size={50} />
        </div>
        <div className="pointer-events-none hidden lg:block absolute top-32 right-[26%] -rotate-12 opacity-95 animate-blaka-float-d">
          <BlakaMascot name="bubble" color="#FFFFFF" eyeColor="#8941FF" size={36} />
        </div>
        <div className="pointer-events-none hidden md:block absolute top-[44%] right-6 lg:right-10 rotate-12 opacity-95 animate-blaka-float-a">
          <BlakaMascot name="spark" color="#000000" eyeColor="#CCFF00" size={42} />
        </div>
        <div className="pointer-events-none hidden xl:block absolute top-[54%] left-[44%] -rotate-6 opacity-90 animate-blaka-float-b">
          <BlakaMascot name="palette" color="#FF6915" eyeColor="#000000" size={30} />
        </div>
        <div className="pointer-events-none hidden sm:block absolute bottom-6 left-6 rotate-12 opacity-90 animate-blaka-float-c">
          <BlakaMascot name="ghost" color="#FFFFFF" eyeColor="#8941FF" size={28} />
        </div>
        <div className="pointer-events-none hidden lg:block absolute top-24 right-[14%] -rotate-6 opacity-90 animate-blaka-float-b">
          <BlakaMascot name="gamepad" color="#FF6915" eyeColor="#000000" size={32} />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-end">
          <div className="lg:col-span-6 space-y-6 pb-14 sm:pb-20 self-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/30 border border-white/20 text-[11px] font-black uppercase tracking-wider text-[#CCFF00]">
              <Store className="w-3.5 h-3.5" />
              <span>Blaka Seller Program · South Africa (ZAR)</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[0.98] uppercase">
              Turn Live Viewers Into <span className="text-[#CCFF00]">Paying Customers.</span>
            </h1>

            <p className="text-sm sm:text-base text-white/90 max-w-xl leading-relaxed font-medium">
              Launch live video auctions, 24-hour Flash Drops, interactive ticketed classes, and your own standalone branded storefront — backed by instant ZAR escrow and nationwide PUDO &amp; Courier Guy delivery.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={primaryAction}
                className="px-7 py-4 rounded-full bg-[#CCFF00] hover:bg-white text-[#000000] font-black text-xs sm:text-sm uppercase tracking-wider inline-flex items-center gap-2.5 shadow-2xl cursor-pointer transition-all active:scale-95"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#how-selling-works"
                className="px-6 py-4 rounded-full bg-black/35 hover:bg-black/55 border border-white/25 text-white font-black text-xs sm:text-sm uppercase tracking-wider transition-colors"
              >
                How Selling Works
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg border-t border-white/20">
              <div>
                <p className="text-2xl sm:text-3xl font-black text-[#CCFF00]">R0</p>
                <p className="text-[11px] font-bold text-white/80">Monthly storefront fee</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-black text-white">5%</p>
                <p className="text-[11px] font-bold text-white/80">Platform fee on sales</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-black text-white">9</p>
                <p className="text-[11px] font-bold text-white/80">Custom shop templates</p>
              </div>
            </div>
          </div>

          {/* Right Visual: Full-Height Transparent Creator & Ring-Light Cutout */}
          <div className="lg:col-span-6 relative flex items-end justify-center lg:justify-end self-end">
            <div
              className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] sm:w-[440px] sm:h-[440px] rounded-full blur-3xl opacity-45"
              style={{
                background:
                  'radial-gradient(circle, rgba(204,255,0,0.55) 0%, rgba(255,105,21,0.25) 45%, rgba(137,65,255,0) 72%)',
              }}
            />
            <img
              src="/assets/seller-hero-creator.png"
              alt="Blaka live seller streaming with ring light and smartphone"
              className="relative z-10 w-full max-w-[460px] lg:max-w-[560px] h-auto object-contain object-bottom drop-shadow-[0_24px_45px_rgba(0,0,0,0.45)] select-none pointer-events-none"
            />
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 2: HOW SELLING ON BLAKA WORKS, IN 4 STEPS                 */}
      {/* ================================================================= */}
      <section
        id="how-selling-works"
        className="relative w-full bg-[#000000] text-[#FFFFFF] py-16 sm:py-24 px-5 sm:px-10 lg:px-16 border-t border-white/[0.08]"
      >
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#FF6915]">
              <BlakaMascot name="star" color="#CCFF00" eyeColor="#000000" size={18} />
              <span>How selling on Blaka works, in 4 steps</span>
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#FFFFFF]">
              A new way of selling live
            </h2>
            <p className="text-sm text-[#E4E4E4]/70">
              Already a Blaka buyer? Convert in minutes. Brand new? Register directly as a seller in one guided flow.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
            {[
              {
                num: 1,
                title: 'Register or Convert',
                desc: 'New sellers create their full account right inside the wizard; existing buyers convert seamlessly without losing their profile or followers.',
                mascot: 'star' as BlakaMascotName,
                mascotColor: '#CCFF00',
              },
              {
                num: 2,
                title: 'Pick Your Storefront',
                desc: 'Choose from 9 standalone brand templates with your own colors, logo, cover banner, and collection rows — feels like your own website.',
                mascot: 'palette' as BlakaMascotName,
                mascotColor: '#FF6915',
              },
              {
                num: 3,
                title: 'Go Live or Run Classes',
                desc: 'Launch DROP, AUCTION, LIVE, or CLASS shows across 7 top-level categories. Queue lots, showcase items on camera, or sell show merch.',
                mascot: 'rocket' as BlakaMascotName,
                mascotColor: '#8941FF',
              },
              {
                num: 4,
                title: 'Ship & Get Paid in ZAR',
                desc: 'Every winning bid locks in ZAR Escrow automatically. Drop at any PUDO Smart Locker or dispatch via The Courier Guy for verified payout.',
                mascot: 'shield' as BlakaMascotName,
                mascotColor: '#E4E4E4',
              },
            ].map((step) => {
              const isActive = activeStep === step.num;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveStep(step.num)}
                  onMouseEnter={() => setActiveStep(step.num)}
                  className={`text-left rounded-2xl p-6 flex flex-col justify-between min-h-[280px] transition-all duration-300 cursor-pointer border ${
                    isActive
                      ? 'bg-[#CCFF00] text-[#000000] border-[#CCFF00] -translate-y-1 shadow-2xl shadow-[#CCFF00]/15'
                      : 'bg-[#111115] text-[#FFFFFF] border-[#525252]/40 hover:border-[#8941FF]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono text-sm font-black ${
                          isActive ? 'bg-[#000000] text-[#CCFF00]' : 'bg-white/10 text-[#E4E4E4]'
                        }`}
                      >
                        {step.num}
                      </span>
                      <BlakaMascot
                        name={step.mascot}
                        color={isActive ? '#000000' : step.mascotColor}
                        eyeColor={isActive ? '#CCFF00' : '#000000'}
                        size={26}
                      />
                    </div>
                    <h3 className="text-lg font-black tracking-tight">{step.title}</h3>
                    <p
                      className={`text-xs leading-relaxed ${
                        isActive ? 'text-[#000000]/80 font-medium' : 'text-[#E4E4E4]/70'
                      }`}
                    >
                      {step.desc}
                    </p>
                  </div>
                  <div className="pt-4 text-[11px] font-black uppercase tracking-wider opacity-75">
                    Step 0{step.num} →
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 3: 7 CATEGORIES & WHAT YOU CAN SELL / TEACH               */}
      {/* ================================================================= */}
      <section className="w-full bg-[#09090D] py-16 sm:py-24 px-5 sm:px-10 lg:px-16 border-t border-white/[0.08]">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-[#CCFF00]">
                7 Top-Level Categories
              </p>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
                Built for boutiques, collectors, educators &amp; creators
              </h2>
            </div>
            <button
              type="button"
              onClick={primaryAction}
              className="px-6 py-3 rounded-full bg-[#8941FF] hover:bg-[#9D5EFF] text-white text-xs font-black uppercase tracking-wider cursor-pointer self-start md:self-auto"
            >
              {primaryCtaLabel} →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {STREAM_TAXONOMY_CATEGORIES.map((cat) => (
              <div
                key={cat.id}
                className="rounded-2xl bg-[#111116] border border-white/10 p-5 space-y-3 hover:border-[#CCFF00]/45 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <BlakaMascot name={cat.mascot} color={cat.mascotColor} eyeColor="#000000" size={24} />
                    <h3 className="text-base font-black text-white">{cat.label}</h3>
                  </div>
                  {cat.classFit !== 'none' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#CCFF00]/15 text-[#CCFF00] text-[10px] font-black">
                      <GraduationCap className="w-3 h-3" />
                      CLASS
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#E4E4E4]/70 leading-relaxed">{cat.classRuleSummary}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {cat.subTags.slice(0, 4).map((st) => (
                    <span
                      key={st.id}
                      className="px-2 py-0.5 rounded-md bg-white/[0.06] text-[10px] font-bold text-white/80"
                    >
                      {st.label}
                    </span>
                  ))}
                  {cat.subTags.length > 4 && (
                    <span className="px-2 py-0.5 rounded-md bg-white/[0.04] text-[10px] font-bold text-white/50">
                      +{cat.subTags.length - 4} more
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 4: SELLER INFRASTRUCTURE & PAYOUTS                        */}
      {/* ================================================================= */}
      <section className="w-full bg-[#000000] py-16 sm:py-24 px-5 sm:px-10 lg:px-16 border-t border-white/[0.08]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: <ShieldCheck className="w-6 h-6 text-[#CCFF00]" />,
              title: 'Zero-Chargeback ZAR Escrow',
              desc: 'Buyers must authenticate before bidding or purchasing. Funds lock securely in escrow before you ever pack a parcel.',
            },
            {
              icon: <Truck className="w-6 h-6 text-[#FF6915]" />,
              title: 'PUDO & Courier Guy Built-In',
              desc: 'Nationwide locker-to-locker and door-to-door tracking built right into Seller Studio order management.',
            },
            {
              icon: <Layers className="w-6 h-6 text-[#8941FF]" />,
              title: 'Standalone Brand Storefront',
              desc: 'Customize your own independent storefront URL, palette, typography, and collections while keeping 100% brand identity.',
            },
            {
              icon: <DollarSign className="w-6 h-6 text-[#CCFF00]" />,
              title: 'Multi-Stream Monetization',
              desc: 'Earn from live auctions, 24-hour Flash Drops, in-stream merch shelves, ticketed CLASS workshops, and ZAR viewer tips.',
            },
          ].map((feat) => (
            <div
              key={feat.title}
              className="rounded-2xl bg-[#111116] border border-white/10 p-6 space-y-3"
            >
              <div className="w-11 h-11 rounded-2xl bg-white/[0.06] flex items-center justify-center">
                {feat.icon}
              </div>
              <h3 className="text-base font-black text-white">{feat.title}</h3>
              <p className="text-xs text-[#E4E4E4]/70 leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 5: SELLER FAQ & FINAL CTA                                 */}
      {/* ================================================================= */}
      <section className="w-full bg-[#09090D] py-16 sm:py-24 px-5 sm:px-10 lg:px-16 border-t border-white/[0.08]">
        <div className="max-w-4xl mx-auto space-y-10">
          <div className="text-center space-y-2">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-[#FF6915]">
              Seller Questions Answered
            </p>
            <h2 className="text-3xl sm:text-4xl font-black text-white">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-3">
            {SELLER_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl bg-[#111116] border border-white/10 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-sm font-black text-white">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#CCFF00] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs text-[#E4E4E4]/75 leading-relaxed border-t border-white/5 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Final Seller CTA Box */}
          <div className="rounded-3xl bg-gradient-to-br from-[#8941FF] via-[#6D28D9] to-[#000000] border border-white/15 p-8 sm:p-10 text-center space-y-5">
            <div className="inline-flex items-center justify-center gap-2">
              <BlakaMascot name="star" color="#CCFF00" eyeColor="#000000" size={28} />
              <BlakaMascot name="rocket" color="#FF6915" eyeColor="#000000" size={32} />
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Ready to launch your first live drop or class?
            </h3>
            <p className="text-xs sm:text-sm text-white/85 max-w-lg mx-auto">
              Complete our guided step-by-step seller setup in under 3 minutes and unlock full Seller Studio access immediately.
            </p>
            <button
              type="button"
              onClick={primaryAction}
              className="px-8 py-4 rounded-full bg-[#CCFF00] hover:bg-white text-[#000000] font-black text-xs sm:text-sm uppercase tracking-wider inline-flex items-center gap-2.5 shadow-xl cursor-pointer transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>{primaryCtaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
