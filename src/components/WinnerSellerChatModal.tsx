import React, { useState, useEffect, useCallback } from 'react';
import { X, Send, ShieldCheck, Package, Loader2 } from 'lucide-react';
import { fetchDirectMessages, sendDirectMessage } from '../services/apiClient';
import { liveSync } from '../services/liveSyncBus';

interface WinnerSellerChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  lotTitle: string;
  sellerName: string;
  winnerName: string;
  priceZAR: number;
  imageUrl?: string;
  showToast: (msg: string, icon?: string) => void;
}

interface DirectMessage {
  id: string;
  senderHandle: string;
  recipientHandle: string;
  text: string;
  timestamp: string;
  isMine: boolean;
}

function normalizeAt(val: string): string {
  const clean = String(val || '').trim().replace(/^@+/, '').toLowerCase();
  return `@${clean || 'member'}`;
}

export default function WinnerSellerChatModal({
  isOpen,
  onClose,
  lotTitle,
  sellerName,
  winnerName,
  priceZAR,
  imageUrl,
  showToast,
}: WinnerSellerChatModalProps) {
  const sellerHandle = normalizeAt(sellerName);
  const buyerHandle = normalizeAt(winnerName);
  const participants = [buyerHandle, sellerHandle].sort();
  const slug = lotTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40);
  const threadKey = `dm:${participants[0]}:${participants[1]}:${slug || 'order'}`;

  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [inputMsg, setInputMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const fetchThread = useCallback(async () => {
    if (!isOpen) return;
    setIsLoading(true);
    try {
      const rows = await fetchDirectMessages({ threadKey });
      setMessages(
        rows.map((m: any) => ({
          id: m.id,
          senderHandle: normalizeAt(m.sender_handle),
          recipientHandle: normalizeAt(m.recipient_handle),
          text: m.body,
          timestamp: m.created_at
            ? new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : 'Just now',
          isMine: normalizeAt(m.sender_handle) === buyerHandle,
        }))
      );
    } catch {
      // keep existing state cleanly
    } finally {
      setIsLoading(false);
    }
  }, [isOpen, threadKey, buyerHandle]);

  useEffect(() => {
    if (!isOpen) return;
    fetchThread();
    const unsub = liveSync.subscribe((event) => {
      if (event.type === 'DIRECT_MESSAGE_SENT' && event.payload.threadKey === threadKey) {
        fetchThread();
      }
    });
    return () => unsub();
  }, [isOpen, fetchThread, threadKey]);

  if (!isOpen) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = inputMsg.trim();
    if (!cleanText || isSending) return;

    setIsSending(true);
    try {
      const res = await sendDirectMessage({
        threadKey,
        senderHandle: buyerHandle,
        recipientHandle: sellerHandle,
        lotTitle,
        priceZar: priceZAR,
        body: cleanText,
      });
      if (!res.ok) {
        showToast(res.error || 'Could not send message. Please try again.', 'error');
        return;
      }

      const saved = res.message;
      const newMsg: DirectMessage = {
        id: saved?.id || `m-${Date.now()}`,
        senderHandle: buyerHandle,
        recipientHandle: sellerHandle,
        text: saved?.body || cleanText,
        timestamp: saved?.created_at
          ? new Date(saved.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isMine: true,
      };
      setMessages((prev) => [...prev, newMsg]);
      setInputMsg('');
      liveSync.broadcast({
        type: 'DIRECT_MESSAGE_SENT',
        payload: {
          threadKey,
          senderHandle: buyerHandle,
          recipientHandle: sellerHandle,
          body: newMsg.text,
          createdAt: saved?.created_at || new Date().toISOString(),
        },
      });
      showToast('Message delivered to seller inbox.', 'send');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn select-none">
      <div className="bg-neutral-900 border border-neutral-700 w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[580px] max-h-[92vh]">
        {/* Header */}
        <div className="p-4 bg-neutral-950 border-b border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={lotTitle}
                className="w-10 h-10 rounded-xl object-cover border border-neutral-700 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-neutral-800 flex items-center justify-center text-neutral-400 shrink-0">
                <Package className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-white truncate">{sellerHandle}</span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-400 font-bold px-1.5 py-0.5 rounded-full border border-emerald-500/30">
                  Verified Seller
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 truncate">
                Won: {lotTitle} â€¢{' '}
                <strong className="text-white font-mono">R {priceZAR.toLocaleString()}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Escrow Assurance Banner */}
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 flex items-center justify-between text-[11px] text-amber-300">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Escrow Protected: Funds released only after delivery confirmation.</span>
          </div>
          <span className="text-[10px] font-mono font-bold text-amber-400">ZA Escrow</span>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#0a0c10]">
          {isLoading ? (
            <div className="h-full flex items-center justify-center text-neutral-400 gap-2 text-xs">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading conversation...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 space-y-2">
              <Package className="w-8 h-8 text-neutral-600" />
              <p className="text-xs font-bold text-neutral-300">
                Direct Order Thread with {sellerHandle}
              </p>
              <p className="text-[11px] text-neutral-500 max-w-xs">
                Confirm your nearest PUDO locker or courier address below. Messages are saved to your Blaka Inbox.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.isMine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed shadow-md ${
                    m.isMine
                      ? 'bg-[#8941FF] text-white rounded-br-xs'
                      : 'bg-neutral-800 text-neutral-100 rounded-bl-xs border border-neutral-700'
                  }`}
                >
                  <p>{m.text}</p>
                </div>
                <span className="text-[10px] text-neutral-500 mt-1 px-1">
                  {m.senderHandle} Â· {m.timestamp}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Input Footer */}
        <form
          onSubmit={handleSend}
          className="p-3 bg-neutral-950 border-t border-neutral-800 flex items-center gap-2"
        >
          <input
            type="text"
            value={inputMsg}
            onChange={(e) => setInputMsg(e.target.value)}
            placeholder="Type locker number, address, or question for seller..."
            className="flex-1 bg-neutral-900 border border-neutral-700 focus:border-white text-white text-xs px-3.5 py-2.5 rounded-xl outline-none placeholder:text-neutral-500 transition-colors"
          />
          <button
            type="submit"
            disabled={isSending || !inputMsg.trim()}
            className="bg-[#8941FF] hover:bg-[#0A0A0A] disabled:opacity-50 text-white p-2.5 rounded-xl cursor-pointer transition-all shadow-md active:scale-95 flex items-center justify-center shrink-0"
            title="Send Message"
          >
            {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}
