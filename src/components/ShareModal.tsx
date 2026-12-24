import React, { useState } from 'react';
import { Check, Copy, Mail, MessageCircle, Share2, X } from 'lucide-react';
import { BlakaMascot } from './BlakaMascots';

export interface SharePayload {
  title: string;
  subtitle?: string;
  url: string;
  imageUrl?: string;
  priceLabel?: string;
}

interface ShareModalProps {
  payload: SharePayload | null;
  onClose: () => void;
  showToast: (msg: string, icon?: string) => void;
}

export default function ShareModal({ payload, onClose, showToast }: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  if (!payload) return null;

  const shareText = `${payload.title}${payload.priceLabel ? ` (${payload.priceLabel})` : ''} on BLAKA — South Africa's Live Video Marketplace`;
  const encodedUrl = encodeURIComponent(payload.url);
  const encodedText = encodeURIComponent(shareText);

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(payload.url);
      } else {
        const input = document.createElement('input');
        input.value = payload.url;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      showToast('Share link copied to clipboard!', 'check_circle');
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      showToast('Unable to copy automatically — select the link below.', 'info');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: payload.title,
          text: shareText,
          url: payload.url,
        });
        showToast('Shared via your device!', 'share');
        onClose();
        return;
      } catch {
        // user cancelled native share sheet
      }
    }
    handleCopyLink();
  };

  const channels = [
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      bg: '#CCFF00',
      text: '#000000',
      href: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
      icon: <MessageCircle className="w-4 h-4" />,
    },
    {
      id: 'x',
      label: 'X / Twitter',
      bg: '#181820',
      text: '#FFFFFF',
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      icon: <span className="font-black text-sm leading-none">𝕏</span>,
    },
    {
      id: 'facebook',
      label: 'Facebook',
      bg: '#8941FF',
      text: '#FFFFFF',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      icon: <span className="font-black text-sm leading-none">f</span>,
    },
    {
      id: 'email',
      label: 'Email',
      bg: '#FF6915',
      text: '#FFFFFF',
      href: `mailto:?subject=${encodedText}&body=${encodedText}%0A%0A${encodedUrl}`,
      icon: <Mail className="w-4 h-4" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-[#0D0D12] border border-[#525252]/60 shadow-[0_32px_90px_rgba(0,0,0,0.95)] overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/10 bg-[#08080B] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BlakaMascot name="bubble" color="#8941FF" eyeColor="#FFFFFF" size={22} />
            <h3 className="text-sm font-black text-white">Share on BLAKA</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            aria-label="Close share dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Preview Card */}
          <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#16161C] border border-white/10">
            {payload.imageUrl && (
              <img
                src={payload.imageUrl}
                alt={payload.title}
                className="w-14 h-14 rounded-xl object-cover border border-white/10 shrink-0"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black text-white truncate">{payload.title}</p>
              {payload.subtitle && (
                <p className="text-[11px] text-[#E4E4E4]/65 truncate mt-0.5">{payload.subtitle}</p>
              )}
              {payload.priceLabel && (
                <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-[#CCFF00]/15 text-[#CCFF00] text-[10px] font-black">
                  {payload.priceLabel}
                </span>
              )}
            </div>
          </div>

          {/* Channel Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            {channels.map((ch) => (
              <a
                key={ch.id}
                href={ch.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => showToast(`Opening ${ch.label} share...`, 'share')}
                className="h-11 px-3.5 rounded-xl font-black text-xs inline-flex items-center justify-center gap-2 border border-white/10 hover:opacity-90 transition-opacity"
                style={{ backgroundColor: ch.bg, color: ch.text }}
              >
                {ch.icon}
                <span>{ch.label}</span>
              </a>
            ))}
          </div>

          {/* Native Device Share (Android / iOS / Web Share API) */}
          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="w-full h-11 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-black inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Share2 className="w-4 h-4 text-[#CCFF00]" />
              <span>Share via Device Apps</span>
            </button>
          )}

          {/* Direct Copy Link Input */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider text-white/50">
              Direct Link
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={payload.url}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#16161C] border border-white/12 text-[11px] font-mono text-[#E4E4E4] outline-none"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="h-10 px-4 rounded-xl bg-[#CCFF00] hover:bg-white text-[#000000] text-xs font-black inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
