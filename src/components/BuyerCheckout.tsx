import React, { useState, useEffect, useMemo } from 'react';
import { executePaystackEscrowZAR } from '../services/mockBackend';
import {
  completeEscrowCheckout,
  initializePaystackPayment,
  verifyPaystackPayment,
} from '../services/apiClient';
import { ShieldCheck, Lock, CreditCard, Building2, QrCode, CheckCircle2, ChevronRight, X, Clock } from 'lucide-react';

interface WonItemState {
  itemId?: string;
  auctionId?: string;
  streamId?: string;
  title: string;
  price: number;
  sellerName: string;
  sellerHandle?: string;
  imageUrl: string;
  isDigital?: boolean;
}

interface BuyerCheckoutProps {
  item: WonItemState | null;
  buyerName?: string;
  buyerHandle?: string;
  onConfirmAndPay: () => void;
  onBackToHome: () => void;
  onBackToLiveStream?: () => void;
  onOpenWinnerSellerChat?: (info: { lotTitle: string; sellerName: string; winnerName: string; priceZAR: number; imageUrl?: string }) => void;
  showToast: (msg: string, icon?: string) => void;
}

const PUDO_LOCKER_OPTIONS = [
  'PUDO Locker #492 - Rosebank Mall, Johannesburg (Gauteng)',
  'PUDO Locker #108 - Sandton City Level 2, Sandton (Gauteng)',
  'PUDO Locker #315 - Menlyn Park Super Locker, Pretoria (Gauteng)',
  'PUDO Locker #220 - V&A Waterfront Victoria Wharf, Cape Town (WC)',
  'PUDO Locker #184 - Canal Walk Shopping Centre, Century City (WC)',
  'PUDO Locker #540 - Gateway Theatre of Shopping, Umhlanga (KZN)',
  'PUDO Locker #612 - Mall of Africa Crystal Court, Midrand (Gauteng)',
];

// Synthetic web audio chime for tactile feedback
function playChime() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.12); // E5
    osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.24); // G5
    osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.36); // C6
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  } catch (e) {
    // AudioContext blocked or unsupported, silently continue
  }
}

export default function BuyerCheckout({
  item,
  buyerName = 'Buyer',
  buyerHandle = '@member',
  onConfirmAndPay,
  onBackToHome,
  onBackToLiveStream,
  onOpenWinnerSellerChat,
  showToast,
}: BuyerCheckoutProps) {
  const [shippingMethod, setShippingMethod] = useState<'pudo' | 'courier-guy' | 'digital'>(
    item?.isDigital ? 'digital' : 'pudo'
  );
  const [pudoLockerAddress, setPudoLockerAddress] = useState(PUDO_LOCKER_OPTIONS[0]);
  const [buyerAddress, setBuyerAddress] = useState('44 Oxford Road, Sandton, 2196');
  const [paymentStep, setPaymentStep] = useState<'review' | 'confirmed'>('review');
  const [escrowResult, setEscrowResult] = useState<any>(null);
  const [digitalDownloadUrl, setDigitalDownloadUrl] = useState<string | null>(null);

  // Paystack Modal State
  const [isPaystackOpen, setIsPaystackOpen] = useState(false);
  const [paystackTab, setPaystackTab] = useState<'card' | 'eft' | 'snapscan'>('card');
  const [cardNumber, setCardNumber] = useState('4084 0841 9920 1842');
  const [cardExpiry, setCardExpiry] = useState('08/28');
  const [cardCvv, setCardCvv] = useState('382');
  const [selectedBank, setSelectedBank] = useState('Capitec');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [lockerPin] = useState(() => Math.floor(100000 + Math.random() * 900000));
  const idempotencyKey = useMemo(
    () => `chk-${item?.itemId || item?.auctionId || item?.streamId || 'lot'}-${Date.now()}`,
    [item?.itemId, item?.auctionId, item?.streamId]
  );

  useEffect(() => {
    if (item?.isDigital) {
      setShippingMethod('digital');
    } else if (item && shippingMethod === 'digital') {
      setShippingMethod('pudo');
    }
  }, [item]);

  // Notify when cart is empty
  useEffect(() => {
    if (!item) {
      showToast('Cart is empty.', 'shopping_cart');
    }
  }, [item]);

  // If cart is empty, render clean empty state
  if (!item) {
    return (
      <div className="bg-white text-black min-h-full flex flex-col items-center justify-center p-6 sm:p-12 pb-28 antialiased selection:bg-black selection:text-white text-center">
        <div className="max-w-md w-full p-8 rounded-3xl bg-neutral-50 border border-neutral-200 shadow-sm space-y-4">
          <div className="w-16 h-16 rounded-full bg-neutral-200 text-neutral-600 flex items-center justify-center mx-auto">
            <span className="material-symbols-outlined text-[32px]">shopping_cart</span>
          </div>
          <h2 className="text-2xl font-black text-neutral-950 tracking-tight">
            Cart is empty.
          </h2>
          <p className="text-xs text-neutral-500 leading-relaxed">
            You don't have any won auction lots or active purchases waiting for checkout. Join a live stream or timed auction to place a bid.
          </p>
          <div className="pt-2">
            <button
              onClick={onBackToHome}
              className="w-full py-3.5 px-6 rounded-full bg-black hover:bg-neutral-800 active:scale-95 text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">storefront</span>
              <span>Browse Marketplace</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeItem: WonItemState = item;
  const resolvedSellerHandle = activeItem.sellerHandle
    ? activeItem.sellerHandle.startsWith('@')
      ? activeItem.sellerHandle
      : `@${activeItem.sellerHandle}`
    : `@${activeItem.sellerName.toLowerCase().replace(/[^a-z0-9_]+/g, '_')}`;
  const resolvedBuyerHandle = buyerHandle.startsWith('@') ? buyerHandle : `@${buyerHandle}`;

  const shippingCost = activeItem.isDigital || shippingMethod === 'digital' ? 0 : shippingMethod === 'pudo' ? 60 : 120;
  const subtotal = activeItem.price;
  const escrowProtectionFee = Math.round(subtotal * 0.05 * 100) / 100; // Authoritative 5% escrow guarantee
  const totalZAR = Number((subtotal + shippingCost + escrowProtectionFee).toFixed(2));

  const handleOpenPaystack = (e: React.FormEvent) => {
    e.preventDefault();
    setIsPaystackOpen(true);
  };

  const handleAuthorizePaystack = async () => {
    if (isProcessingPayment) return;
    setIsProcessingPayment(true);
    try {
      // 1. Initialize authoritative Paystack ZAR Escrow charge (item_purchase ONLY uses Escrow)
      const psInit = await initializePaystackPayment({
        paymentType: 'item_purchase',
        amountZAR: subtotal + shippingCost,
        recipientHandle: resolvedSellerHandle,
        recipientName: activeItem.sellerName,
        streamId: activeItem.streamId,
        itemId: activeItem.itemId,
        title: activeItem.title,
        idempotencyKey,
      });

      if (!psInit.ok || !psInit.reference) {
        setIsProcessingPayment(false);
        setIsPaystackOpen(false);
        showToast(psInit.error || 'Paystack initialization failed.', 'error');
        return;
      }

      // If live/test Paystack secret key is configured, open real Paystack ZAR checkout window
      if (psInit.mode !== 'sandbox' && psInit.authorizationUrl) {
        window.open(psInit.authorizationUrl, '_blank', 'noopener,noreferrer');
      }

      const psVerify = await verifyPaystackPayment(psInit.reference);
      if (!psVerify.ok) {
        setIsProcessingPayment(false);
        setIsPaystackOpen(false);
        showToast(psVerify.error || 'Paystack payment not yet verified.', 'warning');
        return;
      }

      const localRef = executePaystackEscrowZAR(activeItem.title, resolvedSellerHandle, totalZAR);
      const authoritativeRef = psInit.reference || localRef.transactionId;

      const carrierLabel =
        shippingMethod === 'digital' || activeItem.isDigital
          ? 'Instant Digital Download'
          : shippingMethod === 'pudo'
          ? 'PUDO Smart Locker'
          : 'The Courier Guy';

      const res = await completeEscrowCheckout({
        orderNumber: authoritativeRef,
        idempotencyKey,
        itemId: activeItem.itemId,
        auctionId: activeItem.auctionId,
        streamId: activeItem.streamId,
        itemTitle: activeItem.title,
        itemImageUrl: activeItem.imageUrl,
        buyerName,
        buyerHandle: resolvedBuyerHandle,
        sellerName: activeItem.sellerName,
        sellerHandle: resolvedSellerHandle,
        totalZAR,
        subtotalZAR: subtotal,
        shippingZAR: shippingCost,
        escrowFeeZAR: escrowProtectionFee,
        shippingAddressOrLocker:
          shippingMethod === 'digital' || activeItem.isDigital
            ? 'Digital Vault Fulfilment'
            : shippingMethod === 'pudo'
            ? pudoLockerAddress
            : buyerAddress,
        carrier: carrierLabel,
        paystackReference: authoritativeRef,
      });

      setIsProcessingPayment(false);

      if (!res.success) {
        setIsPaystackOpen(false);
        showToast(res.error || 'Checkout authorization failed.', 'error');
        return;
      }

      setIsPaystackOpen(false);
      setEscrowResult({
        ...localRef,
        transactionId: res.orderNumber || authoritativeRef,
        totalZAR: res.order?.total_zar ?? totalZAR,
        paystackMode: psInit.mode,
      });
      if (res.digitalDownloadUrl) {
        setDigitalDownloadUrl(res.digitalDownloadUrl);
      }
      setPaymentStep('confirmed');
      playChime();
      showToast(
        'Paystack Escrow confirmed! Seller receives payout Monday 00:00 AM after delivery.',
        'verified_user'
      );
    } catch (err: any) {
      setIsProcessingPayment(false);
      setIsPaystackOpen(false);
      showToast(err?.message || 'Paystack checkout error.', 'error');
    }
  };

  const handleShareWinCard = () => {
    navigator.clipboard?.writeText(
      `ðŸ† I just won ${activeItem.title} on Blaka for R ${activeItem.price.toLocaleString()}! Shop live South African drops: https://blaka.co.za`
    );
    showToast('Win Card summary copied to clipboard! Share on X / WhatsApp.', 'share');
  };

  return (
    <div className="bg-white text-black min-h-full flex flex-col p-4 sm:p-8 pb-28 antialiased selection:bg-black selection:text-white">
      <div className="max-w-2xl mx-auto w-full space-y-6">
        {/* Navigation Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-neutral-200 gap-2">
          <div className="flex items-center gap-3">
            {onBackToLiveStream ? (
              <button
                onClick={onBackToLiveStream}
                className="flex items-center gap-1.5 text-xs font-bold text-neutral-700 hover:text-black cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                <span>Back to Live Stream</span>
              </button>
            ) : (
              <button
                onClick={onBackToHome}
                className="flex items-center gap-1.5 text-xs font-bold text-neutral-600 hover:text-black cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                <span>Return to Discovery</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-xs font-black uppercase text-neutral-800">
            <span className="material-symbols-outlined text-[16px] text-emerald-600">shield</span>
            <span>Paystack Escrow Checkout</span>
          </div>
        </div>

        {paymentStep === 'review' ? (
          <div className="space-y-6 animate-fadeIn">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#8941FF] block">
                WON AUCTION CHECKOUT
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-neutral-950 tracking-tight mt-1">
                Finalize Secure Order
              </h1>
              <p className="text-xs text-neutral-500">
                Your payment is held safely in escrow until you inspect and receive the item.
              </p>
            </div>

            {/* Won Item Summary Card */}
            <div className="p-4 bg-neutral-50 rounded-3xl border border-neutral-200 flex items-center gap-4">
              <img
                src={activeItem.imageUrl}
                alt={activeItem.title}
                className="w-20 h-20 rounded-2xl object-cover border border-neutral-200 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-black uppercase text-[#8941FF] tracking-wider block">
                  Winning Bid
                </span>
                <h3 className="text-sm font-black text-neutral-950 truncate">{activeItem.title}</h3>
                <p className="text-xs text-neutral-500 mt-0.5">Seller: {resolvedSellerHandle}</p>
                <span className="text-base font-black text-neutral-950 font-mono block mt-1">
                  R {activeItem.price.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Delivery Selection: PUDO Locker vs The Courier Guy vs Digital */}
            <div className="space-y-3">
              <label className="text-xs font-black uppercase tracking-wider text-neutral-900 block">
                {activeItem.isDigital ? 'Digital Asset Fulfilment' : 'Select South African Delivery Carrier'}
              </label>

              {activeItem.isDigital ? (
                <div className="p-4 rounded-2xl border border-black bg-neutral-50 ring-1 ring-black flex items-center justify-between">
                  <div>
                    <span className="text-xs font-black text-neutral-950">Instant Digital Download</span>
                    <p className="text-[11px] text-neutral-500 mt-0.5">
                      Download link unlocked immediately upon Paystack Escrow settlement.
                    </p>
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-700">R 0</span>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div
                      onClick={() => setShippingMethod('pudo')}
                      className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                        shippingMethod === 'pudo'
                          ? 'border-black bg-neutral-50 ring-1 ring-black'
                          : 'border-neutral-200 hover:border-neutral-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-neutral-950">PUDO Smart Locker</span>
                        <span className="text-xs font-mono font-bold text-neutral-800">R 60</span>
                      </div>
                      <p className="text-[11px] text-neutral-500 mt-1">
                        Collect from over 1,200 secure lockers nationwide 24/7 with SMS PIN.
                      </p>
                    </div>

                    <div
                      onClick={() => setShippingMethod('courier-guy')}
                      className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                        shippingMethod === 'courier-guy'
                          ? 'border-black bg-neutral-50 ring-1 ring-black'
                          : 'border-neutral-200 hover:border-neutral-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-neutral-950">The Courier Guy</span>
                        <span className="text-xs font-mono font-bold text-neutral-800">R 120</span>
                      </div>
                      <p className="text-[11px] text-neutral-500 mt-1">
                        Door-to-door tracked priority express delivery across South Africa.
                      </p>
                    </div>
                  </div>

                  {shippingMethod === 'pudo' ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-neutral-700 block">Choose Your Nearby PUDO Locker</label>
                        <span className="text-[10px] text-emerald-600 font-bold">24/7 Access</span>
                      </div>
                      <select
                        value={pudoLockerAddress}
                        onChange={(e) => setPudoLockerAddress(e.target.value)}
                        className="w-full px-4 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-semibold outline-none focus:border-black cursor-pointer"
                      >
                        {PUDO_LOCKER_OPTIONS.map((locker) => (
                          <option key={locker} value={locker}>
                            {locker}
                          </option>
                        ))}
                      </select>
                      <p className="text-[10px] text-neutral-400">
                        Your 6-digit locker collection PIN will be generated upon escrow deposit.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-neutral-700 block">Street Delivery Address</label>
                      <input
                        type="text"
                        value={buyerAddress}
                        onChange={(e) => setBuyerAddress(e.target.value)}
                        className="w-full px-4 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-medium outline-none focus:border-black"
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Escrow Guarantee Notice */}
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-900 space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Blaka Buyer Escrow Protection</span>
              </div>
              <p className="text-[11px] leading-relaxed text-emerald-800">
                Your payment of R {totalZAR.toLocaleString()} is held safely in escrow. The seller will only be paid once delivery is confirmed.
              </p>
            </div>

            {/* Financial Ledger Breakdown */}
            <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-2 text-xs">
              <div className="flex justify-between text-neutral-600">
                <span>Item Price / Winning Bid</span>
                <span className="font-mono text-neutral-900">R {subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>
                  {shippingMethod === 'digital' || activeItem.isDigital
                    ? 'Instant Digital Fulfilment'
                    : `South African Shipping (${shippingMethod === 'pudo' ? 'PUDO Locker' : 'The Courier Guy'})`}
                </span>
                <span className="font-mono text-neutral-900">R {shippingCost}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>Escrow Guarantee Fee (5%)</span>
                <span className="font-mono text-neutral-900">R {escrowProtectionFee.toLocaleString()}</span>
              </div>
              <div className="pt-2 border-t border-neutral-200 flex justify-between font-black text-sm text-neutral-950">
                <span>Total Due in Rands</span>
                <span className="font-mono text-base">R {totalZAR.toLocaleString()}</span>
              </div>
            </div>

            {/* Pay Button */}
            <button
              onClick={handleOpenPaystack}
              className="w-full py-4 bg-black hover:bg-neutral-900 active:scale-95 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-xl transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4 text-[#0ba4db]" />
              <span>Pay with Paystack (R {totalZAR.toLocaleString()})</span>
            </button>
          </div>
        ) : (
          /* ========================================================= */
          /* PAYMENT SUCCESS & BLACK-AND-WHITE SOCIAL SHAREABLE WIN CARD */
          /* ========================================================= */
          <div className="space-y-6 text-center animate-fadeIn">
            <div className="w-16 h-16 rounded-full bg-black text-white flex items-center justify-center mx-auto shadow-md">
              <CheckCircle2 className="w-8 h-8 text-emerald-400" />
            </div>

            <div>
              <span className="text-[10px] font-black uppercase text-emerald-600 tracking-widest block">
                ESCROW DEPOSIT CONFIRMED
              </span>
              <h2 className="text-2xl font-black text-neutral-950 mt-1">
                You Won the Auction!
              </h2>
              <p className="text-xs text-neutral-600 mt-1">
                Transaction ID: <code className="font-mono font-bold">{escrowResult?.transactionId}</code>
              </p>
            </div>

            {/* Digital Asset Fulfilment Card */}
            {digitalDownloadUrl && (
              <div className="p-5 bg-neutral-950 text-white border border-neutral-800 rounded-3xl text-left flex items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 block">
                    DIGITAL ASSET UNLOCKED
                  </span>
                  <p className="text-xs text-neutral-300 mt-0.5">
                    Your verified purchase entitles you to download this digital asset immediately.
                  </p>
                </div>
                <a
                  href={digitalDownloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 bg-[#8941FF] hover:bg-[#0A0A0A] text-white font-black text-xs uppercase rounded-full shrink-0"
                >
                  Download Asset
                </a>
              </div>
            )}

            {/* PUDO Smart Locker PIN Collection Card (If PUDO was chosen) */}
            {shippingMethod === 'pudo' && !activeItem.isDigital && (
              <div className="p-5 bg-emerald-50/70 border border-emerald-300 rounded-3xl text-left space-y-3">
                <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-black uppercase tracking-wider text-emerald-950">
                      PUDO Locker Collection Code
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-800">
                    <Clock className="w-3 h-3" />
                    <span>48h Pickup Window</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] text-emerald-700 font-bold uppercase">Locker Access PIN</span>
                    <div className="text-2xl font-black font-mono tracking-widest text-emerald-950 mt-0.5">
                      {lockerPin.toString().slice(0, 3)} - {lockerPin.toString().slice(3)}
                    </div>
                  </div>
                  <div className="bg-white px-3 py-1.5 rounded-xl border border-emerald-300 text-center">
                    <span className="text-[9px] font-bold text-neutral-500 uppercase block">Box Size</span>
                    <span className="text-xs font-black text-neutral-900 font-mono">Medium (M)</span>
                  </div>
                </div>

                <p className="text-[11px] text-emerald-900">
                  <strong>{pudoLockerAddress}</strong>
                </p>
              </div>
            )}

            {/* Social Shareable Black-and-White Win Card (Prompt requirement) */}
            <div className="p-6 bg-black text-white rounded-3xl border-2 border-neutral-800 text-left space-y-4 shadow-2xl relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/20 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-base font-black tracking-widest uppercase">BLAKA</span>
                  <span className="px-2 py-0.5 rounded bg-white text-black text-[9px] font-black uppercase">
                    WINNER CARD
                  </span>
                </div>
                <span className="text-[10px] font-mono font-bold text-neutral-400">
                  {new Date().toLocaleDateString()}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <img
                  src={activeItem.imageUrl}
                  alt={activeItem.title}
                  className="w-20 h-20 rounded-2xl object-cover border border-white/20 shrink-0"
                />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block">
                    GRAIL LOT ACQUIRED
                  </span>
                  <h3 className="text-sm font-black text-white leading-tight truncate">
                    {activeItem.title}
                  </h3>
                  <span className="text-lg font-black text-white font-mono block mt-1">
                    Final Bid: R {activeItem.price.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-neutral-400">
                    Seller: {resolvedSellerHandle}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-neutral-400">
                <span>Escrow Verified by Blaka</span>
                <span>
                  Carrier:{' '}
                  {shippingMethod === 'digital' || activeItem.isDigital
                    ? 'Instant Digital'
                    : shippingMethod === 'pudo'
                    ? 'PUDO Locker'
                    : 'The Courier Guy'}
                </span>
              </div>
            </div>

            {/* Share and Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <button
                onClick={handleShareWinCard}
                className="w-full sm:flex-1 py-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-900 font-black text-xs uppercase tracking-wider rounded-full transition-colors cursor-pointer flex items-center justify-center gap-2 border border-neutral-300"
              >
                <span className="material-symbols-outlined text-[16px]">share</span>
                <span>Share Win Card</span>
              </button>

              {onOpenWinnerSellerChat && (
                <button
                  onClick={() =>
                    onOpenWinnerSellerChat({
                      lotTitle: activeItem.title,
                      sellerName: resolvedSellerHandle,
                      winnerName: resolvedBuyerHandle,
                      priceZAR: activeItem.price,
                      imageUrl: activeItem.imageUrl,
                    })
                  }
                  className="w-full sm:flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider rounded-full transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">chat</span>
                  <span>Chat with Seller</span>
                </button>
              )}

              {onBackToLiveStream && (
                <button
                  onClick={onBackToLiveStream}
                  className="w-full sm:flex-1 py-3 bg-[#8941FF] hover:bg-[#0A0A0A] text-white font-black text-xs uppercase tracking-wider rounded-full transition-all cursor-pointer shadow-lg flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">live_tv</span>
                  <span>Return to Live Show</span>
                </button>
              )}

              <button
                onClick={onConfirmAndPay}
                className="w-full sm:flex-1 py-3 bg-black hover:bg-neutral-800 text-white font-black text-xs uppercase tracking-wider rounded-full transition-all cursor-pointer shadow-lg"
              >
                Track in Purchases →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* SECURE ESCROW CHECKOUT MODAL */}
      {/* ========================================================= */}
      {isPaystackOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full border border-neutral-200 shadow-2xl overflow-hidden animate-scaleIn">
            {/* Escrow Header */}
            <div className="p-4 bg-[#0ba4db] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center font-black text-sm">
                  <ShieldCheck className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider">Paystack Checkout</h3>
                  <span className="text-[10px] text-white/80">ZAR 256-bit Secured Payment</span>
                </div>
              </div>
              <button
                onClick={() => setIsPaystackOpen(false)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            {/* Order Price Header */}
            <div className="p-4 bg-neutral-50 border-b border-neutral-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-neutral-500 font-bold uppercase block">Amount in Escrow</span>
                <span className="text-lg font-black font-mono text-neutral-950">R {totalZAR.toLocaleString()}</span>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-neutral-200 text-neutral-800 text-[10px] font-bold">
                Test Mode
              </span>
            </div>

            {/* Channel Tabs */}
            <div className="flex border-b border-neutral-200 text-xs font-bold text-neutral-600 bg-neutral-100/60">
              <button
                onClick={() => setPaystackTab('card')}
                className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  paystackTab === 'card' ? 'bg-white text-black border-b-2 border-black font-black' : 'hover:text-black'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Card</span>
              </button>
              <button
                onClick={() => setPaystackTab('eft')}
                className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  paystackTab === 'eft' ? 'bg-white text-black border-b-2 border-black font-black' : 'hover:text-black'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Instant EFT</span>
              </button>
              <button
                onClick={() => setPaystackTab('snapscan')}
                className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  paystackTab === 'snapscan' ? 'bg-white text-black border-b-2 border-black font-black' : 'hover:text-black'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>SnapScan</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4">
              {paystackTab === 'card' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-[10px] font-bold text-neutral-500 uppercase block mb-1">Card Number</label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full px-3 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-mono font-bold outline-none focus:border-black"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-neutral-500 uppercase block mb-1">Expiry</label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="w-full px-3 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-mono font-bold outline-none focus:border-black"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-neutral-500 uppercase block mb-1">CVV</label>
                      <input
                        type="password"
                        maxLength={3}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        className="w-full px-3 py-2 bg-neutral-50 border border-neutral-300 rounded-xl text-xs font-mono font-bold outline-none focus:border-black"
                      />
                    </div>
                  </div>
                </div>
              )}

              {paystackTab === 'eft' && (
                <div className="space-y-2.5">
                  <span className="text-[10px] font-bold text-neutral-500 uppercase block">Select SA Bank (Ozow EFT)</span>
                  <div className="grid grid-cols-3 gap-2">
                    {['Capitec', 'FNB', 'Standard Bank', 'Nedbank', 'ABSA', 'TymeBank'].map((bank) => (
                      <button
                        key={bank}
                        type="button"
                        onClick={() => setSelectedBank(bank)}
                        className={`p-2 rounded-xl border text-[11px] font-bold cursor-pointer transition-all ${
                          selectedBank === bank ? 'border-black bg-neutral-900 text-white' : 'border-neutral-200 bg-neutral-50 text-neutral-800'
                        }`}
                      >
                        {bank}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {paystackTab === 'snapscan' && (
                <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200 text-center space-y-2">
                  <div className="w-24 h-24 mx-auto bg-white p-2 rounded-xl border border-neutral-300 flex items-center justify-center">
                    <QrCode className="w-20 h-20 text-neutral-900" />
                  </div>
                  <p className="text-xs font-bold text-neutral-800">Scan QR with SnapScan or Banking App</p>
                  <span className="text-[10px] text-neutral-400 block">Funds automatically held in Blaka Escrow</span>
                </div>
              )}

              {/* Authorize Button */}
              <button
                disabled={isProcessingPayment}
                onClick={handleAuthorizePaystack}
                className="w-full py-3 bg-[#0ba4db] hover:bg-[#098bb9] text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isProcessingPayment ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Connecting 3D Secure...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Authorize R {totalZAR.toLocaleString()}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
