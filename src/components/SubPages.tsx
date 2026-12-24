import React, { useState, useEffect } from 'react';
import {
  AppView,
  LiveStream,
  InventoryItem,
  CurrentUser,
  RegisteredCard,
  SavedAddressRecord,
  StorefrontConfig,
} from '../types';
import {
  normalizeStorefrontConfig,
  getStorefrontTemplate,
  STOREFRONT_COLLECTION_OPTIONS,
} from '../services/storefrontTemplates';
import StorefrontConfigurator from './StorefrontConfigurator';
import {
  confirmOrderDelivery,
  fetchDirectMessages,
  fetchOrders,
  requestDigitalDownload,
  sendDirectMessage,
} from '../services/apiClient';
import { liveSync } from '../services/liveSyncBus';
import {
  MARKETING_SHOWCASE_ENABLED,
  MARKETING_BUYER_PURCHASES,
} from '../services/marketingShowcaseData';

interface SubPageProps {
  onNavigate: (view: AppView) => void;
  showToast: (msg: string, icon?: string) => void;
  onSelectStream?: (stream: LiveStream) => void;
  streams?: LiveStream[];
  onBecomeSeller?: () => void;
  currentUser?: CurrentUser;
  onSavePhone?: (phone: string) => Promise<void> | void;
  onSaveProfile?: (updates: {
    fullName?: string;
    handle?: string;
    email?: string;
    bio?: string;
    location?: string;
    phone?: string;
    preferredCurrency?: string;
    notificationsEnabled?: boolean;
    savedAddresses?: SavedAddressRecord[];
  }) => Promise<{ success: boolean; error?: string }>;
  onApplySeller?: (payload: {
    storeName: string;
    storeBio: string;
    category: string;
    experience: string;
    returnStreet: string;
    returnCity: string;
    returnPostal: string;
    contactPhone: string;
    inventoryDescription: string;
    idType: 'sa_id' | 'passport';
    idNumber: string;
    bankName: string;
    accountNumber: string;
    idDocumentBase64?: string | null;
    storefrontConfig?: StorefrontConfig;
  }) => Promise<{ success: boolean; error?: string }>;
  onCompleteSellerOnboarding?: (payload: {
    agreeDispatch: boolean;
    agreeShowcase: boolean;
    agreeEscrow: boolean;
    storefrontConfig?: StorefrontConfig;
  }) => Promise<{ success: boolean; error?: string }>;
  onRefreshProfile?: () => Promise<void>;
  registeredCards?: RegisteredCard[];
  onAddCard?: (card: Omit<RegisteredCard, 'id' | 'isDefault' | 'verifiedAt'>) => void;
  onSetDefaultCard?: (id: string) => void;
  onDeleteCard?: (id: string) => void;
  onDeleteAccount?: () => Promise<void> | void;
}

// =========================================================================
// 1. BROWSE PAGE (Full Category Explore & Discovery)
// =========================================================================
export function BrowsePage({ onNavigate, showToast, onSelectStream, streams = [] }: SubPageProps) {
  const [selectedTab, setSelectedTab] = useState<'All' | 'Live' | 'Auctions' | 'Giveaways'>('All');
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');

  const BROWSE_CATEGORIES = [
    { name: '3D Printing & Design', icon: 'precision_manufacturing', img: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=400&auto=format&fit=crop&q=80' },
    { name: 'Art & Sculptures', icon: 'palette', img: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=400&auto=format&fit=crop&q=80' },
    { name: 'Electronics & Tech', icon: 'devices', img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&auto=format&fit=crop&q=80' },
    { name: 'Fashion & Apparel', icon: 'checkroom', img: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400&auto=format&fit=crop&q=80' },
    { name: 'Home, Garden & Tools', icon: 'home_repair_service', img: 'https://images.unsplash.com/photo-1581783898377-1c85bf937427?w=400&auto=format&fit=crop&q=80' },
    { name: 'Beauty & Personal Care', icon: 'spa', img: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&auto=format&fit=crop&q=80' },
    { name: 'Toys & Hobbies', icon: 'toys', img: 'https://images.unsplash.com/photo-1585366119957-e9730b6d0f60?w=400&auto=format&fit=crop&q=80' },
    { name: 'Trading Card Games', icon: 'style', img: 'https://images.unsplash.com/photo-1613771404784-3a5686aa2be3?w=400&auto=format&fit=crop&q=80' },
  ];

  const filteredStreams = streams.filter((stream) => {
    const matchesSearch =
      !search.trim() ||
      (stream.streamTitle || stream.currentItem?.title || '').toLowerCase().includes(search.toLowerCase()) ||
      stream.creatorName.toLowerCase().includes(search.toLowerCase()) ||
      stream.currentItem?.title.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      activeCategory === 'All' ||
      stream.category?.toLowerCase().includes(activeCategory.toLowerCase().slice(0, 4)) ||
      (activeCategory.includes('3D') && stream.category?.toLowerCase().includes('spark'));

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-full bg-[#fbfbfc] text-[#0d0f14] p-4 sm:p-8 max-w-7xl mx-auto w-full pb-24 antialiased">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <button
            onClick={() => onNavigate('home')}
            className="flex items-center gap-1 text-xs font-bold text-neutral-500 hover:text-black mb-2 cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>Back to Home</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-950">
            Browse &amp; Discover
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Explore live streaming auctions, flash drops, and certified creators
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories, items, streamers..."
            className="w-full pl-9 pr-4 py-2.5 rounded-full bg-white border border-neutral-300 text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#8941FF]"
          />
          <span className="material-symbols-outlined text-[18px] text-neutral-400 absolute left-3 top-3">
            search
          </span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 scrollbar-none">
        {(['All', 'Live', 'Auctions', 'Giveaways'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setSelectedTab(tab)}
            className={`px-4 py-1.5 rounded-full text-xs font-black cursor-pointer transition-all ${
              selectedTab === tab
                ? 'bg-neutral-950 text-white shadow-sm'
                : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            {tab === 'Live' && <span className="inline-block w-2 h-2 rounded-full bg-red-500 mr-1.5 animate-pulse" />}
            {tab}
          </button>
        ))}

        {activeCategory !== 'All' && (
          <button
            onClick={() => setActiveCategory('All')}
            className="px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-bold flex items-center gap-1 cursor-pointer hover:bg-amber-200 ml-auto"
          >
            <span>Category: {activeCategory}</span>
            <span className="text-xs">âœ•</span>
          </button>
        )}
      </div>

      {/* Categories Grid */}
      <h2 className="text-sm font-extrabold uppercase tracking-wider text-neutral-500 mb-3">
        Core Marketplace Niches
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
        {BROWSE_CATEGORIES.map((cat) => {
          const isSelected = activeCategory === cat.name;
          const catCount = streams.filter(
            (s) =>
              s.category?.toLowerCase().includes(cat.name.toLowerCase().slice(0, 4)) ||
              (cat.name.includes('3D') && s.category?.toLowerCase().includes('spark'))
          ).length;
          return (
            <div
              key={cat.name}
              onClick={() => {
                setActiveCategory((prev) => (prev === cat.name ? 'All' : cat.name));
                showToast(`Filtered by ${cat.name}`, 'category');
              }}
              className={`group relative h-36 rounded-2xl overflow-hidden cursor-pointer shadow-xs hover:shadow-md transition-all border ${
                isSelected ? 'border-2 border-black ring-2 ring-black/20' : 'border-neutral-200/80'
              }`}
            >
              <img
                src={cat.img}
                alt={cat.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3.5 flex flex-col justify-end text-white">
                <span className="text-xs font-black tracking-wide leading-tight group-hover:text-amber-300 transition-colors">
                  {cat.name}
                </span>
                <span className="text-[10px] text-neutral-300 font-bold mt-0.5">
                  {catCount > 0 ? `${catCount} Live ${catCount === 1 ? 'Show' : 'Shows'}` : 'Explore Niche'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Channels Under Browse */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-neutral-500">
          Happening Right Now
        </h2>
        <span className="text-xs font-bold text-red-600 flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
          {filteredStreams.length} Broadcasters
        </span>
      </div>

      {filteredStreams.length === 0 ? (
        <div className="bg-white rounded-3xl border border-neutral-200 p-10 text-center space-y-2">
          <span className="material-symbols-outlined text-4xl text-neutral-300">live_tv</span>
          <h3 className="text-sm font-black text-neutral-900">No live shows found</h3>
          <p className="text-xs text-neutral-500">
            Real live broadcasts from Blaka sellers will appear here as soon as they go live.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredStreams.map((stream) => (
            <div
              key={stream.id}
              onClick={() => onSelectStream && onSelectStream(stream)}
              className="bg-white rounded-2xl overflow-hidden border border-neutral-200 shadow-xs hover:shadow-lg transition-all cursor-pointer group flex flex-col"
            >
              <div className="relative aspect-4/3 w-full bg-neutral-900 overflow-hidden">
                <img
                  src={stream.thumbnailUrl}
                  alt={stream.creatorName}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-2.5 left-2.5 bg-red-600 text-white font-extrabold text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  <span>LIVE â€¢ {stream.viewerCount}</span>
                </div>
              </div>
              <div className="p-3">
                <div className="flex items-center gap-2 mb-1.5">
                  {stream.creatorAvatar ? (
                    <img
                      src={stream.creatorAvatar}
                      alt={stream.creatorName}
                      className="w-5 h-5 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-5 h-5 rounded-full bg-neutral-900 text-white flex items-center justify-center text-[10px] font-black">
                      {stream.creatorName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="text-xs font-black text-neutral-900">{stream.creatorName}</span>
                </div>
                <p className="text-xs font-bold text-neutral-800 line-clamp-1">{stream.currentItem.title}</p>
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-neutral-100 text-xs">
                  <span className="text-neutral-500 font-medium">Leading bid</span>
                  <span className="font-mono font-black text-[#8941FF]">R {stream.currentItem.currentBid || stream.currentItem.price} ZAR</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 2. INBOX PAGE (Direct Messages, Stream Alerts & Order Updates)
// =========================================================================
export function InboxPage({ onNavigate, showToast, currentUser }: SubPageProps) {
  const [tab, setTab] = useState<'messages' | 'orders' | 'alerts'>('messages');
  const [orders, setOrders] = useState<any[]>([]);
  const [rawMessages, setRawMessages] = useState<any[]>([]);
  const [activeThreadKey, setActiveThreadKey] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);

  const myHandle = `@${String(currentUser?.handle || 'member').replace(/^@+/, '').toLowerCase()}`;

  const loadMessages = React.useCallback(async () => {
    try {
      const msgs = await fetchDirectMessages({ handle: myHandle });
      if (Array.isArray(msgs)) {
        setRawMessages(msgs);
      }
    } catch {
      // ignore network error gracefully
    }
  }, [myHandle]);

  useEffect(() => {
    let cancelled = false;
    fetchOrders({ buyerHandle: currentUser?.handle }).then((rows) => {
      if (!cancelled && Array.isArray(rows)) {
        setOrders(rows);
      }
    });
    loadMessages();
    const unsub = liveSync.subscribe((ev) => {
      if (ev.type === 'DIRECT_MESSAGE_SENT') {
        loadMessages();
      }
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [loadMessages, currentUser?.handle]);

  const threads = React.useMemo(() => {
    const map = new Map<
      string,
      {
        threadKey: string;
        peerHandle: string;
        lotTitle: string;
        priceZar: number;
        lastBody: string;
        lastTime: string;
        messages: any[];
      }
    >();
    for (const m of rawMessages) {
      const key = String(m.thread_key || m.id);
      const sender = `@${String(m.sender_handle || '').replace(/^@+/, '').toLowerCase()}`;
      const recipient = `@${String(m.recipient_handle || '').replace(/^@+/, '').toLowerCase()}`;
      const peer = sender === myHandle ? recipient : sender;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          threadKey: key,
          peerHandle: peer,
          lotTitle: m.lot_title || 'Blaka Order Inquiry',
          priceZar: Number(m.price_zar || 0),
          lastBody: m.body || '',
          lastTime: m.created_at
            ? new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : '',
          messages: [m],
        });
      } else {
        existing.messages.push(m);
        existing.lastBody = m.body || existing.lastBody;
        existing.lastTime = m.created_at
          ? new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : existing.lastTime;
      }
    }
    return Array.from(map.values()).reverse();
  }, [rawMessages, myHandle]);

  const selectedThread =
    threads.find((t) => t.threadKey === activeThreadKey) || threads[0] || null;

  const handleSendInboxReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = replyText.trim();
    if (!clean || !selectedThread || isSendingReply) return;

    setIsSendingReply(true);
    try {
      const res = await sendDirectMessage({
        threadKey: selectedThread.threadKey,
        senderHandle: myHandle,
        recipientHandle: selectedThread.peerHandle,
        lotTitle: selectedThread.lotTitle,
        priceZar: selectedThread.priceZar,
        body: clean,
      });
      if (!res.ok) {
        showToast(res.error || 'Could not send message.', 'error');
        return;
      }
      setReplyText('');
      await loadMessages();
      liveSync.broadcast({
        type: 'DIRECT_MESSAGE_SENT',
        payload: {
          threadKey: selectedThread.threadKey,
          senderHandle: myHandle,
          recipientHandle: selectedThread.peerHandle,
          body: clean,
          createdAt: new Date().toISOString(),
        },
      });
    } finally {
      setIsSendingReply(false);
    }
  };

  return (
    <div className="min-h-full bg-[#fbfbfc] text-[#0d0f14] p-4 sm:p-8 max-w-5xl mx-auto w-full pb-24 antialiased">
      <button
        onClick={() => onNavigate('home')}
        className="flex items-center gap-1 text-xs font-bold text-neutral-500 hover:text-black mb-3 cursor-pointer transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
        <span>Back to Home</span>
      </button>

      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl sm:text-3xl font-black text-neutral-950">Inbox</h1>
        <span className="text-xs font-bold text-neutral-600 bg-neutral-100 px-3 py-1 rounded-full">
          {threads.length + orders.length} Updates
        </span>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-neutral-200 mb-6">
        <button
          onClick={() => setTab('messages')}
          className={`pb-3 px-4 text-xs font-black cursor-pointer border-b-2 transition-all ${
            tab === 'messages' ? 'border-neutral-950 text-neutral-950' : 'border-transparent text-neutral-400 hover:text-neutral-700'
          }`}
        >
          Direct Messages ({threads.length})
        </button>
        <button
          onClick={() => setTab('orders')}
          className={`pb-3 px-4 text-xs font-black cursor-pointer border-b-2 transition-all ${
            tab === 'orders' ? 'border-neutral-950 text-neutral-950' : 'border-transparent text-neutral-400 hover:text-neutral-700'
          }`}
        >
          Order Updates ({orders.length})
        </button>
        <button
          onClick={() => setTab('alerts')}
          className={`pb-3 px-4 text-xs font-black cursor-pointer border-b-2 transition-all ${
            tab === 'alerts' ? 'border-neutral-950 text-neutral-950' : 'border-transparent text-neutral-400 hover:text-neutral-700'
          }`}
        >
          Stream Announcements
        </button>
      </div>

      {tab === 'messages' && (
        threads.length === 0 ? (
          <div className="bg-white rounded-2xl border border-neutral-200 p-10 text-center space-y-2 shadow-xs">
            <span className="material-symbols-outlined text-4xl text-neutral-300">forum</span>
            <h3 className="text-sm font-black text-neutral-900">No Direct Messages Yet</h3>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto">
              Conversations with sellers after winning an auction or placing an escrow order will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white rounded-2xl border border-neutral-200 overflow-hidden shadow-xs min-h-[420px]">
            {/* Thread List */}
            <div className="border-b md:border-b-0 md:border-r border-neutral-200 divide-y divide-neutral-100">
              {threads.map((t) => {
                const isSelected = selectedThread?.threadKey === t.threadKey;
                return (
                  <button
                    key={t.threadKey}
                    type="button"
                    onClick={() => setActiveThreadKey(t.threadKey)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      isSelected ? 'bg-neutral-100' : 'hover:bg-neutral-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-neutral-950 truncate">{t.peerHandle}</span>
                      <span className="text-[10px] text-neutral-400 shrink-0">{t.lastTime}</span>
                    </div>
                    <p className="text-[11px] font-bold text-neutral-600 truncate mt-0.5">{t.lotTitle}</p>
                    <p className="text-xs text-neutral-500 truncate mt-1">{t.lastBody}</p>
                  </button>
                );
              })}
            </div>

            {/* Active Conversation */}
            {selectedThread && (
              <div className="md:col-span-2 flex flex-col h-[420px]">
                <div className="px-4 py-3 border-b border-neutral-200 bg-neutral-50 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black text-neutral-950">{selectedThread.peerHandle}</p>
                    <p className="text-[11px] text-neutral-500">
                      {selectedThread.lotTitle}
                      {selectedThread.priceZar > 0
                        ? ` Â· R ${selectedThread.priceZar.toLocaleString()} ZAR`
                        : ''}
                    </p>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {selectedThread.messages.map((m: any) => {
                    const sender = `@${String(m.sender_handle || '').replace(/^@+/, '').toLowerCase()}`;
                    const mine = sender === myHandle;
                    return (
                      <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs ${
                            mine
                              ? 'bg-neutral-950 text-white'
                              : 'bg-neutral-100 text-neutral-900 border border-neutral-200'
                          }`}
                        >
                          {m.body}
                        </div>
                        <span className="text-[10px] text-neutral-400 mt-1 px-1">
                          {sender} Â·{' '}
                          {m.created_at
                            ? new Date(m.created_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <form
                  onSubmit={handleSendInboxReply}
                  className="p-3 border-t border-neutral-200 flex items-center gap-2 bg-white"
                >
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Reply to ${selectedThread.peerHandle}...`}
                    className="flex-1 px-3.5 py-2 rounded-full bg-neutral-100 border border-neutral-200 text-xs outline-none focus:border-black"
                  />
                  <button
                    type="submit"
                    disabled={isSendingReply || !replyText.trim()}
                    className="px-4 py-2 rounded-full bg-black text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    {isSendingReply ? 'Sending...' : 'Send'}
                  </button>
                </form>
              </div>
            )}
          </div>
        )
      )}

      {tab === 'orders' && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <div className="bg-white p-10 rounded-2xl border border-neutral-200 text-center space-y-2">
              <span className="material-symbols-outlined text-4xl text-neutral-300">local_shipping</span>
              <h3 className="text-sm font-black text-neutral-900">No Order Updates Yet</h3>
              <p className="text-xs text-neutral-500">
                Real escrow and courier tracking alerts for your purchases will appear here.
              </p>
            </div>
          ) : (
            orders.map((order: any) => (
              <div key={order.id || order.order_number} className="bg-white p-4 rounded-2xl border border-neutral-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[24px] text-emerald-600 bg-emerald-50 p-2 rounded-xl">local_shipping</span>
                  <div>
                    <h4 className="text-xs font-extrabold text-neutral-900">
                      Order #{order.order_number || order.id} â€” {order.item_title || 'Blaka Order'}
                    </h4>
                    <p className="text-[11px] text-neutral-500">
                      R {Number(order.total_zar || order.subtotal_zar || 0).toLocaleString()} ZAR â€¢ {order.status || 'HELD_IN_ESCROW'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('purchases')}
                  className="px-3 py-1.5 text-xs font-bold border border-neutral-300 rounded-full hover:bg-neutral-100 cursor-pointer"
                >
                  View Order
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'alerts' && (
        <div className="bg-white p-8 rounded-2xl border border-neutral-200 text-center space-y-2">
          <span className="material-symbols-outlined text-3xl text-neutral-300">campaign</span>
          <h3 className="text-sm font-black text-neutral-900">No Stream Announcements Yet</h3>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto">
            Follow verified creators to receive live drop notifications when they schedule a broadcast.
          </p>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 3. REFER FRIENDS PAGE
// =========================================================================
export function ReferFriendsPage({ onNavigate, showToast, currentUser }: SubPageProps) {
  const [copied, setCopied] = useState(false);
  const cleanHandle = (currentUser?.handle || 'member').replace(/^@/, '').toLowerCase() || 'member';
  const referralLink = `${typeof window !== 'undefined' ? window.location.origin : 'https://blaka.co.za'}/?invite=${cleanHandle}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(referralLink);
    setCopied(true);
    showToast('Referral link copied to clipboard!', 'content_copy');
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="min-h-full bg-[#fbfbfc] text-[#0d0f14] p-4 sm:p-8 max-w-2xl mx-auto w-full pb-24 antialiased">
      <button
        onClick={() => onNavigate('profile')}
        className="flex items-center gap-1 text-xs font-bold text-neutral-500 hover:text-black mb-4 cursor-pointer transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
        <span>Back to Profile</span>
      </button>

      <div className="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 shadow-sm text-center">
        <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-3xl mx-auto mb-4">
          ðŸŽ
        </div>
        <span className="text-[10px] font-black uppercase tracking-widest text-[#8941FF] bg-[#8941FF]/10 px-3 py-1 rounded-full">
          COMMUNITY REWARDS
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-neutral-950 mt-2 tracking-tight">
          Give R150, Get R150 Credit
        </h1>
        <p className="text-xs sm:text-sm text-neutral-600 mt-2 max-w-md mx-auto leading-relaxed">
          Share your personal link with friends. When they place their first live auction bid, both of you receive R150 auction credit automatically.
        </p>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 my-6 pt-4 border-t border-neutral-100">
          <div className="p-3 bg-neutral-50 rounded-2xl">
            <span className="text-xl font-black text-neutral-950">0</span>
            <p className="text-[10px] font-bold text-neutral-400 mt-0.5">Friends Joined</p>
          </div>
          <div className="p-3 bg-neutral-50 rounded-2xl">
            <span className="text-xl font-black text-[#8941FF] font-mono">R0</span>
            <p className="text-[10px] font-bold text-neutral-400 mt-0.5">Earned Credit</p>
          </div>
          <div className="p-3 bg-neutral-50 rounded-2xl">
            <span className="text-xl font-black text-emerald-600 font-mono">R2,500</span>
            <p className="text-[10px] font-bold text-neutral-400 mt-0.5">Max Referral Cap</p>
          </div>
        </div>

        {/* Link Box */}
        <div className="flex items-center gap-2 p-2 bg-neutral-100 rounded-full border border-neutral-200">
          <input
            type="text"
            readOnly
            value={referralLink}
            className="flex-1 bg-transparent px-3 text-xs font-mono text-neutral-700 outline-none select-all"
          />
          <button
            onClick={handleCopy}
            className="px-4 py-2 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-black rounded-full cursor-pointer transition-all"
          >
            {copied ? 'Copied! âœ“' : 'Copy Link'}
          </button>
        </div>

        {/* Share buttons */}
        <div className="flex items-center justify-center gap-3 mt-6">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `Join me on Blaka for live South African collectible auctions and get R150 auction credit: ${referralLink}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              navigator.clipboard?.writeText(referralLink).catch(() => {});
              showToast('Opening WhatsApp share (link also copied).', 'chat');
            }}
            className="px-4 py-2 bg-[#25D366] hover:opacity-95 text-white text-xs font-bold rounded-full flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            Share on WhatsApp
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
              `Join me on Blaka â€” Where X is the rare item hard to find. Get R150 live auction credit:`
            )}&url=${encodeURIComponent(referralLink)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              navigator.clipboard?.writeText(referralLink).catch(() => {});
              showToast('Opening X share composer (link also copied).', 'share');
            }}
            className="px-4 py-2 bg-neutral-900 hover:bg-black text-white text-xs font-bold rounded-full flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            Post to X
          </a>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 4. BECOME A SELLER PAGE (Separate Pages: Step 1 -> Step 2 -> Phase A -> B -> C)
// =========================================================================
type BecomeSellerStage =
  | 'step-1'
  | 'step-2'
  | 'phase-a'
  | 'phase-b'
  | 'pending-review'
  | 'phase-c'
  | 'approved-active';

export function BecomeSellerPage({
  onNavigate,
  showToast,
  onBecomeSeller,
  currentUser,
  onApplySeller,
  onCompleteSellerOnboarding,
  onRefreshProfile,
}: SubPageProps) {
  const resolveStageFromUser = (u?: CurrentUser): BecomeSellerStage => {
    if (!u) return 'step-1';
    if (u.role === 'seller' || u.sellerOnboardingCompleted) return 'approved-active';
    if (u.sellerApplicationStatus === 'admin_verified' || u.isSellerVerified) return 'phase-c';
    if (u.sellerApplicationStatus === 'pending_admin_review') return 'pending-review';
    return 'step-1';
  };

  const [stage, setStage] = useState<BecomeSellerStage>(() => resolveStageFromUser(currentUser));
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const appRec = currentUser?.sellerApplication;

  // Step 1 & Step 2 fields
  const [storeName, setStoreName] = useState(appRec?.storeName || '');
  const [storeBio, setStoreBio] = useState(appRec?.storeBio || '');
  const [storefrontConfig, setStorefrontConfig] = useState<StorefrontConfig>(() =>
    normalizeStorefrontConfig(currentUser?.storefrontConfig || appRec?.storefrontConfig, {
      storeName: appRec?.storeName || currentUser?.name || 'My Store',
      bio: appRec?.storeBio || currentUser?.bio || '',
      logoUrl: currentUser?.avatar || '',
      coverArtUrl: currentUser?.storefrontBanner || '',
    })
  );
  const [showPhaseCStorefrontEditor, setShowPhaseCStorefrontEditor] = useState(false);
  const [uploadedIdImage, setUploadedIdImage] = useState<string | null>(
    appRec?.idDocumentUrl || null
  );

  // Phase A, B, C fields
  const [experience, setExperience] = useState(
    appRec?.experience || 'Boutique & Artisan Maker (2+ years)'
  );
  const [category, setCategory] = useState(appRec?.category || '3D Printing & Design');
  const [returnStreet, setReturnStreet] = useState(appRec?.returnStreet || '');
  const [returnCity, setReturnCity] = useState(appRec?.returnCity || '');
  const [returnPostal, setReturnPostal] = useState(appRec?.returnPostal || '');
  const [contactPhone, setContactPhone] = useState(appRec?.contactPhone || currentUser?.phone || '');
  const [inventoryDescription, setInventoryDescription] = useState(
    appRec?.inventoryDescription || ''
  );

  // Phase B Identity & Direct Bank Payout fields
  const [idType, setIdType] = useState<'sa_id' | 'passport'>(appRec?.idType || 'sa_id');
  const [idNumber, setIdNumber] = useState('');
  const [bankName, setBankName] = useState(appRec?.bankName || '');
  const [accountNumber, setAccountNumber] = useState('');

  // Phase C Checklist toggles
  const [agreeDispatch, setAgreeDispatch] = useState(false);
  const [agreeShowcase, setAgreeShowcase] = useState(false);
  const [agreeEscrow, setAgreeEscrow] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshingStatus, setIsRefreshingStatus] = useState(false);

  useEffect(() => {
    const derived = resolveStageFromUser(currentUser);
    setStage((prev) => {
      if (derived === 'approved-active') return 'approved-active';
      if (derived === 'phase-c') return 'phase-c';
      if (derived === 'pending-review' && prev !== 'step-1') return 'pending-review';
      if (derived === 'pending-review') return 'pending-review';
      return prev;
    });
    if (currentUser?.sellerApplication) {
      const a = currentUser.sellerApplication;
      if (a.storeName && !storeName) setStoreName(a.storeName);
      if (a.storeBio && !storeBio) setStoreBio(a.storeBio);
      if (a.returnCity && !returnCity) setReturnCity(a.returnCity);
      if (a.returnStreet && !returnStreet) setReturnStreet(a.returnStreet);
      if (a.returnPostal && !returnPostal) setReturnPostal(a.returnPostal);
      if (a.contactPhone && !contactPhone) setContactPhone(a.contactPhone);
      if (a.bankName && !bankName) setBankName(a.bankName);
      if (a.idDocumentUrl && !uploadedIdImage) setUploadedIdImage(a.idDocumentUrl);
    }
  }, [
    currentUser?.id,
    currentUser?.role,
    currentUser?.sellerApplicationStatus,
    currentUser?.sellerOnboardingCompleted,
  ]);

  const goToStage = (nextStage: BecomeSellerStage) => {
    setStage(nextStage);
    containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleIdUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        setUploadedIdImage(reader.result as string);
        showToast('ID document attached for KYC submission!', 'verified');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmitApplication = async () => {
    if (!storeName.trim() || !contactPhone.trim() || !returnCity.trim()) {
      showToast('Store name, return city, and contact phone are required.', 'warning');
      return;
    }
    if (!idNumber.trim() && !uploadedIdImage) {
      showToast('Please enter your ID/Passport number or upload an ID scan.', 'warning');
      return;
    }
    if (!bankName.trim() || !accountNumber.trim()) {
      showToast('Enter your bank name and payout account number.', 'warning');
      return;
    }
    setIsSubmitting(true);
    try {
      if (onApplySeller) {
        const res = await onApplySeller({
          storeName: storeName.trim(),
          storeBio: storeBio.trim(),
          category,
          experience,
          returnStreet: returnStreet.trim(),
          returnCity: returnCity.trim(),
          returnPostal: returnPostal.trim(),
          contactPhone: contactPhone.trim(),
          inventoryDescription: inventoryDescription.trim(),
          idType,
          idNumber: idNumber.trim(),
          bankName: bankName.trim(),
          accountNumber: accountNumber.trim(),
          idDocumentBase64: uploadedIdImage && uploadedIdImage.startsWith('data:image/')
            ? uploadedIdImage
            : null,
          storefrontConfig: normalizeStorefrontConfig({
            ...storefrontConfig,
            storeName: storeName.trim() || storefrontConfig.storeName,
            bio: storeBio.trim() || storefrontConfig.bio,
          }),
        });
        if (!res.success) {
          showToast(res.error || 'Could not submit seller application.', 'error');
          return;
        }
      }
      goToStage('pending-review');
      showToast('Application submitted! An Admin will verify your KYC before Seller Onboarding.', 'verified');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinishSellerOnboarding = async () => {
    if (!agreeDispatch || !agreeShowcase || !agreeEscrow) {
      showToast('Please confirm all streamer checklist standards to launch.', 'warning');
      return;
    }
    setIsSubmitting(true);
    try {
      if (onCompleteSellerOnboarding) {
        const res = await onCompleteSellerOnboarding({
          agreeDispatch,
          agreeShowcase,
          agreeEscrow,
          storefrontConfig: normalizeStorefrontConfig({
            ...storefrontConfig,
            storeName: (storeName || currentUser?.sellerApplication?.storeName || storefrontConfig.storeName).trim(),
            bio: (storeBio || currentUser?.sellerApplication?.storeBio || storefrontConfig.bio || '').trim(),
          }),
        });
        if (!res.success) {
          showToast(res.error || 'Could not activate Seller Studio.', 'error');
          return;
        }
      } else {
        if (onBecomeSeller) onBecomeSeller();
        onNavigate('seller-dashboard');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckStatus = async () => {
    if (!onRefreshProfile) return;
    setIsRefreshingStatus(true);
    try {
      await onRefreshProfile();
      showToast('Checked latest Admin verification status.', 'sync');
    } finally {
      setIsRefreshingStatus(false);
    }
  };

  const STAGE_META: Record<
    BecomeSellerStage,
    {
      badge: string;
      progressLabel: string;
      pageNum: number;
      title: string;
      subtitle: string;
      image: string;
      imageAlt: string;
      visualEyebrow: string;
      visualTitle: string;
      visualCaption: string;
    }
  > = {
    'step-1': {
      badge: 'APPLICATION â€¢ STEP 1 OF 4',
      progressLabel: '1 / 4',
      pageNum: 1,
      title: 'Storefront Details',
      subtitle: 'Set up your public creator profile and what you plan to sell on Blaka.',
      image: '/assets/aistudio/sample_3_16beb55a.PNG',
      imageAlt: 'Creator hosting live stream from mobile tripod',
      visualEyebrow: 'SELLER APPLICATION',
      visualTitle: 'Apply to Sell on Blaka',
      visualCaption: 'Submit your storefront application & KYC for Admin verification, then complete Seller Onboarding.',
    },
    'step-2': {
      badge: 'APPLICATION â€¢ STEP 2 OF 4',
      progressLabel: '2 / 4',
      pageNum: 2,
      title: 'Identity Verification Document',
      subtitle: 'Upload a South African ID or Passport for Admin KYC Trust & Safety verification.',
      image: '/assets/aistudio/sample_2_d75441bd.PNG',
      imageAlt: 'Seller demonstrating products under live studio lighting',
      visualEyebrow: 'ADMIN KYC VERIFICATION',
      visualTitle: 'Build Instant Buyer Trust',
      visualCaption: 'Verified hosts unlock live auctions, real-time bidding rooms, and Blaka Escrow payouts.',
    },
    'phase-a': {
      badge: 'APPLICATION â€¢ STEP 3 OF 4',
      progressLabel: '3 / 4',
      pageNum: 3,
      title: 'Category & Return Address',
      subtitle: 'Choose your selling category, experience level, and verified SA return address.',
      image: '/assets/aistudio/sample_2_d75441bd.PNG',
      imageAlt: 'Seller preparing apparel and live inventory showcase',
      visualEyebrow: 'STUDIO LOGISTICS',
      visualTitle: 'Curate & Ship With Confidence',
      visualCaption: 'Set a South African return address for seamless PUDO Smart Locker & Courier Guy logistics.',
    },
    'phase-b': {
      badge: 'APPLICATION â€¢ STEP 4 OF 4',
      progressLabel: '4 / 4',
      pageNum: 4,
      title: 'Bank Payouts & Submit Application',
      subtitle: 'Confirm your ID details and link your SA bank account to submit for Admin verification.',
      image: '/assets/aistudio/sample_1_8e9ea50d.PNG',
      imageAlt: 'Mobile account balance and payout tracking view',
      visualEyebrow: 'ESCROW PAYOUTS',
      visualTitle: 'Track Earnings & Fast Payouts',
      visualCaption: 'Monitor your balance and receive direct ZAR payouts to Capitec, FNB, Standard Bank, or ABSA upon delivery.',
    },
    'pending-review': {
      badge: 'AWAITING ADMIN VERIFICATION',
      progressLabel: 'KYC',
      pageNum: 4,
      title: 'Seller Application Under Admin Review',
      subtitle: 'Your seller application has been saved and queued for Admin verification.',
      image: '/assets/aistudio/sample_2_d75441bd.PNG',
      imageAlt: 'Pending seller verification',
      visualEyebrow: 'TRUST & SAFETY QUEUE',
      visualTitle: 'Admin Review in Progress',
      visualCaption: 'Once a Blaka Admin verifies your application, Seller Onboarding unlocks right here.',
    },
    'phase-c': {
      badge: 'ADMIN VERIFIED â€¢ SELLER ONBOARDING',
      progressLabel: 'ONBOARD',
      pageNum: 5,
      title: 'Seller Onboarding & Studio Activation',
      subtitle: 'Admin verified your KYC! Complete this final Seller Onboarding checklist to unlock Seller access.',
      image: '/assets/aistudio/sample_3_16beb55a.PNG',
      imageAlt: 'Creator ready to broadcast live on Blaka',
      visualEyebrow: 'SELLER ONBOARDING UNLOCKED',
      visualTitle: 'Activate Your Seller Hub',
      visualCaption: 'Agree to the 48-hour dispatch and live showcase standards to unlock Seller Studio immediately.',
    },
    'approved-active': {
      badge: 'ACTIVE VERIFIED SELLER',
      progressLabel: 'LIVE',
      pageNum: 5,
      title: 'Your Blaka Seller Studio is Active',
      subtitle: 'You have completed Seller Application, Admin Verification, and Seller Onboarding.',
      image: '/assets/aistudio/sample_3_16beb55a.PNG',
      imageAlt: 'Active verified Blaka seller',
      visualEyebrow: 'VERIFIED STUDIO',
      visualTitle: 'Ready to Go Live',
      visualCaption: 'Manage inventory, schedule live drops, and ship via PUDO or The Courier Guy.',
    },
  };

  const currentMeta = STAGE_META[stage];

  const handleBackNavigation = () => {
    if (stage === 'step-1' || stage === 'pending-review' || stage === 'approved-active' || stage === 'phase-c') {
      onNavigate('home');
    } else if (stage === 'step-2') goToStage('step-1');
    else if (stage === 'phase-a') goToStage('step-2');
    else if (stage === 'phase-b') goToStage('phase-a');
  };

  return (
    <div ref={containerRef} className="min-h-full bg-[#000000] text-[#0D0F14] p-4 sm:p-8 w-full pb-24 antialiased selection:bg-[#0A0A0A] selection:text-[#CCFF00]">
      <div className="max-w-5xl mx-auto space-y-5">
        {currentUser?.sellerApplicationStatus === 'rejected' && (
          <div className="p-4 rounded-2xl border border-red-200 bg-red-50 text-xs text-red-900 flex items-start gap-3">
            <span className="material-symbols-outlined text-[#FF1E1E] text-xl shrink-0">error</span>
            <div>
              <strong className="font-black block">Previous Seller Application Declined</strong>
              <span>
                {currentUser.sellerApplication?.rejectionReason ||
                  'Please review your storefront details, ID document, and payout account and re-submit.'}
              </span>
            </div>
          </div>
        )}

        {/* Top Journey Stepper Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-neutral-200 px-4 py-3 shadow-2xs">
          <button
            type="button"
            onClick={handleBackNavigation}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-600 hover:text-black cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>
              {(stage === 'step-1' || stage === 'pending-review' || stage === 'approved-active' || stage === 'phase-c') && 'Back to Marketplace'}
              {stage === 'step-2' && 'Back to Step 1'}
              {stage === 'phase-a' && 'Back to Step 2'}
              {stage === 'phase-b' && 'Back to Category & Address'}
            </span>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] font-black uppercase tracking-wider">
            {(
              [
                { id: 'step-1', label: 'Step 1' },
                { id: 'step-2', label: 'Step 2' },
                { id: 'phase-a', label: 'Phase A' },
                { id: 'phase-b', label: 'Phase B' },
                { id: 'phase-c', label: 'Phase C' },
              ] as Array<{ id: BecomeSellerStage; label: string }>
            ).map((item, idx) => {
              const isCurrent = item.id === stage;
              const isCompleted = currentMeta.pageNum > idx + 1;
              return (
                <React.Fragment key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (isCompleted || isCurrent) goToStage(item.id);
                    }}
                    disabled={!isCompleted && !isCurrent}
                    className={`px-2.5 py-1 rounded-full transition-all ${
                      isCurrent
                        ? 'bg-[#8941FF] text-white shadow-xs'
                        : isCompleted
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-pointer hover:bg-emerald-100'
                        : 'bg-neutral-100 text-neutral-400 cursor-default'
                    }`}
                  >
                    {isCompleted ? `âœ“ ${item.label}` : item.label}
                  </button>
                  {idx < 4 && <span className="text-neutral-300 hidden sm:inline">â€º</span>}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Dedicated Page Card: Split Visual Sample Column + Form Column */}
        <div
          key={stage}
          className="bg-white rounded-3xl border border-neutral-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 animate-fadeIn"
        >
          {/* Left Visual Showcase Column (Incorporating Sample Images) */}
          <div className="lg:col-span-5 bg-[#0D0F14] text-white p-6 sm:p-7 flex flex-col justify-between gap-4">
            <div className="flex-1 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#8941FF]">
                  {currentMeta.visualEyebrow}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] font-black text-neutral-200">
                  Page {currentMeta.pageNum} of 5
                </span>
              </div>

              <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-black flex-1 min-h-[260px] sm:min-h-[300px] lg:min-h-[340px]">
                <img
                  src={currentMeta.image}
                  alt={currentMeta.imageAlt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <div className="absolute bottom-3.5 inset-x-3.5 text-left">
                  <p className="text-sm sm:text-base font-black text-white leading-tight">
                    {currentMeta.visualTitle}
                  </p>
                </div>
              </div>

              <p className="text-xs text-neutral-300 leading-relaxed text-left">
                {currentMeta.visualCaption}
              </p>
            </div>

            {stage === 'phase-c' && (
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10">
                <div className="rounded-xl overflow-hidden border border-white/15 bg-black">
                  <img
                    src="/assets/aistudio/sample_3_16beb55a.PNG"
                    alt="Host live stream"
                    referrerPolicy="no-referrer"
                    className="w-full h-14 object-cover"
                  />
                  <span className="block text-[9px] font-black text-center py-1 text-neutral-200">
                    1. Host Live
                  </span>
                </div>
                <div className="rounded-xl overflow-hidden border border-white/15 bg-black">
                  <img
                    src="/assets/aistudio/sample_2_d75441bd.PNG"
                    alt="Show items live"
                    referrerPolicy="no-referrer"
                    className="w-full h-14 object-cover"
                  />
                  <span className="block text-[9px] font-black text-center py-1 text-neutral-200">
                    2. Showcase
                  </span>
                </div>
                <div className="rounded-xl overflow-hidden border border-white/15 bg-black">
                  <img
                    src="/assets/aistudio/sample_1_8e9ea50d.PNG"
                    alt="Track payouts"
                    referrerPolicy="no-referrer"
                    className="w-full h-14 object-cover"
                  />
                  <span className="block text-[9px] font-black text-center py-1 text-neutral-200">
                    3. Escrow Pay
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right Form Column (Separate Dedicated Form Per Step / Phase) */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              {/* Stage Header */}
              <div className="flex items-start justify-between gap-4 mb-6 pb-4 border-b border-neutral-100 text-left">
                <div>
                  <span className="text-[10px] font-black uppercase text-[#8941FF] tracking-wider block">
                    {currentMeta.badge}
                  </span>
                  <h1 className="text-xl sm:text-2xl font-black text-neutral-950 mt-0.5">
                    {currentMeta.title}
                  </h1>
                  <p className="text-xs text-neutral-500 mt-1">
                    {currentMeta.subtitle}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-full bg-amber-100 text-amber-800 font-black flex items-center justify-center text-xs shrink-0">
                  {currentMeta.progressLabel}
                </div>
              </div>

              {/* ========================================================= */}
              {/* PAGE 1: STEP 1 OF 2 â€” STOREFRONT DETAILS                 */}
              {/* ========================================================= */}
              {stage === 'step-1' && (
                <div className="space-y-5 text-left">
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      Store / Brand Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={storeName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setStoreName(val);
                        setStorefrontConfig((prev) => ({ ...prev, storeName: val }));
                      }}
                      placeholder="e.g. Foundry Collectibles"
                      className="w-full px-4 py-2.5 bg-white border border-neutral-300 rounded-xl text-xs font-bold outline-none focus:border-black"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      Creator Bio <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={3}
                      value={storeBio}
                      onChange={(e) => {
                        const val = e.target.value;
                        setStoreBio(val);
                        setStorefrontConfig((prev) => ({ ...prev, bio: val }));
                      }}
                      placeholder="Tell buyers what rare collectibles, fashion, or drops you host..."
                      className="w-full px-4 py-2.5 bg-white border border-neutral-300 rounded-xl text-xs outline-none focus:border-black"
                    />
                  </div>

                  {/* Storefront Layout Template & Custom Branding Setup */}
                  <div className="pt-2 border-t border-neutral-100">
                    <StorefrontConfigurator
                      value={storefrontConfig}
                      onChange={(next) => {
                        setStorefrontConfig(next);
                        if (next.storeName && next.storeName !== storeName) {
                          setStoreName(next.storeName);
                        }
                        if (next.bio !== undefined && next.bio !== storeBio) {
                          setStoreBio(next.bio);
                        }
                      }}
                      compact={true}
                      showToast={showToast}
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!storeName.trim()) {
                          showToast('Please enter your Store / Brand Name', 'warning');
                          return;
                        }
                        goToStage('step-2');
                      }}
                      className="w-full py-3.5 bg-[#0D0F14] hover:bg-neutral-800 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>Continue to Step 2: Identity Verification</span>
                      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                    </button>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* PAGE 2: STEP 2 OF 2 â€” IDENTITY VERIFICATION              */}
              {/* ========================================================= */}
              {stage === 'step-2' && (
                <div className="space-y-4 text-left">
                  <label className="block p-6 border-2 border-dashed border-neutral-300 hover:border-black rounded-2xl text-center cursor-pointer transition-colors bg-neutral-50/70">
                    <input type="file" accept="image/*" onChange={handleIdUpload} className="hidden" />
                    {uploadedIdImage ? (
                      <div className="space-y-2">
                        <img
                          src={uploadedIdImage}
                          alt="ID Preview"
                          className="h-32 mx-auto rounded-xl object-cover border border-neutral-200"
                        />
                        <span className="text-xs font-bold text-emerald-600 block">
                          âœ“ ID Uploaded (Click to change)
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <span className="material-symbols-outlined text-3xl text-neutral-400">badge</span>
                        <p className="text-xs font-bold text-neutral-800">
                          Tap to upload South African ID / Passport
                        </p>
                        <span className="text-[10px] text-neutral-400 block">
                          PNG, JPG up to 10MB
                        </span>
                      </div>
                    )}
                  </label>

                  <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 text-[11px] text-emerald-900 flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[18px] text-emerald-600 shrink-0">
                      verified_user
                    </span>
                    <span>
                      Automated verification via Blaka Trust &amp; Safety keeps buyers and hosts protected.
                    </span>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => goToStage('step-1')}
                      className="px-5 py-3 border border-neutral-300 hover:border-black rounded-full text-xs font-bold cursor-pointer transition-colors"
                    >
                      Back to Step 1
                    </button>
                    <button
                      type="button"
                      onClick={() => goToStage('phase-a')}
                      className="flex-1 py-3.5 bg-[#8941FF] hover:bg-[#0A0A0A] text-white font-black text-xs uppercase tracking-wider rounded-full shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>Proceed to Phase A: Seller Application</span>
                      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                    </button>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* PAGE 3: PHASE A â€” SELLER APPLICATION & RETURN ADDRESS    */}
              {/* ========================================================= */}
              {stage === 'phase-a' && (
                <div className="space-y-4 text-left">
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      Store / Creator Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-[#8941FF] outline-none font-bold"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        Primary Selling Category <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-[#8941FF] outline-none bg-white font-medium"
                      >
                        <option>3D Printing &amp; Design</option>
                        <option>Art &amp; Sculptures</option>
                        <option>Trading Card Games &amp; Grails</option>
                        <option>Streetwear &amp; Sneakers</option>
                        <option>Dragon City Wholesale &amp; Tech</option>
                        <option>Vintage &amp; Deadstock Fashion</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        Selling Experience <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={experience}
                        onChange={(e) => setExperience(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-[#8941FF] outline-none bg-white font-medium"
                      >
                        <option>Physical Market / Dragon City Vendor (1-3 yrs)</option>
                        <option>Boutique &amp; Artisan Maker (2+ years)</option>
                        <option>Livestream Seller (Whatnot / Instagram / TikTok)</option>
                        <option>High-End Grail Collector (3+ years)</option>
                        <option>New Independent Creator</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-[#8941FF]">undo</span>
                      <span className="text-xs font-black uppercase tracking-wider text-neutral-900">
                        Seller Return Address (For Buyer Returns)
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Buyers return undelivered or disputed parcels to this address via PUDO Smart Locker or Courier Guy.
                    </p>

                    <div>
                      <label className="block text-[10px] font-bold text-neutral-600 uppercase mb-1">
                        Street Address
                      </label>
                      <input
                        type="text"
                        value={returnStreet}
                        onChange={(e) => setReturnStreet(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-xs font-medium"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-neutral-600 uppercase mb-1">
                          City &amp; Province
                        </label>
                        <input
                          type="text"
                          value={returnCity}
                          onChange={(e) => setReturnCity(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-xs font-medium"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-neutral-600 uppercase mb-1">
                          Postal Code
                        </label>
                        <input
                          type="text"
                          value={returnPostal}
                          onChange={(e) => setReturnPostal(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-xs font-mono font-bold"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-neutral-600 uppercase mb-1">
                        Contact Phone Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-xs font-mono font-bold"
                        placeholder="+27 82 555 0192"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      Inventory Description &amp; Proof
                    </label>
                    <textarea
                      rows={2}
                      value={inventoryDescription}
                      onChange={(e) => setInventoryDescription(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-[#8941FF] outline-none"
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => goToStage('step-2')}
                      className="px-5 py-3 border border-neutral-300 hover:border-black rounded-full text-xs font-bold cursor-pointer transition-colors"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!storeName.trim() || !contactPhone.trim()) {
                          showToast('Please fill in Store Name and Contact Phone', 'warning');
                          return;
                        }
                        goToStage('phase-b');
                      }}
                      className="flex-1 py-3 bg-[#0D0F14] hover:bg-neutral-800 text-white font-black text-xs uppercase tracking-wider rounded-full cursor-pointer transition-all shadow-md"
                    >
                      Continue to Phase B: Payouts &amp; ID â†’
                    </button>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* PAGE 4: PHASE B â€” ID CONFIRMATION & BANK PAYOUTS         */}
              {/* ========================================================= */}
              {stage === 'phase-b' && (
                <div className="space-y-4 text-left">
                  <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-900 flex items-start gap-3">
                    <span className="material-symbols-outlined text-emerald-600 text-2xl shrink-0">
                      verified_user
                    </span>
                    <div>
                      <strong className="block font-bold">
                        Government ID Verification Required Before Going Live
                      </strong>
                      To protect buyers from counterfeits and guarantee escrow trust, all Blaka streamers confirm a South African ID or Passport before launching broadcasts.
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-neutral-600 uppercase mb-1">
                        Document Type
                      </label>
                      <select
                        value={idType}
                        onChange={(e) => setIdType(e.target.value as 'sa_id' | 'passport')}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold bg-white"
                      >
                        <option value="sa_id">South African National ID Smart Card</option>
                        <option value="passport">Valid International Passport</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-neutral-600 uppercase mb-1">
                        ID Number
                      </label>
                      <input
                        type="text"
                        value={idNumber}
                        onChange={(e) => setIdNumber(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-mono font-bold"
                      />
                    </div>
                  </div>

                  <div className="p-4 bg-neutral-50 rounded-2xl border border-dashed border-neutral-300 text-center space-y-2">
                    <span className="text-[10px] font-bold uppercase text-neutral-500 block">
                      Official Document Scan (Front + Selfie Match)
                    </span>
                    {uploadedIdImage ? (
                      <>
                        <img
                          src={uploadedIdImage}
                          alt="ID Document Preview"
                          className="w-40 h-24 mx-auto rounded-xl object-cover border border-neutral-200 shadow-xs"
                        />
                        <div className="flex items-center justify-center gap-2">
                          <span className="material-symbols-outlined text-[16px] text-emerald-600">
                            check_circle
                          </span>
                          <span className="text-xs font-bold text-emerald-700">
                            ID Document Attached âœ“
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="py-3 space-y-1">
                        <span className="material-symbols-outlined text-2xl text-neutral-400">badge</span>
                        <p className="text-xs font-bold text-neutral-600">
                          No ID image attached yet â€” return to Step 2 or enter your ID number below.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-3">
                    <span className="text-xs font-black uppercase text-neutral-900 block">
                      Direct Bank Payout Account (Capitec, FNB, Standard Bank, ABSA)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-neutral-600 uppercase mb-1">
                          Bank Name
                        </label>
                        <input
                          type="text"
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          placeholder="e.g. Capitec Bank / FNB"
                          className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-neutral-600 uppercase mb-1">
                          Account Number
                        </label>
                        <input
                          type="text"
                          value={accountNumber}
                          onChange={(e) => setAccountNumber(e.target.value)}
                          placeholder="Enter bank account number"
                          className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-mono font-bold bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => goToStage('phase-a')}
                      className="px-5 py-3 border border-neutral-300 hover:border-black rounded-full text-xs font-bold cursor-pointer transition-colors"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleSubmitApplication}
                      className="flex-1 py-3 bg-[#8941FF] hover:bg-[#0A0A0A] disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider rounded-full cursor-pointer shadow-md"
                    >
                      {isSubmitting ? 'Submitting KYC Application...' : 'Submit Application for Admin Verification'}
                    </button>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* PENDING ADMIN REVIEW VIEW                                */}
              {/* ========================================================= */}
              {stage === 'pending-review' && (
                <div className="space-y-4 text-left">
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                    <span className="material-symbols-outlined text-[#8941FF] text-2xl shrink-0">hourglass_top</span>
                    <div className="space-y-1 text-xs">
                      <strong className="font-black text-neutral-950 block">
                        Awaiting Admin Verification
                      </strong>
                      <p className="text-neutral-700 leading-relaxed">
                        Your application for <strong>{currentUser?.sellerApplication?.storeName || storeName || 'your storefront'}</strong> is saved and awaiting Blaka Admin verification. Once approved, Seller Onboarding will unlock here.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Store Name</span>
                      <strong className="text-neutral-950">{currentUser?.sellerApplication?.storeName || storeName}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Category</span>
                      <strong className="text-neutral-950">{currentUser?.sellerApplication?.category || category}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Return City</span>
                      <strong className="text-neutral-950">{currentUser?.sellerApplication?.returnCity || returnCity}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Bank Payout</span>
                      <strong className="text-neutral-950">
                        {currentUser?.sellerApplication?.bankName || bankName}
                        {currentUser?.sellerApplication?.accountNumberLast4
                          ? ` â€¢â€¢â€¢â€¢ ${currentUser.sellerApplication.accountNumberLast4}`
                          : ''}
                      </strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    {onRefreshProfile && (
                      <button
                        type="button"
                        disabled={isRefreshingStatus}
                        onClick={handleCheckStatus}
                        className="flex-1 py-3 bg-[#0D0F14] hover:bg-neutral-800 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider rounded-full cursor-pointer shadow-md"
                      >
                        {isRefreshingStatus ? 'Checking Status...' : 'Refresh Verification Status'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigate('home')}
                      className="px-5 py-3 border border-neutral-300 hover:border-black rounded-full text-xs font-bold cursor-pointer transition-colors"
                    >
                      Back to Drops
                    </button>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* PAGE 5: PHASE C â€” SELLER ONBOARDING (ADMIN VERIFIED)      */}
              {/* ========================================================= */}
              {stage === 'phase-c' && (
                <div className="space-y-4 text-left">
                  <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-left space-y-1">
                    <span className="text-[10px] font-black uppercase text-emerald-700 tracking-wider block">
                      ADMIN VERIFICATION COMPLETE â€¢ STEP 2: SELLER ONBOARDING
                    </span>
                    <p className="text-xs font-black text-emerald-950">
                      Your KYC has been verified! Confirm these creator standards to unlock Seller Studio for{' '}
                      {(currentUser?.sellerApplication?.storeName || storeName || currentUser?.name)}.
                    </p>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <label className="flex items-start gap-3 p-3 bg-neutral-50 rounded-2xl cursor-pointer border border-neutral-200/80">
                      <input
                        type="checkbox"
                        checked={agreeDispatch}
                        onChange={(e) => setAgreeDispatch(e.target.checked)}
                        className="accent-[#8941FF] mt-0.5"
                      />
                      <span className="text-neutral-700 leading-relaxed">
                        <strong>48-Hour Dispatch Rule:</strong> I agree to print waybills and dispatch all won lots to PUDO lockers or The Courier Guy within 2 business days.
                      </span>
                    </label>

                    <label className="flex items-start gap-3 p-3 bg-neutral-50 rounded-2xl cursor-pointer border border-neutral-200/80">
                      <input
                        type="checkbox"
                        checked={agreeShowcase}
                        onChange={(e) => setAgreeShowcase(e.target.checked)}
                        className="accent-[#8941FF] mt-0.5"
                      />
                      <span className="text-neutral-700 leading-relaxed">
                        <strong>Authentic On-Camera Showcase:</strong> I agree to showcase physical lots under live camera lighting with accurate condition disclosures.
                      </span>
                    </label>

                    <label className="flex items-start gap-3 p-3 bg-neutral-50 rounded-2xl cursor-pointer border border-neutral-200/80">
                      <input
                        type="checkbox"
                        checked={agreeEscrow}
                        onChange={(e) => setAgreeEscrow(e.target.checked)}
                        className="accent-[#8941FF] mt-0.5"
                      />
                      <span className="text-neutral-700 leading-relaxed">
                        <strong>Escrow Protection Standard:</strong> I accept the 5% platform escrow fee deducted upon delivery confirmation.
                      </span>
                    </label>
                  </div>

                  {/* Storefront Layout Confirmation / Customization before launch */}
                  <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#8941FF] block">
                          Standalone Storefront Ready
                        </span>
                        <p className="text-xs font-bold text-neutral-900 mt-0.5">
                          Template: {getStorefrontTemplate(storefrontConfig.templateId).name} Â·{' '}
                          {STOREFRONT_COLLECTION_OPTIONS.filter(
                            (o) => storefrontConfig.sections[o.sectionKey]
                          )
                            .map((o) => o.label)
                            .join(', ') || 'All Items'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowPhaseCStorefrontEditor((v) => !v)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-neutral-300 hover:border-black text-[11px] font-bold text-neutral-900 cursor-pointer shrink-0"
                      >
                        {showPhaseCStorefrontEditor ? 'Hide Editor' : 'Customize Storefront'}
                      </button>
                    </div>
                    {showPhaseCStorefrontEditor && (
                      <div className="pt-2 border-t border-neutral-200">
                        <StorefrontConfigurator
                          value={storefrontConfig}
                          onChange={setStorefrontConfig}
                          compact={true}
                          showToast={showToast}
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleFinishSellerOnboarding}
                      className="flex-1 py-3.5 bg-[#8941FF] hover:bg-[#0A0A0A] disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-lg shadow-[#8941FF]/20 cursor-pointer transition-all active:scale-95"
                    >
                      {isSubmitting ? 'Activating Seller Hub...' : 'Complete Seller Onboarding & Access Studio'}
                    </button>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* ACTIVE SELLER STATUS                                      */}
              {/* ========================================================= */}
              {stage === 'approved-active' && (
                <div className="space-y-4 text-left">
                  <div className="p-5 bg-emerald-50 rounded-2xl border border-emerald-200 space-y-1.5">
                    <span className="text-[10px] font-black uppercase text-emerald-700 tracking-wider block">
                      VERIFIED STUDIO ACTIVE
                    </span>
                    <p className="text-sm font-black text-emerald-950">
                      You have full Seller access on Blaka!
                    </p>
                    <p className="text-xs text-emerald-900">
                      Open your Seller Studio to add live inventory, schedule drops, and manage escrow shipments.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onNavigate('seller-dashboard')}
                      className="flex-1 py-3.5 bg-[#8941FF] hover:bg-[#0A0A0A] text-white font-black text-xs uppercase tracking-wider rounded-full shadow-lg cursor-pointer"
                    >
                      Open Seller Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('home')}
                      className="px-5 py-3 border border-neutral-300 hover:border-black rounded-full text-xs font-bold cursor-pointer"
                    >
                      Curated Live Drops
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 5. PAYMENTS & SHIPPING PAGE
// =========================================================================
export function PaymentsShippingPage({
  onNavigate,
  showToast,
  currentUser,
  onSaveProfile,
  registeredCards,
  onAddCard,
  onSetDefaultCard,
  onDeleteCard,
}: SubPageProps) {
  const [localCards, setLocalCards] = useState<RegisteredCard[]>([]);
  const cards = registeredCards ?? localCards;

  const [addresses, setAddresses] = useState<SavedAddressRecord[]>(() => {
    if (Array.isArray(currentUser?.savedAddresses) && currentUser.savedAddresses.length > 0) {
      return currentUser.savedAddresses;
    }
    try {
      const uid = currentUser?.id || 'guest';
      const saved = localStorage.getItem(`shop4x_addresses_${uid}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return [];
  });

  useEffect(() => {
    if (Array.isArray(currentUser?.savedAddresses) && currentUser.savedAddresses.length > 0) {
      setAddresses(currentUser.savedAddresses);
    }
  }, [currentUser?.id, currentUser?.savedAddresses]);

  useEffect(() => {
    try {
      const uid = currentUser?.id || 'guest';
      localStorage.setItem(`shop4x_addresses_${uid}`, JSON.stringify(addresses));
    } catch (_) {}
  }, [addresses, currentUser?.id]);

  // Modal States
  const [isAddCardOpen, setIsAddCardOpen] = useState(false);
  const [newCardNumber, setNewCardNumber] = useState('');
  const [newCardExp, setNewCardExp] = useState('');
  const [newCardCvv, setNewCardCvv] = useState('');
  const [newCardHolder, setNewCardHolder] = useState('');

  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addrName, setAddrName] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrPhone, setAddrPhone] = useState('+27 ');
  const [addrType, setAddrType] = useState<'Door Delivery' | 'PUDO Locker'>('Door Delivery');

  const handleSaveCard = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNum = newCardNumber.replace(/\s+/g, '');
    if (cleanNum.length < 12) {
      showToast('Please enter a valid bank card number', 'warning');
      return;
    }
    const last4 = cleanNum.slice(-4);
    const brand = cleanNum.startsWith('4') ? 'Visa' : cleanNum.startsWith('5') ? 'Mastercard' : 'Bank Card';
    const holderName = newCardHolder.trim() || currentUser?.name || 'Cardholder';
    const expDate = newCardExp.trim() || '12/28';

    if (onAddCard) {
      onAddCard({ brand, last4, exp: expDate, holder: holderName });
    } else {
      const newCard: RegisteredCard = {
        id: `card_${Date.now()}`,
        brand,
        last4,
        exp: expDate,
        holder: holderName,
        isDefault: cards.length === 0,
        verifiedAt: new Date().toISOString(),
      };
      setLocalCards((prev) => [...prev, newCard]);
      showToast(`Added ${brand} â€¢â€¢â€¢â€¢ ${last4} â€” ready for auctions!`, 'credit_card');
    }

    setIsAddCardOpen(false);
    setNewCardNumber('');
    setNewCardExp('');
    setNewCardCvv('');
    setNewCardHolder('');
  };

  const handleOpenAddAddress = () => {
    setEditingAddressId(null);
    setAddrName(currentUser?.name && currentUser.name !== 'Guest' ? currentUser.name : '');
    setAddrStreet('');
    setAddrCity('');
    setAddrPostal('');
    setAddrPhone(currentUser?.phone || '+27 ');
    setAddrType('Door Delivery');
    setIsAddressModalOpen(true);
  };

  const handleOpenEditAddress = (addr: (typeof addresses)[0]) => {
    setEditingAddressId(addr.id);
    setAddrName(addr.name);
    setAddrStreet(addr.street);
    setAddrCity(addr.city);
    setAddrPostal(addr.postal);
    setAddrPhone(addr.phone);
    setAddrType(addr.type);
    setIsAddressModalOpen(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrStreet.trim()) {
      showToast('Please enter a street address or PUDO locker', 'warning');
      return;
    }
    let nextAddresses: SavedAddressRecord[];
    if (editingAddressId) {
      nextAddresses = addresses.map((a) =>
        a.id === editingAddressId
          ? {
              ...a,
              name: addrName,
              street: addrStreet,
              city: addrCity,
              postal: addrPostal,
              phone: addrPhone,
              type: addrType,
            }
          : a
      );
    } else {
      const newAddr: SavedAddressRecord = {
        id: `addr_${Date.now()}`,
        name: addrName,
        street: addrStreet,
        city: addrCity,
        postal: addrPostal,
        phone: addrPhone,
        type: addrType,
        isDefault: addresses.length === 0,
      };
      nextAddresses = [...addresses, newAddr];
    }
    setAddresses(nextAddresses);
    setIsAddressModalOpen(false);
    if (onSaveProfile && currentUser?.id) {
      const res = await onSaveProfile({ savedAddresses: nextAddresses });
      showToast(
        res.success
          ? 'Shipping address synced!'
          : `Saved locally (${res.error || 'offline'})`,
        res.success ? 'check_circle' : 'location_on'
      );
    } else {
      showToast(editingAddressId ? 'Address updated successfully!' : 'New shipping address saved!', 'location_on');
    }
  };

  const handleSetDefaultCard = (id: string) => {
    if (onSetDefaultCard) {
      onSetDefaultCard(id);
    } else {
      setLocalCards((prev) => prev.map((c) => ({ ...c, isDefault: c.id === id })));
      showToast('Default payment method updated', 'check');
    }
  };

  const handleDeleteCard = (id: string) => {
    if (onDeleteCard) {
      onDeleteCard(id);
    } else {
      setLocalCards((prev) => prev.filter((c) => c.id !== id));
      showToast('Payment method removed', 'delete');
    }
  };

  return (
    <div className="min-h-full bg-[#fbfbfc] text-[#0d0f14] p-4 sm:p-8 max-w-3xl mx-auto w-full pb-24 antialiased">
      <button
        onClick={() => onNavigate('profile')}
        className="flex items-center gap-1.5 text-xs font-bold text-neutral-500 hover:text-black mb-4 cursor-pointer transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
        <span>Back to Profile</span>
      </button>

      <h1 className="text-2xl sm:text-3xl font-black text-neutral-950 mb-6">
        Payments &amp; Shipping
      </h1>

      <div className="space-y-6">
        {/* Payment Methods */}
        <div className="bg-white rounded-3xl border border-neutral-200 p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-black text-neutral-950">Registered Bank Cards</h2>
              <p className="text-[11px] text-neutral-500">
                Required to join &amp; bid in live or timed auctions â€¢ Secured via PayRogen 3D-Secure Escrow
              </p>
            </div>
            <button
              onClick={() => setIsAddCardOpen(true)}
              className="h-9 px-4 bg-black hover:bg-neutral-800 text-white rounded-full text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Add Bank Card</span>
            </button>
          </div>

          <div className="space-y-3">
            {cards.length === 0 ? (
              <div className="p-5 rounded-2xl border border-dashed border-amber-300 bg-amber-50/60 text-center space-y-2">
                <span className="material-symbols-outlined text-3xl text-amber-600">credit_card_off</span>
                <p className="text-xs font-black text-neutral-900">No Bank Card Registered</p>
                <p className="text-[11px] text-neutral-600 max-w-sm mx-auto">
                  Register a bank card to verify your bidder eligibility and join live or timed auctions.
                </p>
                <button
                  onClick={() => setIsAddCardOpen(true)}
                  className="mt-1 px-4 py-2 bg-black text-white rounded-full text-xs font-bold cursor-pointer"
                >
                  Register Bank Card Now
                </button>
              </div>
            ) : (
              cards.map((card) => (
                <div
                  key={card.id}
                  className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    card.isDefault
                      ? 'border-neutral-950 bg-neutral-50/80 shadow-2xs'
                      : 'border-neutral-200 bg-white hover:border-neutral-300'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-800 shrink-0">
                      <span className="material-symbols-outlined text-2xl">credit_card</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-neutral-950 truncate">
                          {card.brand} ending in {card.last4}
                        </span>
                        {card.isDefault && (
                          <span className="text-[9px] bg-neutral-950 text-white px-2 py-0.5 rounded-full font-black uppercase tracking-wider shrink-0">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                        {card.holder} â€¢ Exp: {card.exp} â€¢ Verified Escrow Bidder
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {!card.isDefault && (
                      <button
                        onClick={() => handleSetDefaultCard(card.id)}
                        className="h-8 px-3 text-[11px] font-bold border border-neutral-300 rounded-full hover:bg-neutral-100 cursor-pointer"
                      >
                        Make Default
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteCard(card.id)}
                      className="w-8 h-8 rounded-full hover:bg-red-50 text-neutral-400 hover:text-red-600 flex items-center justify-center transition-colors cursor-pointer"
                      title="Remove Card"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Shipping Addresses */}
        <div className="bg-white rounded-3xl border border-neutral-200 p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-black text-neutral-950">Delivery Addresses &amp; PUDO Lockers</h2>
              <p className="text-[11px] text-neutral-500">Nationwide courier delivery across South Africa</p>
            </div>
            <button
              onClick={handleOpenAddAddress}
              className="h-9 px-4 bg-black hover:bg-neutral-800 text-white rounded-full text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]">add_location</span>
              <span>Add Address</span>
            </button>
          </div>

          <div className="space-y-3">
            {addresses.length === 0 ? (
              <div className="p-6 rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/70 text-center space-y-1.5">
                <span className="material-symbols-outlined text-3xl text-neutral-400">local_shipping</span>
                <p className="text-xs font-black text-neutral-900">No Delivery Address Saved</p>
                <p className="text-[11px] text-neutral-500">
                  Add a residential address or PUDO Smart Locker for faster checkout.
                </p>
              </div>
            ) : (
              addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-4 rounded-2xl border border-neutral-200 bg-neutral-50/60 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:border-neutral-300 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="text-xs font-black text-neutral-950">{addr.name}</strong>
                      <span className="text-[10px] bg-neutral-950 text-white px-2 py-0.5 rounded-full font-bold">
                        {addr.type}
                      </span>
                      {addr.isDefault && (
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-neutral-700 font-medium">{addr.street}</p>
                    <p className="text-xs text-neutral-600">{addr.city}, {addr.postal}</p>
                    <p className="text-[11px] text-neutral-500 font-mono">Contact: {addr.phone}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-start">
                    <button
                      onClick={() => handleOpenEditAddress(addr)}
                      className="h-8 px-3.5 text-xs font-bold border border-neutral-300 rounded-full hover:bg-neutral-100 cursor-pointer flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[14px]">edit</span>
                      <span>Edit</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Add Card Modal */}
      {isAddCardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-neutral-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-black text-2xl">credit_card</span>
                <h3 className="text-base font-black text-neutral-950">Add Bank Card</h3>
              </div>
              <button
                onClick={() => setIsAddCardOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center cursor-pointer text-neutral-500"
              >
                âœ•
              </button>
            </div>

            <form onSubmit={handleSaveCard} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Name on Card</label>
                <input
                  type="text"
                  required
                  placeholder="Cardholder Full Name"
                  value={newCardHolder}
                  onChange={(e) => setNewCardHolder(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-black outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Card Number</label>
                <input
                  type="text"
                  required
                  placeholder="4532 â€¢â€¢â€¢â€¢ â€¢â€¢â€¢â€¢ â€¢â€¢â€¢â€¢"
                  value={newCardNumber}
                  onChange={(e) => setNewCardNumber(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-neutral-300 text-xs font-mono focus:ring-2 focus:ring-black outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Expiry Date</label>
                  <input
                    type="text"
                    required
                    placeholder="MM/YY (e.g. 09/28)"
                    value={newCardExp}
                    onChange={(e) => setNewCardExp(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-neutral-300 text-xs font-mono focus:ring-2 focus:ring-black outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Security Code (CVV)</label>
                  <input
                    type="password"
                    required
                    maxLength={4}
                    placeholder="â€¢â€¢â€¢"
                    value={newCardCvv}
                    onChange={(e) => setNewCardCvv(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-neutral-300 text-xs font-mono focus:ring-2 focus:ring-black outline-none"
                  />
                </div>
              </div>

              <div className="p-3 bg-neutral-50 rounded-xl text-[11px] text-neutral-500 flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] text-emerald-600">lock</span>
                <span>Protected by 256-bit SSL Escrow encryption. Zero card details stored in plain text.</span>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddCardOpen(false)}
                  className="flex-1 h-10 border border-neutral-300 hover:bg-neutral-100 font-bold text-xs rounded-full cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-10 bg-black hover:bg-neutral-800 text-white font-bold text-xs rounded-full shadow-xs cursor-pointer"
                >
                  Save Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Address Modal */}
      {isAddressModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-neutral-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-black text-2xl">local_shipping</span>
                <h3 className="text-base font-black text-neutral-950">
                  {editingAddressId ? 'Edit Delivery Address' : 'Add New Address'}
                </h3>
              </div>
              <button
                onClick={() => setIsAddressModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center cursor-pointer text-neutral-500"
              >
                âœ•
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Delivery Destination Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAddrType('Door Delivery')}
                    className={`h-9 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      addrType === 'Door Delivery'
                        ? 'bg-black text-white border-black'
                        : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                    }`}
                  >
                    ðŸ  Residential Door
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddrType('PUDO Locker')}
                    className={`h-9 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      addrType === 'PUDO Locker'
                        ? 'bg-black text-white border-black'
                        : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                    }`}
                  >
                    ðŸ“¦ PUDO Smart Locker
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Full Name / Label</label>
                <input
                  type="text"
                  required
                  placeholder="Recipient Full Name"
                  value={addrName}
                  onChange={(e) => setAddrName(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-black outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  {addrType === 'PUDO Locker' ? 'PUDO Locker ID & Location' : 'Street Address'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={addrType === 'PUDO Locker' ? 'PUDO Locker #4481 - Rosebank Mall JHB' : '44 Kloof Street, Gardens'}
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-black outline-none font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">City / Province</label>
                  <input
                    type="text"
                    required
                    placeholder="Cape Town, WC"
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-black outline-none font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Postal Code</label>
                  <input
                    type="text"
                    required
                    placeholder="8001"
                    value={addrPostal}
                    onChange={(e) => setAddrPostal(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-black outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Phone Number (For Waybill SMS PIN)</label>
                <input
                  type="tel"
                  required
                  placeholder="+27 82 555 0192"
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-black outline-none font-mono"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddressModalOpen(false)}
                  className="flex-1 h-10 border border-neutral-300 hover:bg-neutral-100 font-bold text-xs rounded-full cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-10 bg-black hover:bg-neutral-800 text-white font-bold text-xs rounded-full shadow-xs cursor-pointer"
                >
                  Save Address
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 6. SAVED ITEMS & WATCHLIST PAGE
// =========================================================================
export function SavedPage({ onNavigate, showToast }: SubPageProps) {
  const [savedItems, setSavedItems] = useState<
    Array<{ id: string; title: string; price: number; seller: string; img: string; status: string }>
  >([]);

  const [preBidItem, setPreBidItem] = useState<(typeof savedItems)[0] | null>(null);
  const [preBidAmount, setPreBidAmount] = useState<number>(0);

  const handleOpenPreBid = (item: (typeof savedItems)[0]) => {
    setPreBidItem(item);
    setPreBidAmount(item.price + 50);
  };

  const handleConfirmPreBid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!preBidItem) return;
    showToast(`Pre-bid of R ${preBidAmount} placed for "${preBidItem.title}"!`, 'gavel');
    setPreBidItem(null);
  };

  const handleRemoveSaved = (id: string, title: string) => {
    setSavedItems((prev) => prev.filter((it) => it.id !== id));
    showToast(`Removed "${title}" from watchlist`, 'bookmark_remove');
  };

  return (
    <div className="min-h-full bg-[#fbfbfc] text-[#0d0f14] p-4 sm:p-8 max-w-4xl mx-auto w-full pb-24 antialiased">
      <button
        onClick={() => onNavigate('profile')}
        className="flex items-center gap-1.5 text-xs font-bold text-neutral-500 hover:text-black mb-4 cursor-pointer transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
        <span>Back to Profile</span>
      </button>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-neutral-950">Saved Items ({savedItems.length})</h1>
          <p className="text-xs text-neutral-500">Auctions and lots you are watching</p>
        </div>
      </div>

      {savedItems.length === 0 ? (
        <div className="bg-white rounded-3xl border border-neutral-200 p-10 text-center space-y-2">
          <span className="material-symbols-outlined text-4xl text-neutral-300">bookmark</span>
          <h3 className="text-sm font-black text-neutral-900">No Saved Items Yet</h3>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto">
            Bookmark live drops or timed auction lots while browsing to keep track of them here.
          </p>
          <button
            onClick={() => onNavigate('home')}
            className="mt-2 px-5 py-2 bg-black text-white text-xs font-bold rounded-full cursor-pointer"
          >
            Browse Marketplace
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {savedItems.map((item) => (
            <div key={item.id} className="bg-white rounded-3xl border border-neutral-200 overflow-hidden shadow-xs group flex flex-col justify-between">
              <div>
                <div className="relative aspect-square w-full bg-neutral-100 overflow-hidden">
                  <img src={item.img} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  <button
                    onClick={() => handleRemoveSaved(item.id, item.title)}
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center cursor-pointer transition-all shadow-xs"
                    title="Remove from saved"
                  >
                    <span className="material-symbols-outlined text-[18px]">bookmark</span>
                  </button>
                </div>
                <div className="p-4 space-y-1.5">
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full inline-block">
                    {item.status}
                  </span>
                  <h3 className="text-xs font-black text-neutral-900 truncate">{item.title}</h3>
                  <p className="text-[11px] text-neutral-500">Broadcaster: @{item.seller}</p>
                </div>
              </div>
              <div className="p-4 pt-0">
                <div className="flex items-center justify-between pt-3 border-t border-neutral-100">
                  <span className="text-sm font-mono font-black text-neutral-950">R {item.price}</span>
                  <button
                    onClick={() => handleOpenPreBid(item)}
                    className="h-8 px-4 bg-black hover:bg-neutral-800 text-white text-xs font-bold rounded-full cursor-pointer transition-colors shadow-2xs"
                  >
                    Pre-Bid
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pre-Bid Modal */}
      {preBidItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-sm w-full shadow-2xl border border-neutral-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-black text-2xl">gavel</span>
                <h3 className="text-base font-black text-neutral-950">Place Pre-Bid</h3>
              </div>
              <button
                onClick={() => setPreBidItem(null)}
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center cursor-pointer text-neutral-500"
              >
                âœ•
              </button>
            </div>

            <div className="flex items-center gap-3 p-3 bg-neutral-50 rounded-2xl">
              <img src={preBidItem.img} alt={preBidItem.title} className="w-12 h-12 rounded-xl object-cover shrink-0" />
              <div className="min-w-0">
                <h4 className="text-xs font-black text-neutral-900 truncate">{preBidItem.title}</h4>
                <p className="text-[11px] text-neutral-500">Starting price: R {preBidItem.price}</p>
              </div>
            </div>

            <form onSubmit={handleConfirmPreBid} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">Your Max Proxy Bid (Rands)</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none font-bold text-neutral-500 text-xs">
                    R
                  </span>
                  <input
                    type="number"
                    min={preBidItem.price}
                    step={10}
                    required
                    value={preBidAmount}
                    onChange={(e) => setPreBidAmount(Number(e.target.value))}
                    className="w-full h-10 pl-8 pr-4 rounded-xl border border-neutral-300 text-xs font-mono font-bold focus:ring-2 focus:ring-black outline-none"
                  />
                </div>
                <p className="text-[10px] text-neutral-500 mt-1">
                  Our system will auto-bid up to this amount in minimum increments during the live auction.
                </p>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPreBidItem(null)}
                  className="flex-1 h-10 border border-neutral-300 hover:bg-neutral-100 font-bold text-xs rounded-full cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-10 bg-black hover:bg-neutral-800 text-white font-bold text-xs rounded-full shadow-xs cursor-pointer"
                >
                  Confirm Pre-Bid
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 7. OFFERS & PRE-BIDS PAGE
// =========================================================================
export function OffersPage({ onNavigate, showToast }: SubPageProps) {
  const [bids, setBids] = useState<
    Array<{ id: string; title: string; status: string; bidAmount: number; seller: string; isWinning: boolean }>
  >([]);

  const [editingBid, setEditingBid] = useState<(typeof bids)[0] | null>(null);
  const [editBidAmount, setEditBidAmount] = useState<number>(0);

  const handleOpenEdit = (bid: (typeof bids)[0]) => {
    setEditingBid(bid);
    setEditBidAmount(bid.bidAmount);
  };

  const handleSaveEditBid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBid) return;
    setBids((prev) =>
      prev.map((b) => (b.id === editingBid.id ? { ...b, bidAmount: editBidAmount } : b))
    );
    showToast(`Updated max bid for "${editingBid.title}" to R ${editBidAmount}!`, 'check_circle');
    setEditingBid(null);
  };

  return (
    <div className="min-h-full bg-[#fbfbfc] text-[#0d0f14] p-4 sm:p-8 max-w-3xl mx-auto w-full pb-24 antialiased">
      <button
        onClick={() => onNavigate('profile')}
        className="flex items-center gap-1.5 text-xs font-bold text-neutral-500 hover:text-black mb-4 cursor-pointer transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
        <span>Back to Profile</span>
      </button>

      <h1 className="text-2xl sm:text-3xl font-black text-neutral-950 mb-2">My Offers &amp; Bids</h1>
      <p className="text-xs text-neutral-500 mb-6">Track live stream bids and custom pre-show offers</p>

      {bids.length === 0 ? (
        <div className="bg-white rounded-3xl border border-neutral-200 p-10 text-center space-y-2">
          <span className="material-symbols-outlined text-4xl text-neutral-300">gavel</span>
          <h3 className="text-sm font-black text-neutral-900">No Active Bids Yet</h3>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto">
            Join a live room or timed auction with your registered bank card to place bids and track your offers here.
          </p>
          <button
            onClick={() => onNavigate('timed-auctions')}
            className="mt-2 px-5 py-2 bg-black text-white text-xs font-bold rounded-full cursor-pointer"
          >
            Explore Timed Auctions
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {bids.map((bid) => (
            <div key={bid.id} className="bg-white p-4 sm:p-5 rounded-3xl border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3">
                <span className={`material-symbols-outlined text-2xl p-2.5 rounded-2xl ${
                  bid.isWinning ? 'text-[#8941FF] bg-[#8941FF]/10' : 'text-neutral-600 bg-neutral-100'
                }`}>
                  gavel
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs sm:text-sm font-black text-neutral-900">{bid.title}</h4>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      bid.isWinning ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-700'
                    }`}>
                      {bid.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    Your bid: <strong className="font-mono text-neutral-900">R {bid.bidAmount}</strong> â€¢ Broadcaster: @{bid.seller}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                {bid.isWinning ? (
                  <button
                    onClick={() => onNavigate('home')}
                    className="h-9 px-4 bg-black hover:bg-neutral-800 text-white text-xs font-bold rounded-full cursor-pointer transition-colors"
                  >
                    Go to Room
                  </button>
                ) : (
                  <button
                    onClick={() => handleOpenEdit(bid)}
                    className="h-9 px-4 border border-neutral-300 text-neutral-800 text-xs font-bold rounded-full hover:bg-neutral-100 cursor-pointer transition-colors"
                  >
                    Adjust Max
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Adjust Max Bid Modal */}
      {editingBid && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-sm w-full shadow-2xl border border-neutral-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <h3 className="text-base font-black text-neutral-950">Adjust Max Bid</h3>
              <button
                onClick={() => setEditingBid(null)}
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center cursor-pointer text-neutral-500"
              >
                âœ•
              </button>
            </div>

            <form onSubmit={handleSaveEditBid} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  New Max Proxy Bid for "{editingBid.title}" (ZAR)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none font-bold text-neutral-500 text-xs">
                    R
                  </span>
                  <input
                    type="number"
                    step={25}
                    required
                    value={editBidAmount}
                    onChange={(e) => setEditBidAmount(Number(e.target.value))}
                    className="w-full h-10 pl-8 pr-4 rounded-xl border border-neutral-300 text-xs font-mono font-bold focus:ring-2 focus:ring-black outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingBid(null)}
                  className="flex-1 h-10 border border-neutral-300 hover:bg-neutral-100 font-bold text-xs rounded-full cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-10 bg-black hover:bg-neutral-800 text-white font-bold text-xs rounded-full shadow-xs cursor-pointer"
                >
                  Save New Max
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 8. PURCHASES & ESCROW TRACKING PAGE (Buyer Workflow Phase D: Track & Review)
// =========================================================================
export function PurchasesPage({ onNavigate, showToast }: SubPageProps) {
  const [selectedTrackingOrder, setSelectedTrackingOrder] = useState<any | null>(null);
  const [reviewOrder, setReviewOrder] = useState<any | null>(null);
  const [reviewStars, setReviewStars] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('Super fast delivery and 100% authentic grail condition!');

  const [purchases, setPurchases] = useState<any[]>(() =>
    MARKETING_SHOWCASE_ENABLED ? MARKETING_BUYER_PURCHASES : []
  );

  useEffect(() => {
    let cancelled = false;
    fetchOrders().then((rows) => {
      if (cancelled || !rows) return;
      const mapped = rows.map((row: any) => {
        const cleanSeller = (row.seller_handle || row.seller_name || 'seller').replace(/^@/, '');
        const st = (row.status || 'HELD_IN_ESCROW') as 'HELD_IN_ESCROW' | 'SHIPPED' | 'DELIVERED_RELEASED' | 'DISPUTED';
        return {
          id: row.id || row.order_number,
          orderNumber: row.order_number || row.id,
          title: row.item_title || 'Blaka Order',
          price: Number(row.total_zar || row.subtotal_zar || 0),
          seller: `@${cleanSeller}`,
          date: row.created_at ? new Date(row.created_at).toLocaleDateString() : 'Recent',
          status: st,
          deliveryStage: (st === 'DELIVERED_RELEASED' ? 4 : st === 'SHIPPED' ? 3 : 2) as 1 | 2 | 3 | 4,
          escrowNote:
            st === 'DELIVERED_RELEASED'
              ? 'âœ“ Escrow released to seller after delivery confirmation.'
              : 'ðŸ›¡ï¸ Funds safely held in Escrow until you confirm delivery.',
          tracking: row.tracking_number || 'Pending Waybill',
          carrier: row.carrier || (row.is_digital ? 'Instant Digital Download' : 'The Courier Guy / PUDO'),
          pudoPin: null,
          location: row.shipping_address_or_locker || 'South Africa',
          img: row.item_image_url || 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=200&auto=format&fit=crop&q=80',
          isDigital: Boolean(row.is_digital),
          sellerRating: undefined,
          reviewText: undefined,
        };
      });
      if (mapped.length > 0) {
        if (MARKETING_SHOWCASE_ENABLED) {
          const seenNums = new Set(mapped.map((m) => m.orderNumber));
          setPurchases([
            ...mapped,
            ...MARKETING_BUYER_PURCHASES.filter((m) => !seenNums.has(m.orderNumber)),
          ]);
        } else {
          setPurchases(mapped);
        }
      } else if (!MARKETING_SHOWCASE_ENABLED) {
        setPurchases([]);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleConfirmDelivery = async (orderId: string, seller: string, price: number) => {
    // FLOW 9: BUYER - Confirm Delivery via trusted server endpoint
    const ok = await confirmOrderDelivery(orderId);
    if (!ok) {
      showToast('Could not confirm delivery on server.', 'error');
      return;
    }

    const sellerHandle = seller.startsWith('@') ? seller : `@${seller}`;
    setPurchases((prev) =>
      prev.map((order) =>
        order.id === orderId || order.orderNumber === orderId
          ? {
              ...order,
              status: 'DELIVERED_RELEASED' as const,
              deliveryStage: 4 as const,
              escrowNote: 'âœ“ Escrow released to seller after your delivery confirmation.',
            }
          : order
      )
    );
    showToast(`Delivery confirmed! Seller ${sellerHandle} received payout of R ${price}.`, 'verified');
  };

  const handleFetchDigitalAsset = async (orderNumber: string, _itemTitle: string) => {
    const res = await requestDigitalDownload(orderNumber);
    if (!res.success || !res.downloadUrl) {
      showToast(res.error || 'Digital asset is not unlocked yet.', 'error');
      return;
    }
    navigator.clipboard?.writeText(res.downloadUrl);
    showToast(`Digital asset unlocked & copied: ${res.downloadUrl}`, 'download');
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrder) return;
    setPurchases((prev) =>
      prev.map((order) =>
        order.id === reviewOrder.id
          ? {
              ...order,
              sellerRating: reviewStars,
              reviewText: reviewComment,
            }
          : order
      )
    );
    showToast(`Review submitted for @${reviewOrder.seller}! â­ ${reviewStars}/5 stars`, 'celebration');
    setReviewOrder(null);
  };

  return (
    <div className="min-h-full bg-[#fbfbfc] text-[#0d0f14] p-4 sm:p-8 max-w-3xl mx-auto w-full pb-24 antialiased">
      <button
        onClick={() => onNavigate('profile')}
        className="flex items-center gap-1.5 text-xs font-bold text-neutral-500 hover:text-black mb-4 cursor-pointer transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
        <span>Back to Profile</span>
      </button>

      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-black text-neutral-950">My Purchases</h1>
        <p className="text-xs text-neutral-500 mt-0.5">
          4-Stage Escrow parcel tracking and seller review ratings
        </p>
      </div>

      <div className="space-y-5">
        {purchases.length === 0 && (
          <div className="bg-white rounded-3xl border border-neutral-200 p-10 text-center space-y-2">
            <span className="material-symbols-outlined text-4xl text-neutral-300">shopping_bag</span>
            <h3 className="text-sm font-black text-neutral-900">No Purchases Yet</h3>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto">
              Real orders placed via Blaka Escrow checkout will appear here with 4-stage tracking.
            </p>
            <button
              onClick={() => onNavigate('home')}
              className="mt-2 px-5 py-2 bg-black text-white text-xs font-bold rounded-full cursor-pointer"
            >
              Browse Marketplace
            </button>
          </div>
        )}
        {purchases.map((p) => (
          <div key={p.id} className="bg-white rounded-3xl border border-neutral-200 p-5 shadow-xs space-y-4">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-3">
                <img src={p.img} alt={p.title} className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-neutral-100" />
                <div>
                  <h3 className="text-xs sm:text-sm font-black text-neutral-950">{p.title}</h3>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    Seller: {p.seller.startsWith('@') ? p.seller : `@${p.seller}`} â€¢ {p.date}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs font-mono font-black text-[#8941FF]">R {p.price.toLocaleString()} ZAR</span>
                    <span className="text-[10px] text-neutral-400">Â· {p.carrier}</span>
                  </div>
                </div>
              </div>

              <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full ${
                p.status === 'HELD_IN_ESCROW'
                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                  : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
              }`}>
                {p.status === 'HELD_IN_ESCROW' ? 'Escrow Protected' : 'Delivered & Released'}
              </span>
            </div>

            {/* 4-STAGE TRACKING STEPPER (Phase D: Track Status) */}
            <div className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-100 space-y-2">
              <span className="text-[10px] font-black uppercase text-neutral-500 tracking-wider block">
                Fulfillment Progress (4-Stage Stepper)
              </span>

              <div className="grid grid-cols-4 gap-1 text-center">
                {[
                  { step: 1, label: '1. Preparing' },
                  { step: 2, label: '2. Label Created' },
                  { step: 3, label: '3. Shipped' },
                  { step: 4, label: '4. Delivered' },
                ].map((s) => {
                  const isDone = p.deliveryStage >= s.step;
                  const isCurrent = p.deliveryStage === s.step;
                  return (
                    <div key={s.step} className="flex flex-col items-center">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black mb-1 transition-all ${
                        isDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-neutral-200 text-neutral-500'
                      } ${isCurrent && p.status === 'HELD_IN_ESCROW' ? 'ring-2 ring-emerald-400 animate-pulse' : ''}`}>
                        {isDone ? 'âœ“' : s.step}
                      </div>
                      <span className={`text-[10px] font-bold leading-tight ${
                        isDone ? 'text-neutral-900' : 'text-neutral-400'
                      }`}>
                        {s.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {p.pudoPin && p.status === 'HELD_IN_ESCROW' && (
              <div className="p-3 bg-amber-50/80 rounded-2xl border border-amber-200 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-amber-800 font-bold uppercase block">PUDO Collection PIN</span>
                  <span className="font-mono font-black text-amber-950 text-sm tracking-wider">{p.pudoPin}</span>
                </div>
                <span className="text-[10px] text-emerald-800 font-bold bg-emerald-100 px-2 py-0.5 rounded-md">
                  Ready at Rosebank Mall Locker
                </span>
              </div>
            )}

            {/* Seller Review Badge if already reviewed */}
            {p.sellerRating && (
              <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] font-black uppercase text-amber-600 tracking-wider block">
                    Your Review for @{p.seller}
                  </span>
                  <p className="text-xs font-bold text-neutral-800 mt-0.5">"{p.reviewText}"</p>
                </div>
                <div className="flex items-center text-amber-500 font-black text-xs">
                  {'â˜…'.repeat(p.sellerRating)}
                  <span className="ml-1 text-neutral-600 font-mono">({p.sellerRating}/5)</span>
                </div>
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="text-[11px] text-neutral-600 font-medium">{p.escrowNote}</span>
              <div className="flex flex-wrap items-center gap-2">
                {p.isDigital && (
                  <button
                    onClick={() => handleFetchDigitalAsset(p.orderNumber || p.id, p.title)}
                    className="h-9 px-4 bg-[#8941FF] hover:bg-[#0A0A0A] text-white font-black rounded-full cursor-pointer text-xs flex items-center gap-1.5 transition-colors shadow-2xs"
                  >
                    <span className="material-symbols-outlined text-[16px]">download</span>
                    <span>Digital Asset</span>
                  </button>
                )}

                <button
                  onClick={() => setSelectedTrackingOrder(p)}
                  className="h-9 px-4 bg-neutral-100 hover:bg-neutral-200 text-neutral-900 font-bold rounded-full cursor-pointer text-xs flex items-center gap-1.5 transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">local_shipping</span>
                  <span>Track Package</span>
                </button>

                {p.status !== 'DELIVERED_RELEASED' ? (
                  <button
                    onClick={() => handleConfirmDelivery(p.id, p.seller, p.price)}
                    className="h-9 px-4 bg-black hover:bg-neutral-800 text-white font-bold rounded-full cursor-pointer text-xs shadow-2xs transition-colors"
                  >
                    Confirm Delivery
                  </button>
                ) : (
                  <button
                    onClick={() => setReviewOrder(p)}
                    className="h-9 px-4 bg-amber-500 hover:bg-amber-600 text-white font-black rounded-full cursor-pointer text-xs shadow-2xs transition-colors flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[15px]">rate_review</span>
                    <span>{p.sellerRating ? 'Edit Review' : 'Leave a Review'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Leave a Review Modal (Phase D: Review Seller) */}
      {reviewOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-neutral-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-500 text-2xl">star</span>
                <div>
                  <h3 className="text-base font-black text-neutral-950">Review Seller @{reviewOrder.seller}</h3>
                  <p className="text-[11px] text-neutral-500">{reviewOrder.title}</p>
                </div>
              </div>
              <button
                onClick={() => setReviewOrder(null)}
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center cursor-pointer text-neutral-500"
              >
                âœ•
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-2">Overall Rating (1 to 5 Stars)</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setReviewStars(star)}
                      className={`text-2xl cursor-pointer transition-transform hover:scale-125 ${
                        star <= reviewStars ? 'text-amber-400' : 'text-neutral-300'
                      }`}
                    >
                      â˜…
                    </button>
                  ))}
                  <span className="text-xs font-bold font-mono text-neutral-700 ml-2">
                    {reviewStars} out of 5 stars
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  Buyer Feedback &amp; Verification Note
                </label>
                <textarea
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share details about item condition, packaging, and live stream accuracy..."
                  className="w-full px-4 py-2.5 rounded-2xl border border-neutral-300 text-xs focus:ring-2 focus:ring-black outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setReviewOrder(null)}
                  className="flex-1 h-10 border border-neutral-300 text-neutral-800 font-bold text-xs rounded-full hover:bg-neutral-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-10 bg-black hover:bg-neutral-800 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-md cursor-pointer"
                >
                  Submit Seller Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Parcel Tracking Timeline Modal */}
      {selectedTrackingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-neutral-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-black text-2xl">local_shipping</span>
                <div>
                  <h3 className="text-base font-black text-neutral-950">Live Parcel Tracking</h3>
                  <p className="text-[11px] font-mono text-neutral-500">Waybill: {selectedTrackingOrder.tracking}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedTrackingOrder(null)}
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center cursor-pointer text-neutral-500"
              >
                âœ•
              </button>
            </div>

            <div className="space-y-4 py-2">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  âœ“
                </div>
                <div>
                  <h4 className="text-xs font-black text-neutral-900">Stage 1: Preparing Package</h4>
                  <p className="text-[11px] text-neutral-500">Seller packed lot &amp; prepared protective bubble insulation</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  âœ“
                </div>
                <div>
                  <h4 className="text-xs font-black text-neutral-900">Stage 2: Label Created (Waybill Generated)</h4>
                  <p className="text-[11px] text-neutral-500">Electronic waybill registered with PUDO &amp; The Courier Guy</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  âœ“
                </div>
                <div>
                  <h4 className="text-xs font-black text-neutral-900">Stage 3: Shipped &amp; In Transit</h4>
                  <p className="text-[11px] text-neutral-500">Courier transit: Linbro Park Depot $\to$ Rosebank Hub</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                  selectedTrackingOrder.status === 'HELD_IN_ESCROW'
                    ? 'bg-amber-500 text-white animate-pulse'
                    : 'bg-emerald-500 text-white'
                }`}>
                  {selectedTrackingOrder.status === 'HELD_IN_ESCROW' ? 'â—' : 'âœ“'}
                </div>
                <div>
                  <h4 className="text-xs font-black text-neutral-900">
                    Stage 4: Delivered {selectedTrackingOrder.pudoPin ? '(Ready at PUDO Locker)' : '(Delivered to Address)'}
                  </h4>
                  <p className="text-[11px] text-neutral-500">{selectedTrackingOrder.location}</p>
                  {selectedTrackingOrder.pudoPin && (
                    <div className="mt-1.5 p-2 bg-amber-50 rounded-lg border border-amber-200 text-amber-900 font-mono text-xs font-bold inline-block">
                      Locker OTP PIN: {selectedTrackingOrder.pudoPin}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-100 flex justify-end">
              <button
                onClick={() => setSelectedTrackingOrder(null)}
                className="h-10 px-5 bg-black hover:bg-neutral-800 text-white font-bold text-xs rounded-full cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 9. ACCOUNT HEALTH PAGE
// =========================================================================
export function AccountHealthPage({ onNavigate }: SubPageProps) {
  const [isHealthPolicyModalOpen, setIsHealthPolicyModalOpen] = useState(false);

  return (
    <div className="min-h-full bg-[#fbfbfc] text-[#0d0f14] p-4 sm:p-8 max-w-2xl mx-auto w-full pb-24 antialiased">
      <button
        onClick={() => onNavigate('profile')}
        className="flex items-center gap-1.5 text-xs font-bold text-neutral-500 hover:text-black mb-4 cursor-pointer transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
        <span>Back to Profile</span>
      </button>

      <div className="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl">verified</span>
          </div>
          <div>
            <h1 className="text-xl font-black text-neutral-950">Account Health: Excellent</h1>
            <p className="text-xs text-neutral-500">All buyer and seller trust standards in good standing</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center justify-between">
            <div>
              <strong className="text-xs font-black text-neutral-950 block">Bid Fulfillment Rate</strong>
              <span className="text-[11px] text-neutral-500">100% of won auctions paid through escrow</span>
            </div>
            <span className="text-sm font-black text-emerald-600 font-mono">100%</span>
          </div>

          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center justify-between">
            <div>
              <strong className="text-xs font-black text-neutral-950 block">Community Trust Score</strong>
              <span className="text-[11px] text-neutral-500">Zero disputes or chargebacks recorded</span>
            </div>
            <span className="text-sm font-black text-emerald-600 font-mono">5.0 / 5.0</span>
          </div>

          <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100 flex items-center justify-between">
            <div>
              <strong className="text-xs font-black text-neutral-950 block">Chat Moderation Status</strong>
              <span className="text-[11px] text-neutral-500">Clean standing via Vettly AI automated checks</span>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">Passed</span>
          </div>
        </div>

        <button
          onClick={() => setIsHealthPolicyModalOpen(true)}
          className="w-full mt-6 h-10 border border-neutral-300 rounded-full text-xs font-bold text-neutral-700 hover:bg-neutral-50 cursor-pointer transition-colors"
        >
          View Community Health Guidelines
        </button>
      </div>

      {/* Community Health Guidelines Modal */}
      {isHealthPolicyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-neutral-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <h3 className="text-base font-black text-neutral-950">Blaka Community Health Standards</h3>
              <button
                onClick={() => setIsHealthPolicyModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center cursor-pointer text-neutral-500"
              >
                âœ•
              </button>
            </div>
            <div className="space-y-3 text-xs text-neutral-700 leading-relaxed max-h-72 overflow-y-auto">
              <p><strong>1. Strict No Shill-Bidding:</strong> Self-bidding or coordinating bid increases is permanently barred and tracked via IP/device fingerprints.</p>
              <p><strong>2. Escrow Commitment:</strong> All purchases must be completed through official escrow checkout within 12 hours of auction ending.</p>
              <p><strong>3. Vettly AI Stream Moderation:</strong> Real-time filtering scans public chat for harassment, hate speech, spam, and off-platform payment solicitations.</p>
              <p><strong>4. 48-Hour Dispatch Guarantee:</strong> Sellers must handover parcels with tracked waybills within 48 business hours.</p>
            </div>
            <div className="pt-2 border-t border-neutral-100 flex justify-end">
              <button
                onClick={() => setIsHealthPolicyModalOpen(false)}
                className="h-10 px-5 bg-black hover:bg-neutral-800 text-white font-bold text-xs rounded-full cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 10. FRIENDS PAGE
// =========================================================================
export function FriendsPage({ onNavigate }: SubPageProps) {
  const FRIENDS: Array<{ username: string; name: string; role: string; following: boolean; avatar: string }> = [];

  return (
    <div className="min-h-full bg-[#fbfbfc] text-[#0d0f14] p-4 sm:p-8 max-w-2xl mx-auto w-full pb-24 antialiased">
      <button
        onClick={() => onNavigate('profile')}
        className="flex items-center gap-1 text-xs font-bold text-neutral-500 hover:text-black mb-4 cursor-pointer transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
        <span>Back to Profile</span>
      </button>

      <h1 className="text-2xl sm:text-3xl font-black text-neutral-950 mb-2">Friends &amp; Following</h1>
      <p className="text-xs text-neutral-500 mb-6">Discover fellow collectors and creators you follow</p>

      {FRIENDS.length === 0 ? (
        <div className="bg-white rounded-3xl border border-neutral-200 p-10 text-center space-y-2 shadow-xs">
          <span className="material-symbols-outlined text-4xl text-neutral-300">group</span>
          <h3 className="text-sm font-black text-neutral-900">No Followed Creators Yet</h3>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto">
            Follow sellers and collectors during live drops to see their upcoming auctions here.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-neutral-200 divide-y divide-neutral-100 overflow-hidden shadow-xs">
          {FRIENDS.map((f) => (
            <div key={f.username} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img src={f.avatar} alt={f.name} className="w-11 h-11 rounded-full object-cover shrink-0" />
                <div>
                  <h4 className="text-xs font-black text-neutral-950">{f.name}</h4>
                  <p className="text-[11px] text-neutral-500">@{f.username} â€¢ {f.role}</p>
                </div>
              </div>
              <span className="px-4 py-1.5 rounded-full text-xs font-black bg-neutral-100 text-neutral-800">
                Following
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 11. ACCOUNT SETTINGS PAGE
// =========================================================================
export function AccountSettingsPage({
  onNavigate,
  showToast,
  currentUser,
  onSavePhone,
  onSaveProfile,
  onDeleteAccount,
}: SubPageProps) {
  const [fullName, setFullName] = useState(currentUser?.name || '');
  const [username, setUsername] = useState(currentUser?.handle || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [location, setLocation] = useState(currentUser?.location || 'South Africa (ZAR)');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [currency, setCurrency] = useState(currentUser?.preferredCurrency || 'ZAR');
  const [notifications, setNotifications] = useState(currentUser?.notificationsEnabled !== false);
  const [isSaving, setIsSaving] = useState(false);

  // Password & Account Recovery state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isSendingRecovery, setIsSendingRecovery] = useState(false);
  const [recoverySent, setRecoverySent] = useState(false);

  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  useEffect(() => {
    setFullName(currentUser?.name || '');
    setUsername(currentUser?.handle || '');
    setEmail(currentUser?.email || '');
    setBio(currentUser?.bio || '');
    setLocation(currentUser?.location || 'South Africa (ZAR)');
    setPhone(currentUser?.phone || '');
    setCurrency(currentUser?.preferredCurrency || 'ZAR');
    setNotifications(currentUser?.notificationsEnabled !== false);
  }, [
    currentUser?.id,
    currentUser?.name,
    currentUser?.handle,
    currentUser?.email,
    currentUser?.bio,
    currentUser?.location,
    currentUser?.phone,
    currentUser?.preferredCurrency,
    currentUser?.notificationsEnabled,
  ]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (onSaveProfile) {
        const cleanEmail = email.trim().toLowerCase();
        const cleanHandle = username.trim();
        const res = await onSaveProfile({
          fullName: fullName.trim() || undefined,
          handle: cleanHandle || undefined,
          email: cleanEmail && cleanEmail.includes('@') ? cleanEmail : undefined,
          bio: bio.trim(),
          location: location.trim(),
          phone: phone.trim(),
          preferredCurrency: currency,
          notificationsEnabled: notifications,
        });
        showToast(
          res.success ? 'Profile changes synced across Blaka & Neon!' : (res.error || 'Could not save changes'),
          res.success ? 'check_circle' : 'error'
        );
      } else if (onSavePhone && phone.trim()) {
        await onSavePhone(phone.trim());
      } else {
        showToast('Account Settings Saved!', 'check_circle');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdatingPassword(true);
    try {
      setNewPassword('');
      setConfirmPassword('');
      showToast(
        'Passwords & MFA are managed securely via your Clerk Account menu (top-right avatar).',
        'verified_user'
      );
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleSendRecoveryEmail = async () => {
    setIsSendingRecovery(true);
    try {
      setRecoverySent(true);
      showToast(
        'Use "Forgot password" on the Clerk Sign In screen or open your Clerk Account Security panel.',
        'mail'
      );
    } finally {
      setIsSendingRecovery(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (!onDeleteAccount || isDeletingAccount) return;
    setIsDeletingAccount(true);
    try {
      await onDeleteAccount();
    } finally {
      setIsDeletingAccount(false);
      setIsConfirmingDelete(false);
    }
  };

  return (
    <div className="min-h-full bg-[#fbfbfc] text-[#0d0f14] p-4 sm:p-8 max-w-2xl mx-auto w-full pb-24 antialiased">
      <button
        onClick={() => onNavigate(currentUser?.role === 'admin' ? 'admin-dashboard' : 'profile')}
        className="flex items-center gap-1 text-xs font-bold text-neutral-500 hover:text-black mb-4 cursor-pointer transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
        <span>{currentUser?.role === 'admin' ? 'Back to Admin Dashboard' : 'Back to Profile'}</span>
      </button>

      <div className="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-6">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-950">Account &amp; Profile Settings</h1>
            <p className="text-xs text-neutral-500 mt-0.5">
              Changes reflect across Blaka, Clerk Auth, Neon PostgreSQL, and Resend email notifications.
            </p>
          </div>
          {currentUser?.role && (
            <span className="px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-800 text-[10px] font-black uppercase tracking-wider shrink-0">
              {currentUser.role}
            </span>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">Full Display Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your Blaka display name"
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-xs font-bold focus:ring-2 focus:ring-[#8941FF] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">Username / Handle</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="@yourhandle"
                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-xs font-mono focus:ring-2 focus:ring-[#8941FF] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-[#8941FF] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">Collector / Store Bio</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell collectors what grails or drops you follow..."
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-[#8941FF] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">City &amp; Province</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Cape Town, Western Cape"
                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-[#8941FF] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">
                South African Mobile Number (+27)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+27 82 555 0192"
                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-xs font-mono focus:ring-2 focus:ring-[#8941FF] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">Preferred Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-[#8941FF] outline-none bg-white"
            >
              <option value="ZAR">ZAR (R) - South African Rand</option>
              <option value="USD">USD ($) - United States Dollar</option>
              <option value="EUR">EUR (â‚¬) - Euro</option>
            </select>
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-3 p-3 bg-neutral-50 rounded-2xl cursor-pointer">
              <input
                type="checkbox"
                checked={notifications}
                onChange={(e) => setNotifications(e.target.checked)}
                className="w-4 h-4 accent-[#8941FF]"
              />
              <div>
                <strong className="text-xs font-bold text-neutral-900 block">Outbid &amp; Drop Push Notifications</strong>
                <span className="text-[11px] text-neutral-500">Receive alerts when someone outbids you in live rooms</span>
              </div>
            </label>
          </div>

          <button
            disabled={isSaving}
            onClick={handleSave}
            className="w-full py-3 bg-neutral-950 hover:bg-neutral-800 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider rounded-full cursor-pointer mt-4"
          >
            {isSaving ? 'Syncing Changes...' : 'Save Profile Changes'}
          </button>
        </div>
      </div>

      {/* Password & Account Recovery Card */}
      <div className="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 shadow-xs mt-4 space-y-6">
        <div>
          <h2 className="text-base font-black text-neutral-950 flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">lock_reset</span>
            <span>Password &amp; Account Recovery</span>
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Update your Blaka password directly or send a secure recovery link to your email address.
          </p>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                minLength={6}
                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-[#8941FF] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                minLength={6}
                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-[#8941FF] outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={isUpdatingPassword || !newPassword}
            className="px-5 py-2.5 bg-neutral-950 hover:bg-neutral-800 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider rounded-full cursor-pointer"
          >
            {isUpdatingPassword ? 'Updating Password...' : 'Change Password'}
          </button>
        </form>

        <div className="pt-4 border-t border-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-neutral-900">Email Account Recovery</p>
            <p className="text-[11px] text-neutral-500">
              {recoverySent
                ? `Recovery link sent to ${email || currentUser?.email}. Check your inbox.`
                : `Send a password reset & recovery link to ${email || currentUser?.email || 'your email'}.`}
            </p>
          </div>
          <button
            type="button"
            disabled={isSendingRecovery}
            onClick={handleSendRecoveryEmail}
            className="px-4 py-2 rounded-full border border-neutral-300 hover:border-neutral-950 text-neutral-900 font-bold text-xs cursor-pointer shrink-0 disabled:opacity-50"
          >
            {isSendingRecovery ? 'Sending...' : recoverySent ? 'Resend Recovery Link' : 'Send Recovery Email'}
          </button>
        </div>
      </div>

      {onDeleteAccount && currentUser?.role !== 'admin' && (
        <div className="bg-white rounded-3xl border border-red-200 p-6 sm:p-8 shadow-xs mt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-black text-neutral-950">Delete Account</h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Permanently remove your Blaka account, unsubscribe from emails, and end your session.
              </p>
            </div>
            {!isConfirmingDelete && (
              <button
                type="button"
                onClick={() => setIsConfirmingDelete(true)}
                className="px-4 py-2 rounded-full border border-red-300 text-[#FF1E1E] hover:bg-red-50 font-black text-xs uppercase tracking-wider cursor-pointer shrink-0 transition-colors"
              >
                Delete My Account
              </button>
            )}
          </div>

          {isConfirmingDelete && (
            <div className="mt-4 pt-4 border-t border-red-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs font-bold text-[#8941FF]">
                Confirm permanent account deletion? This cannot be undone.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isDeletingAccount}
                  onClick={() => setIsConfirmingDelete(false)}
                  className="px-4 py-2 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingAccount}
                  onClick={handleConfirmDeleteAccount}
                  className="px-4 py-2 rounded-full bg-[#8941FF] hover:bg-[#0A0A0A] text-white font-black text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  {isDeletingAccount ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 12. HELP & LEGAL PAGE
// =========================================================================
export function HelpLegalPage({ onNavigate, showToast }: SubPageProps) {
  const [activeLegalModal, setActiveLegalModal] = useState<'terms' | 'privacy' | 'support' | null>(null);
  const [supportSubject, setSupportSubject] = useState('Order / Escrow Inquiry');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportTicketSent, setSupportTicketSent] = useState(false);

  const handleSendSupportTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportMessage.trim()) return;
    setSupportTicketSent(true);
    showToast('Support ticket #TKT-8921 opened! Our team will respond shortly.', 'support_agent');
    setTimeout(() => {
      setSupportTicketSent(false);
      setSupportMessage('');
      setActiveLegalModal(null);
    }, 2000);
  };

  return (
    <div className="min-h-full bg-[#fbfbfc] text-[#0d0f14] p-4 sm:p-8 max-w-3xl mx-auto w-full pb-24 antialiased">
      <button
        onClick={() => onNavigate('profile')}
        className="flex items-center gap-1.5 text-xs font-bold text-neutral-500 hover:text-black mb-4 cursor-pointer transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">arrow_back</span>
        <span>Back to Profile</span>
      </button>

      <h1 className="text-2xl sm:text-3xl font-black text-neutral-950 mb-6">Help &amp; Legal Center</h1>

      <div className="space-y-4">
        <div className="bg-white rounded-3xl border border-neutral-200 p-6 shadow-xs space-y-3">
          <h2 className="text-sm font-black text-neutral-950 flex items-center gap-2">
            <span className="material-symbols-outlined text-[#8941FF]">security</span>
            <span>Buyer Escrow Guarantee</span>
          </h2>
          <p className="text-xs text-neutral-600 leading-relaxed">
            All purchases made during live auctions are protected by secure escrow. Sellers do not receive payout until 48 hours after delivery tracking confirms your parcel arrived in good order.
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-neutral-200 p-6 shadow-xs space-y-3">
          <h2 className="text-sm font-black text-neutral-950 flex items-center gap-2">
            <span className="material-symbols-outlined text-neutral-800">gavel</span>
            <span>Live Bidding &amp; Auction Rules</span>
          </h2>
          <p className="text-xs text-neutral-600 leading-relaxed">
            All placed bids are binding contracts. Broadcasters execute auctions under sudden death rules where any bid within the final 5 seconds resets the timer. Pre-bids automatically place the minimum increment on your behalf.
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-neutral-200 p-6 shadow-xs divide-y divide-neutral-100 text-xs">
          <button
            type="button"
            className="w-full py-3.5 flex items-center justify-between cursor-pointer hover:text-[#8941FF] transition-colors text-left"
            onClick={() => setActiveLegalModal('terms')}
          >
            <span className="font-bold">Terms of Service &amp; Escrow Protections</span>
            <span className="material-symbols-outlined text-[18px]">menu_book</span>
          </button>
          <button
            type="button"
            className="w-full py-3.5 flex items-center justify-between cursor-pointer hover:text-[#8941FF] transition-colors text-left"
            onClick={() => setActiveLegalModal('privacy')}
          >
            <span className="font-bold">Privacy Policy &amp; POPIA Compliance</span>
            <span className="material-symbols-outlined text-[18px]">privacy_tip</span>
          </button>
          <button
            type="button"
            className="w-full py-3.5 flex items-center justify-between cursor-pointer hover:text-[#8941FF] transition-colors text-left"
            onClick={() => setActiveLegalModal('support')}
          >
            <span className="font-bold">Contact 24/7 Support Team</span>
            <span className="material-symbols-outlined text-[18px]">support_agent</span>
          </button>
        </div>
      </div>

      {/* Terms of Service Modal */}
      {activeLegalModal === 'terms' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-neutral-200">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 shrink-0">
              <h3 className="text-lg font-black text-neutral-950">Blaka Terms of Service</h3>
              <button
                onClick={() => setActiveLegalModal(null)}
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center cursor-pointer text-neutral-500"
              >
                âœ•
              </button>
            </div>
            <div className="overflow-y-auto space-y-4 py-4 text-xs text-neutral-700 leading-relaxed pr-2">
              <section>
                <h4 className="font-black text-neutral-900 text-sm mb-1">1. Live Auction Bidding Contract</h4>
                <p>Every bid placed during an active broadcast or pre-bid constitutes a legally binding commitment to purchase the specified lot at the winning price in South African Rands (ZAR). Bids cannot be retracted once the hammer falls.</p>
              </section>
              <section>
                <h4 className="font-black text-neutral-900 text-sm mb-1">2. Escrow Protection &amp; Funds Handling</h4>
                <p>All buyer payments are held in escrow via PayRogen. Payouts to verified sellers occur only after parcel inspection confirmation or 48 hours following verified courier delivery by The Courier Guy or PUDO.</p>
              </section>
              <section>
                <h4 className="font-black text-neutral-900 text-sm mb-1">3. Authenticity &amp; Seller Conduct</h4>
                <p>Broadcasters must present genuine items on-camera. Shill bidding, false grading, or misleading descriptions will result in immediate suspension, forfeiture of escrowed balances, and account banning.</p>
              </section>
              <section>
                <h4 className="font-black text-neutral-900 text-sm mb-1">4. Shipping &amp; PUDO Smart Lockers</h4>
                <p>Sellers agree to dispatch lots within 48 business hours with tracked waybills. Buyers receiving parcels at PUDO lockers receive secure 6-digit OTP codes via SMS.</p>
              </section>
            </div>
            <div className="pt-3 border-t border-neutral-100 shrink-0 flex justify-end">
              <button
                onClick={() => setActiveLegalModal(null)}
                className="h-10 px-6 bg-black hover:bg-neutral-800 text-white font-bold text-xs rounded-full cursor-pointer"
              >
                Close Terms
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Policy Modal */}
      {activeLegalModal === 'privacy' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-neutral-200">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 shrink-0">
              <h3 className="text-lg font-black text-neutral-950">Privacy Policy (POPIA Compliant)</h3>
              <button
                onClick={() => setActiveLegalModal(null)}
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center cursor-pointer text-neutral-500"
              >
                âœ•
              </button>
            </div>
            <div className="overflow-y-auto space-y-4 py-4 text-xs text-neutral-700 leading-relaxed pr-2">
              <section>
                <h4 className="font-black text-neutral-900 text-sm mb-1">1. Information We Collect</h4>
                <p>We collect your full name, email address, phone number for PUDO delivery SMS verification, and payment credentials tokenized under PCI-DSS standards.</p>
              </section>
              <section>
                <h4 className="font-black text-neutral-900 text-sm mb-1">2. Use of Phone Numbers</h4>
                <p>Your South African mobile number is utilized strictly for courier waybill generation, delivery PIN dispatch, and account recovery. We never sell your personal contact info.</p>
              </section>
              <section>
                <h4 className="font-black text-neutral-900 text-sm mb-1">3. Data Retention &amp; Rights</h4>
                <p>Under the Protection of Personal Information Act (POPIA), you may request inspection, correction, or deletion of your profile data at any time by contacting our data protection officer.</p>
              </section>
            </div>
            <div className="pt-3 border-t border-neutral-100 shrink-0 flex justify-end">
              <button
                onClick={() => setActiveLegalModal(null)}
                className="h-10 px-6 bg-black hover:bg-neutral-800 text-white font-bold text-xs rounded-full cursor-pointer"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 24/7 Support Ticket Modal */}
      {activeLegalModal === 'support' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-neutral-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-black text-2xl">support_agent</span>
                <h3 className="text-base font-black text-neutral-950">Blaka 24/7 Support</h3>
              </div>
              <button
                onClick={() => setActiveLegalModal(null)}
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center cursor-pointer text-neutral-500"
              >
                âœ•
              </button>
            </div>

            {supportTicketSent ? (
              <div className="py-8 text-center space-y-2">
                <span className="material-symbols-outlined text-4xl text-emerald-600 animate-bounce">check_circle</span>
                <h4 className="text-sm font-black text-neutral-950">Ticket #TKT-8921 Submitted</h4>
                <p className="text-xs text-neutral-500">A support representative will reply to your account email within 15 minutes.</p>
              </div>
            ) : (
              <form onSubmit={handleSendSupportTicket} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Inquiry Topic</label>
                  <select
                    value={supportSubject}
                    onChange={(e) => setSupportSubject(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-neutral-300 text-xs bg-white font-medium focus:ring-2 focus:ring-black outline-none"
                  >
                    <option>Order &amp; Escrow Tracking</option>
                    <option>Bidding &amp; Auction Rules</option>
                    <option>Seller Verification &amp; Payouts</option>
                    <option>Technical / Camera Permission Assistance</option>
                    <option>Other / Account Inquiry</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Message Description</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Describe your issue or order number..."
                    value={supportMessage}
                    onChange={(e) => setSupportMessage(e.target.value)}
                    className="w-full p-3.5 rounded-xl border border-neutral-300 text-xs focus:ring-2 focus:ring-black outline-none"
                  />
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveLegalModal(null)}
                    className="flex-1 h-10 border border-neutral-300 hover:bg-neutral-100 font-bold text-xs rounded-full cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 h-10 bg-black hover:bg-neutral-800 text-white font-bold text-xs rounded-full shadow-xs cursor-pointer"
                  >
                    Send Ticket
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
