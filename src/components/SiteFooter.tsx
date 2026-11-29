import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import { AppView } from '../types';

interface SiteFooterProps {
  onNavigate?: (view: AppView) => void;
  onSelectCategory?: (macroId: string) => void;
  onOpenScanner?: () => void;
  onBecomeSeller?: () => void;
  onOpenCreatives?: () => void;
  onOpenRateBlaka?: () => void;
}

type SellDocKey = 'seller-guidelines' | 'escrow-payouts' | 'shipping-partners';

const SELL_DOCS: Record<
  SellDocKey,
  { title: string; eyebrow: string; summary: string; points: string[] }
> = {
  'seller-guidelines': {
    eyebrow: 'Sell on Blaka',
    title: 'Seller Guidelines',
    summary:
      'Every live auction and fixed-price drop on Blaka must represent authentic, accurately graded items ready for dispatch within South Africa.',
    points: [
      'Complete KYC identity verification and Seller Onboarding before hosting live shows.',
      'Show real physical condition on camera—zero counterfeit, replica, or undisclosed damaged goods.',
      'Dispatch sold orders within 48 business hours via PUDO or The Courier Guy with valid tracking.',
      'Maintain high fulfillment standards to keep Verified Studio status and priority homepage placement.',
    ],
  },
  'escrow-payouts': {
    eyebrow: 'Sell on Blaka',
    title: 'Escrow Payouts (ZAR)',
    summary:
      'Blaka protects both collectors and sellers through automated ZAR escrow settlement powered by Paystack.',
    points: [
      'Buyer funds are captured and locked in Blaka Escrow immediately when the hammer drops.',
      'Sellers ship with confidence knowing full payment is already secured before dispatch.',
      'Once delivery is confirmed by tracking or buyer inspection, net proceeds release to your SA bank account.',
      'Transparent flat platform fees with full payout statements inside Seller Studio.',
    ],
  },
  'shipping-partners': {
    eyebrow: 'Logistics & Fulfillment',
    title: 'Shipping Partners (PUDO / The Courier Guy)',
    summary:
      'Nationwide tracked delivery across South Africa through our integrated courier and smart locker network.',
    points: [
      'PUDO Locker-to-Locker: Fast, affordable 24/7 drop-off and collection at over 1,200 lockers nationwide.',
      'The Courier Guy Door-to-Door: Express insured courier delivery for high-value grails, timepieces, and art.',
      'Automated waybill tracking synced directly to buyer and seller order timelines.',
      'Optional high-value transit insurance available at checkout for rare Vault lots.',
    ],
  },
};

export default function SiteFooter({
  onNavigate,
  onSelectCategory,
  onBecomeSeller,
  onOpenCreatives,
  onOpenRateBlaka,
}: SiteFooterProps) {
  const [activeDoc, setActiveDoc] = useState<SellDocKey | null>(null);

  const handleShopLink = (
    target: 'live' | 'vault' | 'creatives' | 'market_live' | 'clearout' | 'motors' | 'tech'
  ) => {
    if (target === 'creatives') {
      if (onOpenCreatives) {
        onOpenCreatives();
      } else {
        onNavigate?.('creatives-explore');
      }
      return;
    }
    if (target === 'live') {
      onSelectCategory?.('all');
      onNavigate?.('home');
      return;
    }
    onSelectCategory?.(target);
    onNavigate?.('home');
  };

  const navigateAndScrollTop = (view: AppView) => {
    onNavigate?.(view);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const renderColumn = (
    heading: string,
    items: Array<{ label: string; onClick: () => void }>
  ) => (
    <div className="space-y-3">
      <h4 className="text-xs font-black uppercase tracking-wider text-[#0A0A0A]">
        {heading}
      </h4>
      <ul className="space-y-2.5">
        {items.map((item) => (
          <li key={item.label}>
            <button
              type="button"
              onClick={item.onClick}
              className="text-sm text-[#14532D]/85 hover:text-[#0A0A0A] hover:underline decoration-[#14532D] underline-offset-4 transition-colors cursor-pointer text-left leading-snug font-medium"
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );

  const doc = activeDoc ? SELL_DOCS[activeDoc] : null;

  return (
    <>
      <footer className="w-full bg-[#E4FCD6]/55 border-t border-[#14532D]/15 px-5 sm:px-10 lg:px-16 py-12 text-left">
        <div className="max-w-7xl mx-auto space-y-10">
          {/* Responsive Multi-Column Footer Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Brand Column */}
            <div className="lg:col-span-4 space-y-3">
              <div className="flex items-center gap-2">
                <img
                  src="/assets/aistudio/image_5d41d7ca.png"
                  alt="BLAKA mark"
                  className="h-8 w-8 object-contain shrink-0 mix-blend-multiply"
                  referrerPolicy="no-referrer"
                />
                <img
                  src="/assets/aistudio/image_fe01f239.png"
                  alt="BLAKA"
                  className="h-7 w-auto object-contain shrink-0 mix-blend-multiply"
                  referrerPolicy="no-referrer"
                />
              </div>
              <p className="text-sm font-medium text-neutral-600 max-w-xs leading-relaxed">
                Where X is the rare item hard to find.
              </p>
            </div>

            {/* 4 Link Columns (2x2 on mobile, 4 side-by-side on tablet/desktop) */}
            <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8">
              {renderColumn('Shop', [
                { label: 'Live Auctions', onClick: () => handleShopLink('live') },
                { label: 'The Vault', onClick: () => handleShopLink('vault') },
                { label: 'Creatives', onClick: () => handleShopLink('creatives') },
                { label: 'The Market', onClick: () => handleShopLink('market_live') },
                { label: 'Clearout', onClick: () => handleShopLink('clearout') },
                { label: 'Motors', onClick: () => handleShopLink('motors') },
                { label: 'Tech', onClick: () => handleShopLink('tech') },
              ])}

              {renderColumn('Sell', [
                {
                  label: 'Become a Seller',
                  onClick: () =>
                    onBecomeSeller ? onBecomeSeller() : navigateAndScrollTop('seller-onboarding'),
                },
                {
                  label: 'Seller Guidelines',
                  onClick: () => setActiveDoc('seller-guidelines'),
                },
                {
                  label: 'Escrow Payouts',
                  onClick: () => setActiveDoc('escrow-payouts'),
                },
                {
                  label: 'Shipping Partners (PUDO/Courier Guy)',
                  onClick: () => setActiveDoc('shipping-partners'),
                },
              ])}

              {renderColumn('Support', [
                {
                  label: 'Help Center',
                  onClick: () => navigateAndScrollTop('help-center'),
                },
                {
                  label: 'AI Scanner Guide',
                  onClick: () => navigateAndScrollTop('ai-scanner-guide'),
                },
                {
                  label: 'Buyer Protection',
                  onClick: () => navigateAndScrollTop('buyer-protection'),
                },
                {
                  label: 'Contact Us',
                  onClick: () => navigateAndScrollTop('contact-us'),
                },
                ...(onOpenRateBlaka
                  ? [
                      {
                        label: 'Rate Blaka ★',
                        onClick: onOpenRateBlaka,
                      },
                    ]
                  : []),
              ])}

              {renderColumn('Company', [
                { label: 'About Us', onClick: () => navigateAndScrollTop('about-us') },
                { label: 'Careers', onClick: () => navigateAndScrollTop('careers') },
                { label: 'Press', onClick: () => navigateAndScrollTop('press') },
                {
                  label: 'Terms of Service',
                  onClick: () => navigateAndScrollTop('terms-of-service'),
                },
                {
                  label: 'Privacy Policy',
                  onClick: () => navigateAndScrollTop('privacy-policy'),
                },
              ])}
            </div>
          </div>

          {/* Quiet Legal Strip */}
          <div className="pt-6 border-t border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-neutral-500">
            <span>© {new Date().getFullYear()} Blaka South Africa. All rights reserved.</span>
            <span>South Africa (ZAR) · Escrow Protected Exchange</span>
          </div>
        </div>
      </footer>

      {/* Monochrome Sell Guidelines Info Modal */}
      {doc && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveDoc(null)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl border border-neutral-200 shadow-2xl p-6 sm:p-7 space-y-5 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-neutral-500">
                  {doc.eyebrow}
                </span>
                <h3 className="text-xl font-bold text-black tracking-tight">
                  {doc.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                className="w-9 h-9 rounded-lg bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-black cursor-pointer shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-sm text-neutral-600 leading-relaxed">{doc.summary}</p>

            <ul className="space-y-2.5 text-sm text-neutral-800">
              {doc.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-black mt-0.5 shrink-0" aria-hidden="true" />
                  <span className="leading-snug">{pt}</span>
                </li>
              ))}
            </ul>

            <div className="pt-3 flex flex-wrap items-center justify-end gap-2.5 border-t border-neutral-200">
              {(activeDoc === 'seller-guidelines' || activeDoc === 'escrow-payouts') && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveDoc(null);
                    if (onBecomeSeller) onBecomeSeller();
                    else navigateAndScrollTop('seller-onboarding');
                  }}
                  className="px-4 py-2.5 rounded-lg bg-black hover:bg-neutral-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Become a Seller
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                className="px-4 py-2.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-black text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
