import React, { useState } from 'react';
import { executePayRogenCheckout } from '../services/mockBackend';
import { PayRogenCheckoutResponse } from '../types';

interface PayRogenModalProps {
  isOpen: boolean;
  onClose: () => void;
  lotTitle: string;
  amountUSD: number;
  sellerId: string;
  onSuccess: (res: PayRogenCheckoutResponse) => void;
}

export default function PayRogenModal({
  isOpen,
  onClose,
  lotTitle,
  amountUSD,
  sellerId,
  onSuccess,
}: PayRogenModalProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<PayRogenCheckoutResponse | null>(null);

  if (!isOpen) return null;

  const sellerSplit = (amountUSD * 0.92).toFixed(2);
  const platformFee = (amountUSD * 0.08).toFixed(2);

  const handleConfirmEscrow = async () => {
    setIsProcessing(true);
    try {
      const response = await executePayRogenCheckout(amountUSD, sellerId, lotTitle);
      setResult(response);
      onSuccess(response);
    } catch (err) {
      console.warn('[Escrow Checkout] Payment notice:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-neutral-200 relative text-left">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-500 hover:text-black transition-colors"
        >
          ✕
        </button>

        {!result ? (
          <div>
            {/* Header */}
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                PayRogen Sandbox • USDC Escrow
              </span>
            </div>
            <h3 className="text-xl font-bold text-neutral-900 tracking-tight">
              Secure Escrow Checkout
            </h3>
            <p className="text-xs text-neutral-500 mt-1 mb-5">
              Funds are locked in PayRogen smart escrow and only released to the seller after delivery confirmation.
            </p>

            {/* Item summary box */}
            <div className="bg-neutral-50 rounded-xl p-3.5 border border-neutral-200 mb-4">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-xs text-neutral-500">Active Winning Lot</div>
                  <div className="text-sm font-bold text-neutral-900 mt-0.5">{lotTitle}</div>
                  <div className="text-[11px] text-neutral-400 mt-0.5">Seller: @{sellerId}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-black text-neutral-900">{amountUSD} USDC</div>
                  <div className="text-[10px] text-amber-600 font-semibold">≈ ${(amountUSD * 1).toFixed(2)} USD</div>
                </div>
              </div>
            </div>

            {/* Split breakdown */}
            <div className="space-y-2 mb-6 text-xs">
              <div className="flex justify-between text-neutral-600">
                <span>Seller Payout (92%)</span>
                <span className="font-semibold text-neutral-800">{sellerSplit} USDC</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>Platform Marketplace Fee (8%)</span>
                <span className="font-semibold text-neutral-800">{platformFee} USDC</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>Escrow Smart Vault Security</span>
                <span className="font-semibold text-emerald-600">Zero Buyer Gas Fee</span>
              </div>
              <div className="border-t border-neutral-200 pt-2 flex justify-between font-bold text-sm text-neutral-900">
                <span>Total Escrow Deposit</span>
                <span className="text-amber-600">{amountUSD}.00 USDC</span>
              </div>
            </div>

            {/* Pay Button */}
            <button
              onClick={handleConfirmEscrow}
              disabled={isProcessing}
              className="w-full py-3 bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-black font-bold text-sm rounded-full transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-400/20 disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  <span>Locking USDC in Escrow...</span>
                </>
              ) : (
                <>
                  <span>Deposit {amountUSD} USDC to Escrow</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="text-center py-2">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-2xl mx-auto mb-3">
              ✓
            </div>
            <h3 className="text-lg font-bold text-neutral-900">Escrow Locked Successfully</h3>
            <p className="text-xs text-neutral-500 mt-1 mb-4">
              PayRogen sandbox transaction recorded. Seller notified to initiate dispatch.
            </p>

            <div className="bg-neutral-50 p-3.5 rounded-xl border border-neutral-200 text-left text-xs space-y-1.5 mb-5 font-mono">
              <div className="text-neutral-500">Tx ID: <span className="text-neutral-900 font-semibold">{result.transactionId}</span></div>
              <div className="text-neutral-500">Vault: <span className="text-neutral-900">{result.escrowAddress}</span></div>
              <div className="text-neutral-500">Amount: <span className="text-emerald-700 font-bold">{result.amount} USDC</span></div>
              <div className="text-neutral-500">Status: <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md font-sans text-[11px] font-bold">{result.status}</span></div>
            </div>

            <button
              onClick={() => {
                setResult(null);
                onClose();
              }}
              className="w-full py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white font-semibold text-xs rounded-full transition-colors"
            >
              Back to Live Show
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
