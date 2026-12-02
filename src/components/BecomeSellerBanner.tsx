import React, { useState } from 'react';
import { ArrowRight, Store } from 'lucide-react';

interface BecomeSellerBannerProps {
  onBecomeSeller: () => void;
  onDismiss?: () => void;
  variant?: 'medium-rectangle' | 'sidebar';
  className?: string;
}

export default function BecomeSellerBanner({
  onBecomeSeller,
  onDismiss,
  variant = 'medium-rectangle',
  className = '',
}: BecomeSellerBannerProps) {
  const [imgFailed, setImgFailed] = useState(false);

  // Standard IAB Medium Rectangle web banner dimensions: 300x250px (or responsive sidebar 256px wide, 250px tall)
  const sizeClass =
    variant === 'medium-rectangle'
      ? 'w-[300px] h-[250px]'
      : 'w-full h-[250px]';

  return (
    <div
      className={`relative ${sizeClass} rounded-2xl overflow-hidden border border-neutral-200 shadow-lg select-none group bg-[#12141a] ${className}`}
    >
      {!imgFailed ? (
        <img
          src="https://pub-f9b4281225b243478dd20017894c3cab.r2.dev/showcase/woman-promoting-cloths-from-thrift-store_2__3bc084d1.jpg"
          alt="Creator promoting vintage clothes live on Blaka"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#0A0A0A] via-[#14532D] to-[#0A0A0A] flex items-center justify-center">
          <Store className="w-10 h-10 text-[#7CE84E]/40" />
        </div>
      )}

      {/* Measured contrast scrim for 4.5:1+ legibility across mobile/desktop frames */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/92 via-[#0A0A0A]/50 to-[#0A0A0A]/25 pointer-events-none" />

      {/* Top row: Blaka Seller badge + optional dismiss */}
      <div className="relative z-10 p-3.5 flex items-center justify-between">
        <span className="text-[10px] font-black uppercase tracking-wider text-[#7CE84E] bg-[#0A0A0A]/70 backdrop-blur-xs px-2.5 py-0.5 rounded-full border border-[#7CE84E]/30">
          Blaka Sellers
        </span>
        {onDismiss && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDismiss();
            }}
            className="w-6 h-6 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center text-xs cursor-pointer transition-colors"
            aria-label="Close"
          >
            ✕
          </button>
        )}
      </div>

      {/* Bottom copy + primary CTA */}
      <div className="absolute inset-x-0 bottom-0 z-10 p-4 text-left space-y-2">
        <div>
          <h3 className="text-base font-black text-white leading-tight tracking-tight">
            Turn Your Rack Into Live Sales
          </h3>
          <p className="text-[11px] text-neutral-200 leading-snug mt-1">
            Stream fashion, collectibles &amp; thrift drops to buyers across SA with Escrow payouts.
          </p>
        </div>

        <button
          type="button"
          onClick={onBecomeSeller}
          className="w-full py-2 px-3.5 rounded-full bg-[#7CE84E] hover:bg-white text-[#0A0A0A] font-black text-xs tracking-wide transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md whitespace-nowrap"
        >
          <span>Become a Seller</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>
    </div>
  );
}
