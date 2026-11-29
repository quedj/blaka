import React, { useState, useEffect } from 'react';
import { AppView, LiveStream, ScanResultData, InventoryItem, TimedAuctionListing } from '../types';
import { Zap, ShoppingBag, Clock, ShieldCheck, Tag, ArrowRight, Calendar, Filter, SlidersHorizontal, Gavel, CheckCircle2 } from 'lucide-react';
import BecomeSellerBanner from './BecomeSellerBanner';
import SiteFooter from './SiteFooter';

interface BuyerHomeProps {
  streams: LiveStream[];
  inventory?: InventoryItem[];
  timedAuctions?: TimedAuctionListing[];
  onRouteToCheckout?: (item: {
    itemId?: string;
    title: string;
    price: number;
    sellerName: string;
    sellerHandle?: string;
    imageUrl: string;
    isDigital?: boolean;
  }) => void;
  onSelectStream: (stream: LiveStream) => void;
  showToast: (msg: string, icon?: string) => void;
  onBecomeSeller?: () => void;
  onOpenScanner?: () => void;
  onScanComplete?: (result: ScanResultData) => void;
  onNavigateTimedAuctions?: () => void;
  onNavigateStorefront?: (sellerId: string) => void;
  onNavigateBrowse?: () => void;
  onOpenCreativesView?: () => void;
  onNavigate?: (view: AppView) => void;
  initialMacroCategory?: string | null;
  onClearInitialMacroCategory?: () => void;
  onOpenRateBlaka?: () => void;
}

export interface CuratedFeedItem {
  id: string;
  sourceType: 'live_stream' | 'timed_auction' | 'inventory_item';
  format: 'live_auction' | 'timed_auction' | 'buy_now';
  title: string;
  creatorName: string;
  creatorAvatar: string;
  creatorHandle: string;
  followersCount: number;
  category: string;
  subcategory: string;
  macroCategory?: string;
  thumbnailUrl: string;
  priceOrCurrentBidZAR: number;
  isLive: boolean;
  viewerCount: number;
  bidsCount?: number;
  scheduledDate: string;
  scheduledTime: string;
  scheduledAt?: string;
  scheduleDisplay: string;
  isToday: boolean;
  isTomorrow: boolean;
  isThisWeek: boolean;
  timeSlot: 'morning' | 'afternoon' | 'evening' | 'late_night';
  rawStream?: LiveStream;
  rawTimedAuction?: TimedAuctionListing;
  rawInventoryItem?: InventoryItem;
}

interface CategoryDefinition {
  id: string;
  name: string;
  tagline: string;
  icon: string;
  subcategories: string[];
}

const CATEGORY_DEFINITIONS: CategoryDefinition[] = [
  {
    id: 'vault',
    name: 'Collactables',
    tagline: 'Grails, Antiquities & Legends',
    icon: 'lock',
    subcategories: [
      'Trading Cards',
      'Timepieces & Luxury',
      'Fine Art & Masterpieces',
      'Vintage Toys & Nostalgia',
      'Memorabilia & Autographs',
      'Comics & Original Art',
      'Antiquities & Oddities',
    ],
  },
  {
    id: 'spark',
    name: 'Creatives',
    tagline: 'Artists, 3D Drops & Raw Talent',
    icon: 'bolt',
    subcategories: [
      'Original Commissions',
      '3D & Physical Prototypes',
      'Modern Drop Culture',
      'Indie Toy Design',
      'Phygital Sculptures',
    ],
  },
  {
    id: 'market_live',
    name: 'The Market',
    tagline: 'Fashion, Sneakers & Stalls',
    icon: 'storefront',
    subcategories: [
      "Women's",
      "Men's",
      'Kids',
      'Shoes',
      'Bags & Accessories',
      'Vintage & Thrift',
      'Wholesale Lots',
    ],
  },
  {
    id: 'motors',
    name: 'Motors',
    tagline: 'Cars, Boats & Motorcycles',
    icon: 'directions_car',
    subcategories: [
      'Cars',
      'Boats & Marine',
      'Motorcycles',
      'Parts & Accessories',
    ],
  },
  {
    id: 'tech',
    name: 'Tech',
    tagline: 'Laptops, Cameras, Drones & Audio',
    icon: 'devices',
    subcategories: [
      'Phones & Tablets',
      'Computers & Laptops',
      'Cameras & Drones',
      'Audio & Headphones',
      'Gaming',
    ],
  },
  {
    id: 'clearout',
    name: 'Clearout',
    tagline: 'Deadstock, Upcycling & Pallets',
    icon: 'delete_sweep',
    subcategories: [
      'Store Deadstock & Surplus',
      'Textile Waste & Upcycling',
      'Bulk Bundles & Mystery Lots',
      'The Salvage Yard',
    ],
  },
];

export default function BuyerHome({
  streams,
  inventory = [],
  timedAuctions = [],
  onRouteToCheckout,
  onSelectStream,
  showToast,
  onNavigateStorefront,
  onNavigateTimedAuctions,
  onBecomeSeller,
  onOpenScanner,
  onOpenCreativesView,
  onNavigate,
  initialMacroCategory,
  onClearInitialMacroCategory,
  onOpenRateBlaka,
}: BuyerHomeProps) {
  // Category & Subcategory filter states - default to 'All Drops' per user directive
  const [selectedCategory, setSelectedCategory] = useState<string>('All Drops');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('All');

  useEffect(() => {
    if (!initialMacroCategory) return;
    if (initialMacroCategory === 'all') {
      setSelectedCategory('All Drops');
      setSelectedSubcategory('All');
    } else {
      const matched = CATEGORY_DEFINITIONS.find(
        (c) => c.id.toLowerCase() === initialMacroCategory.toLowerCase()
      );
      if (matched) {
        setSelectedCategory(matched.name);
        setSelectedSubcategory('All');
      }
    }
    onClearInitialMacroCategory?.();
  }, [initialMacroCategory, onClearInitialMacroCategory]);
  
  // Buyer Filter States requested by user:
  // 1. Format: All, Live Auctions (bidding), Timed Auctions, Items for Sale (No Auction)
  const [selectedFormat, setSelectedFormat] = useState<'all' | 'live_auctions' | 'timed_auctions' | 'buy_now'>('all');
  // 2. Date Filter: All Dates, Today, Tomorrow, This Week, or Custom Date
  const [selectedDateFilter, setSelectedDateFilter] = useState<'all' | 'today' | 'tomorrow' | 'this_week' | 'custom'>('all');
  const [customDate, setCustomDate] = useState<string>('');
  // 3. Time Filter: All Times, Morning (08:00 - 12:00), Afternoon (12:00 - 17:00), Evening Prime (17:00 - 22:00), Late Night
  const [selectedTimeFilter, setSelectedTimeFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening' | 'late_night'>('all');
  const [showMoreFilters, setShowMoreFilters] = useState<boolean>(false);

  const [alertSubscribedStreamIds, setAlertSubscribedStreamIds] = useState<Record<string, boolean>>({});
  const [followedCreators, setFollowedCreators] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('shop4x_following_creators_v1');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const formatCountdownTimer = (targetIso?: string): string | null => {
    if (!targetIso) return null;
    const targetMs = new Date(targetIso).getTime();
    if (Number.isNaN(targetMs)) return null;
    const diffMs = targetMs - nowMs;
    if (diffMs <= 0) return null;
    const totalSec = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    if (days > 0) return `${days}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
    return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  };

  const formatAtHandle = (val: string) => (val.startsWith('@') ? val : `@${val}`);

  const handleToggleFollow = (creatorHandle: string) => {
    const cleanHandle = formatAtHandle(creatorHandle);
    const isNowFollowing = !followedCreators[cleanHandle];
    const updated = { ...followedCreators, [cleanHandle]: isNowFollowing };
    setFollowedCreators(updated);
    try {
      localStorage.setItem('shop4x_following_creators_v1', JSON.stringify(updated));
    } catch (e) {}
    showToast(
      isNowFollowing ? `Following ${cleanHandle}! You will receive live auction alerts.` : `Unfollowed ${cleanHandle}`,
      isNowFollowing ? 'person_add' : 'person_remove'
    );
  };

  const handleToggleAlert = (streamId: string, creatorHandle: string) => {
    const cleanHandle = formatAtHandle(creatorHandle);
    const isSubscribed = !alertSubscribedStreamIds[streamId];
    setAlertSubscribedStreamIds((prev) => ({ ...prev, [streamId]: isSubscribed }));
    showToast(
      isSubscribed
        ? `🔔 Live Alert Set! You will be notified the moment ${cleanHandle} goes live.`
        : `Alert removed for ${cleanHandle}'s upcoming drop.`,
      isSubscribed ? 'notifications_active' : 'notifications_off'
    );
  };

  // Active category definition
  const activeCategoryDef = CATEGORY_DEFINITIONS.find(
    (c) => c.name.toLowerCase() === selectedCategory.toLowerCase()
  );

  const handleSelectCategory = (catName: string) => {
    setSelectedCategory(catName);
    setSelectedSubcategory('All');
    showToast(`Viewing ${catName}`, 'category');
  };

  const handleSelectSubcategory = (subcat: string) => {
    setSelectedSubcategory(subcat);
    showToast(`Filtering: ${subcat}`, 'filter_list');
  };

  const handleResetFilters = () => {
    setSelectedCategory('All Drops');
    setSelectedSubcategory('All');
    setSelectedFormat('all');
    setSelectedDateFilter('all');
    setSelectedTimeFilter('all');
    setCustomDate('');
  };

  // Helper date computations for scheduled feeds
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const determineTimeSlot = (timeStr: string): 'morning' | 'afternoon' | 'evening' | 'late_night' => {
    const hour = parseInt(timeStr.split(':')[0], 10);
    if (isNaN(hour)) return 'afternoon';
    if (hour >= 8 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 22) return 'evening';
    return 'late_night';
  };

  // 1. UNIFIED CURATED FEED ITEMS — SINGLE SOURCE OF TRUTH (ZERO DUPLICATION)
  // Every item appears ONCE: Buy Now sales are ONLY Buy Now; Live/Timed Auctions are ONLY Auctions.
  const seenItemIds = new Set<string>();
  const parseDateMeta = (iso?: string) => {
    if (!iso) {
      return {
        dateStr: todayStr,
        timeStr: '00:00',
        isToday: true,
        isTomorrow: false,
        isFuture: false,
        display: '',
      };
    }
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) {
      return {
        dateStr: todayStr,
        timeStr: '00:00',
        isToday: true,
        isTomorrow: false,
        isFuture: false,
        display: '',
      };
    }
    const pad = (n: number) => String(n).padStart(2, '0');
    const dateStr = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
    const timeStr = `${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
    return {
      dateStr,
      timeStr,
      isToday: dateStr === todayStr,
      isTomorrow: dateStr === tomorrowStr,
      isFuture: dt.getTime() > nowMs,
      display: dt.toLocaleString('en-ZA', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  };

  // A. Scheduled & Active Live Streams
  const streamFeedItems: CuratedFeedItem[] = [];
  for (const stream of streams) {
    const primaryItemId = stream.currentItem?.id;
    // Skip legacy auto-generated duplicate streams if their primary item is already tracked
    if (primaryItemId && seenItemIds.has(primaryItemId)) continue;
    if (primaryItemId) seenItemIds.add(primaryItemId);
    for (const inv of stream.inventory || []) {
      if (inv?.id) seenItemIds.add(inv.id);
    }

    const rawScheduledAt =
      stream.scheduledAt ||
      stream.inventory?.[0]?.scheduledAt ||
      (stream.inventory?.[0]?.scheduledDate && stream.inventory?.[0]?.scheduledTime
        ? new Date(`${stream.inventory[0].scheduledDate}T${stream.inventory[0].scheduledTime}`).toISOString()
        : undefined);
    const meta = parseDateMeta(rawScheduledAt);
    const isBuyNow = stream.currentItem?.listingType === 'sell-only';
    const isLive = isBuyNow ? false : meta.isFuture ? false : stream.isLive !== false;

    streamFeedItems.push({
      id: `stream_${stream.id}`,
      sourceType: isBuyNow && stream.inventory?.[0] ? 'inventory_item' : 'live_stream',
      format: isBuyNow ? 'buy_now' : 'live_auction',
      title: stream.currentItem?.title || stream.streamTitle || stream.title || 'Live Show',
      creatorName: stream.creatorName,
      creatorAvatar: stream.creatorAvatar,
      creatorHandle: stream.creatorHandle || `@${stream.creatorName.toLowerCase().replace(/\s+/g, '_')}`,
      followersCount: stream.followersCount || 0,
      category: stream.category,
      subcategory: stream.subcategory || stream.category,
      macroCategory: stream.macroCategory,
      thumbnailUrl: stream.thumbnailUrl || stream.currentItem?.imageUrl || '',
      priceOrCurrentBidZAR:
        stream.currentItem?.currentBid ||
        stream.currentItem?.startingBid ||
        stream.currentItem?.price ||
        0,
      isLive,
      viewerCount: stream.viewerCount || 0,
      bidsCount: undefined,
      scheduledDate: meta.dateStr,
      scheduledTime: meta.timeStr,
      scheduledAt: rawScheduledAt,
      scheduleDisplay: isLive
        ? 'LIVE NOW'
        : isBuyNow
        ? 'BUY NOW'
        : meta.display || stream.startsInFormatted || 'Scheduled Show',
      isToday: isLive || meta.isToday,
      isTomorrow: !isLive && meta.isTomorrow,
      isThisWeek: true,
      timeSlot: determineTimeSlot(meta.timeStr === '00:00' ? '14:00' : meta.timeStr),
      rawStream: stream,
      rawInventoryItem: stream.inventory?.[0],
    });
  }

  // B. Timed Auctions (only if NOT already represented in a stream)
  const timedFeedItems: CuratedFeedItem[] = [];
  for (const auction of timedAuctions) {
    if (auction.isSold || auction.isEnded || seenItemIds.has(auction.id)) continue;
    seenItemIds.add(auction.id);
    const meta = parseDateMeta(auction.endTime);

    timedFeedItems.push({
      id: `timed_${auction.id}`,
      sourceType: 'timed_auction',
      format: 'timed_auction',
      title: auction.title,
      creatorName: auction.sellerName,
      creatorAvatar: auction.sellerAvatar,
      creatorHandle: auction.sellerHandle,
      followersCount: 0,
      category: auction.category,
      subcategory: auction.subcategory,
      macroCategory: auction.macroCategory,
      thumbnailUrl: auction.imageUrl,
      priceOrCurrentBidZAR: auction.currentBidZAR || auction.startingBidZAR,
      isLive: false,
      viewerCount: 0,
      bidsCount: auction.bidsCount,
      scheduledDate: meta.dateStr,
      scheduledTime: meta.timeStr,
      scheduledAt: auction.endTime,
      scheduleDisplay: auction.timeLeftFormatted || meta.display || 'Timed Auction',
      isToday: meta.isToday,
      isTomorrow: meta.isTomorrow,
      isThisWeek: true,
      timeSlot: determineTimeSlot(meta.timeStr === '00:00' ? '15:00' : meta.timeStr),
      rawTimedAuction: auction,
    });
  }

  // C. Direct Inventory Listings (Buy Now sales & unattached Auction lots — strictly deduplicated!)
  const inventoryFeedItems: CuratedFeedItem[] = [];
  for (const item of inventory) {
    if (item.isSold || seenItemIds.has(item.id)) continue;
    seenItemIds.add(item.id);

    const isAuctionItem = item.listingType === 'auction' || Boolean(item.isTimedAuction);
    const rawScheduledAt =
      item.scheduledAt ||
      (item.scheduledDate && item.scheduledTime
        ? new Date(`${item.scheduledDate}T${item.scheduledTime}`).toISOString()
        : undefined) ||
      item.timedAuctionEnd;
    const meta = parseDateMeta(rawScheduledAt);
    const handle = formatAtHandle(item.sellerHandle || '@member');

    inventoryFeedItems.push({
      id: `inv_${item.id}`,
      sourceType: 'inventory_item',
      format: isAuctionItem ? 'live_auction' : 'buy_now',
      title: item.title,
      creatorName: handle.replace(/^@/, ''),
      creatorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
      creatorHandle: handle,
      followersCount: 0,
      category: item.category,
      subcategory: item.subcategory || item.category,
      macroCategory: item.macroCategory,
      thumbnailUrl: item.imageUrl,
      priceOrCurrentBidZAR: isAuctionItem ? item.startingBidZAR || item.price : item.price,
      isLive: false,
      viewerCount: 0,
      bidsCount: undefined,
      scheduledDate: meta.dateStr,
      scheduledTime: meta.timeStr,
      scheduledAt: rawScheduledAt,
      scheduleDisplay: isAuctionItem
        ? meta.display || 'Upcoming Auction'
        : 'Available Now',
      isToday: meta.isToday,
      isTomorrow: meta.isTomorrow,
      isThisWeek: true,
      timeSlot: determineTimeSlot(meta.timeStr === '00:00' ? '14:00' : meta.timeStr),
      rawInventoryItem: item,
    });
  }

  const allCuratedItems: CuratedFeedItem[] = [
    ...streamFeedItems,
    ...timedFeedItems,
    ...inventoryFeedItems,
  ];

  // Filter curated items according to category, subcategory, format, date, and time
  const filteredCuratedItems = allCuratedItems.filter((item) => {
    // 1. Category filter
    if (selectedCategory !== 'All Drops' && selectedCategory !== 'All') {
      const catLower = selectedCategory.toLowerCase();
      const matchesCat = Boolean(
        item.category.toLowerCase().includes(catLower) ||
        (item.subcategory && item.subcategory.toLowerCase().includes(catLower)) ||
        (item.macroCategory && (
          (catLower.includes('collactable') && item.macroCategory === 'vault') ||
          (catLower.includes('creative') && item.macroCategory === 'spark') ||
          (catLower.includes('market') && item.macroCategory === 'market_live') ||
          (catLower.includes('motor') && item.macroCategory === 'motors') ||
          (catLower.includes('tech') && item.macroCategory === 'tech') ||
          (catLower.includes('clearout') && item.macroCategory === 'clearout')
        ))
      );
      if (!matchesCat) return false;
    }

    // 2. Subcategory filter
    if (selectedSubcategory && selectedSubcategory !== 'All' && !selectedSubcategory.startsWith('All ')) {
      const subcatLower = selectedSubcategory.toLowerCase();
      const matchesSubcat = Boolean(
        (item.subcategory && item.subcategory.toLowerCase().includes(subcatLower)) ||
        item.category.toLowerCase().includes(subcatLower) ||
        item.title.toLowerCase().includes(subcatLower)
      );
      if (!matchesSubcat) return false;
    }

    // 3. Selling format filter (All, Live Auctions, Timed Auctions, Items for Sale)
    if (selectedFormat !== 'all') {
      if (selectedFormat === 'live_auctions' && item.format !== 'live_auction') return false;
      if (selectedFormat === 'timed_auctions' && item.format !== 'timed_auction') return false;
      if (selectedFormat === 'buy_now' && item.format !== 'buy_now') return false;
    }

    // 4. Date filter (All Dates, Today, Tomorrow, This Week, or Custom Date)
    if (selectedDateFilter === 'today' && !item.isToday) return false;
    if (selectedDateFilter === 'tomorrow' && !item.isTomorrow) return false;
    if (selectedDateFilter === 'this_week' && !item.isThisWeek) return false;
    if (selectedDateFilter === 'custom' && customDate && item.scheduledDate !== customDate) return false;

    // 5. Time of day filter (Morning, Afternoon, Evening Prime, Late Night)
    if (selectedTimeFilter !== 'all') {
      if (item.timeSlot !== selectedTimeFilter) return false;
    }

    return true;
  });

  // SORTING ALGORITHM (Per user prompt requirements):
  // 1. Shows that are already live must be prioritized at the top, sorted by viewer count descending (most views first)
  // 2. Shows scheduled for today must be at the top of the upcoming list, sorted by scheduled time
  // 3. Chronological order for subsequent scheduled shows
  const sortedCuratedItems = [...filteredCuratedItems].sort((a, b) => {
    // Tier 1: Shows that are ALREADY LIVE
    if (a.isLive && !b.isLive) return -1;
    if (!a.isLive && b.isLive) return 1;
    if (a.isLive && b.isLive) {
      return (b.viewerCount || 0) - (a.viewerCount || 0); // highest views prioritized!
    }

    // Tier 2: Shows scheduled for TODAY
    if (a.isToday && !b.isToday) return -1;
    if (!a.isToday && b.isToday) return 1;
    if (a.isToday && b.isToday) {
      return a.scheduledTime.localeCompare(b.scheduledTime);
    }

    // Tier 3: Subsequent scheduled shows (chronological order)
    const dateDiff = a.scheduledDate.localeCompare(b.scheduledDate);
    if (dateDiff !== 0) return dateDiff;
    return a.scheduledTime.localeCompare(b.scheduledTime);
  });

  return (
    <div className="bg-white text-black min-h-full flex flex-col p-3 sm:p-6 pb-24 antialiased selection:bg-black selection:text-white">
      {/* Main Container */}
      <div className="max-w-7xl mx-auto w-full flex flex-col gap-5">
        
        {/* ========================================================= */}
        {/* 1. TOP MAIN CATEGORIES ROW (Starts under the Blaka logo) */}
        {/* ========================================================= */}
        <div className="flex items-center justify-between pb-1 border-b border-neutral-100">
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none w-full py-1">
            <button
              onClick={() => handleSelectCategory('All Drops')}
              className={`px-4 py-2 rounded-full text-xs font-black transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 shadow-2xs ${
                selectedCategory === 'All Drops'
                  ? 'bg-black text-white shadow-xs'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">apps</span>
              <span>All Drops</span>
            </button>

            {CATEGORY_DEFINITIONS.map((cat) => {
              const isSelected = selectedCategory.toLowerCase() === cat.name.toLowerCase();
              return (
                <button
                  key={cat.id}
                  onClick={() => handleSelectCategory(cat.name)}
                  className={`px-4 py-2 rounded-full text-xs font-black transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 shadow-2xs ${
                    isSelected
                      ? 'bg-black text-white shadow-xs'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]">{cat.icon}</span>
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ========================================================= */}
        {/* 2. TWO-COLUMN LAYOUT: Subcategories on LEFT, Feed on RIGHT */}
        {/* ========================================================= */}
        <div className="w-full flex flex-col lg:flex-row gap-6 items-start">
          
          {/* ========================================================= */}
          {/* LEFT SIDEBAR: SUBCATEGORY WIDGET (IN LIST FORM) */}
          {/* Replaces the old widgets with dynamic subcategories list */}
          {/* ========================================================= */}
          <aside className="w-full lg:w-60 xl:w-64 shrink-0 flex flex-col gap-3 sticky top-2 select-none">
            
            {/* Desktop Vertical Subcategory List */}
            <div className="hidden lg:flex flex-col bg-neutral-50/90 rounded-2xl border border-neutral-200 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                <div className="flex items-center gap-1.5 text-neutral-900">
                  <Zap className="w-3.5 h-3.5 text-[#14532D]" />
                  <span className="text-[11px] font-black uppercase tracking-wider">
                    {selectedCategory === 'All Drops' ? 'All Subcategories' : `${selectedCategory} Filters`}
                  </span>
                </div>
                {selectedSubcategory !== 'All' && (
                  <button
                    onClick={() => handleSelectSubcategory('All')}
                    className="text-[10px] text-neutral-500 hover:text-black font-bold underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* List of Subcategories in Vertical Form */}
              <div className="flex flex-col gap-1 w-full max-h-[calc(100vh-250px)] overflow-y-auto pr-0.5">
                {selectedCategory === 'All Drops' ? (
                  /* If "All Drops" is selected: show ALL subcategories grouped or in a complete list */
                  <div className="space-y-3">
                    <button
                      onClick={() => handleSelectSubcategory('All')}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-between ${
                        selectedSubcategory === 'All'
                          ? 'bg-black text-white shadow-xs'
                          : 'bg-white text-neutral-800 hover:bg-neutral-200/80 border border-neutral-200'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[15px]">apps</span>
                        <span>All Drops</span>
                      </span>
                      {selectedSubcategory === 'All' && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      )}
                    </button>

                    {CATEGORY_DEFINITIONS.map((cat) => (
                      <div key={cat.id} className="pt-1 space-y-1">
                        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-neutral-500 px-1">
                          <span className="material-symbols-outlined text-[13px]">{cat.icon}</span>
                          <span>{cat.name}</span>
                        </div>
                        {cat.subcategories.map((subcat) => {
                          const isSubSelected = selectedSubcategory === subcat;
                          return (
                            <button
                              key={subcat}
                              onClick={() => handleSelectSubcategory(subcat)}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-between ${
                                isSubSelected
                                  ? 'bg-black text-white font-bold shadow-xs'
                                  : 'text-neutral-700 hover:bg-neutral-200/70 hover:text-black'
                              }`}
                            >
                              <span className="truncate pr-1">{subcat}</span>
                              {isSubSelected && (
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                ) : activeCategoryDef ? (
                  /* When a specific category is selected */
                  <div className="space-y-1">
                    {/* "All [Category]" Top Item */}
                    <button
                      onClick={() => handleSelectSubcategory('All')}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-between ${
                        selectedSubcategory === 'All'
                          ? 'bg-black text-white shadow-xs'
                          : 'bg-white text-neutral-800 hover:bg-neutral-200/80 border border-neutral-200'
                      }`}
                    >
                      <span>All {activeCategoryDef.name}</span>
                      {selectedSubcategory === 'All' && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      )}
                    </button>

                    {/* Each Subcategory in a vertical list */}
                    {activeCategoryDef.subcategories.map((subcat) => {
                      const isSubSelected = selectedSubcategory === subcat;
                      return (
                        <button
                          key={subcat}
                          onClick={() => handleSelectSubcategory(subcat)}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center justify-between ${
                            isSubSelected
                              ? 'bg-black text-white font-bold shadow-xs'
                              : 'bg-white/70 text-neutral-700 hover:bg-neutral-200/70 hover:text-black border border-neutral-200/60'
                          }`}
                        >
                          <span className="truncate pr-1">{subcat}</span>
                          {isSubSelected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>

              {/* Standard Medium Rectangle Become a Seller Banner below Subcategories on Desktop */}
              {onBecomeSeller && (
                <div className="hidden lg:block mt-4">
                  <BecomeSellerBanner
                    variant="sidebar"
                    onBecomeSeller={onBecomeSeller}
                  />
                </div>
              )}
            </div>

            {/* Mobile/Tablet Horizontal Subcategories Bar (Cross-Platform) */}
            <div className="lg:hidden w-full flex items-center gap-1.5 overflow-x-auto scrollbar-none py-1.5 px-2 bg-neutral-50/90 rounded-2xl border border-neutral-200">
              <span className="text-[10px] font-black uppercase tracking-wider text-neutral-500 pl-1 shrink-0 flex items-center gap-1">
                <Zap className="w-3 h-3 text-[#14532D]" />
                <span>FILTER:</span>
              </span>
              <button
                onClick={() => handleSelectSubcategory('All')}
                className={`px-3 py-1.5 rounded-full text-[11px] font-black transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedSubcategory === 'All'
                    ? 'bg-black text-white shadow-xs'
                    : 'bg-white text-neutral-700 hover:bg-neutral-200 border border-neutral-200'
                }`}
              >
                {selectedCategory === 'All Drops' ? 'All' : `All ${selectedCategory}`}
              </button>
              {(selectedCategory === 'All Drops'
                ? CATEGORY_DEFINITIONS.flatMap((c) => c.subcategories)
                : (activeCategoryDef?.subcategories || [])
              ).map((subcat) => {
                const isSelected = selectedSubcategory === subcat;
                return (
                  <button
                    key={subcat}
                    onClick={() => handleSelectSubcategory(subcat)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-black transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1 ${
                      isSelected
                        ? 'bg-black text-white shadow-xs'
                        : 'bg-white text-neutral-700 hover:bg-neutral-200 border border-neutral-200'
                    }`}
                  >
                    <span>{subcat}</span>
                    {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* ========================================================= */}
          {/* MAIN FEED AREA (ON THE RIGHT SIDE) */}
          {/* ========================================================= */}
          <div className="flex-1 space-y-4 min-w-0 w-full">

          {/* ========================================================= */}
          {/* CURATED LIVE ITEMS (Includes Timed Auctions, Filters & Time Sorting) */}
          {/* ========================================================= */}
          <div className="pt-2 space-y-4">
            {/* Curated Header & Live Counters */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-black uppercase tracking-wider text-black">
                  Curated Live Items &amp; Drops
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-neutral-500 font-extrabold uppercase tabular-nums">
                  {sortedCuratedItems.length} Shows &amp; Timed Drops
                </span>
                {(selectedFormat !== 'all' || selectedDateFilter !== 'all' || selectedTimeFilter !== 'all' || customDate) && (
                  <button
                    onClick={handleResetFilters}
                    className="text-[10px] font-black text-[#14532D] hover:underline cursor-pointer"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            </div>

            {/* ========================================================= */}
            {/* BUYER FILTERS: Format + Toggleable Date & Time Filters    */}
            {/* ========================================================= */}
            <div className="bg-neutral-50/90 rounded-2xl border border-neutral-200 p-3 sm:p-4 space-y-3">
              {/* Filter Row 1: Selling Format + More Filter Toggle */}
              <div
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 ${
                  showMoreFilters ? 'pb-2.5 border-b border-neutral-200' : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-start gap-2 sm:gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase text-neutral-800 shrink-0">
                    <Filter className="w-3.5 h-3.5 text-[#14532D]" />
                    <span>Selling Format:</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 py-0.5">
                    {[
                      { id: 'all', label: 'All Items' },
                      { id: 'live_auctions', label: 'Live Auctions' },
                      { id: 'timed_auctions', label: 'Timed Auctions' },
                      { id: 'buy_now', label: 'Items for Sale (No Auction)' },
                    ].map((fmt) => (
                      <button
                        key={fmt.id}
                        onClick={() => setSelectedFormat(fmt.id as any)}
                        className={`h-8 px-3.5 rounded-full text-xs font-black transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                          selectedFormat === fmt.id
                            ? 'bg-black text-white shadow-xs'
                            : 'bg-white text-neutral-700 hover:bg-neutral-200 border border-neutral-200'
                        }`}
                      >
                        {fmt.id === 'live_auctions' && (
                          <span className="w-2 h-2 rounded-full bg-[#14532D] shrink-0" />
                        )}
                        <span>{fmt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Filter Icon + "More filter" Toggle Button */}
                <button
                  type="button"
                  onClick={() => setShowMoreFilters((prev) => !prev)}
                  className={`h-8 px-3.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 border ${
                    showMoreFilters || selectedDateFilter !== 'all' || selectedTimeFilter !== 'all' || customDate
                      ? 'bg-[#0D0F14] text-white border-[#0D0F14]'
                      : 'bg-white text-neutral-700 hover:bg-neutral-100 border-neutral-300'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>More filter</span>
                </button>
              </div>

              {/* Filter Row 2: Date & Time of Day (Populated/Hidden via More Filter toggle) */}
              {showMoreFilters && (
                <div className="flex flex-col xl:flex-row xl:items-center justify-start gap-2.5 xl:gap-5 animate-fadeIn">
                  {/* Date Filter */}
                  <div className="flex flex-wrap items-center gap-1.5 py-0.5">
                    <span className="text-[11px] font-black uppercase text-neutral-500 shrink-0 flex items-center gap-1 mr-1">
                      <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                      <span>Date:</span>
                    </span>
                    {[
                      { id: 'all', label: 'All Dates' },
                      { id: 'today', label: 'Today' },
                      { id: 'tomorrow', label: 'Tomorrow' },
                      { id: 'this_week', label: 'This Week' },
                    ].map((d) => (
                      <button
                        key={d.id}
                        onClick={() => setSelectedDateFilter(d.id as any)}
                        className={`h-7 px-3 rounded-full text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                          selectedDateFilter === d.id
                            ? 'bg-black text-white'
                            : 'bg-white text-neutral-600 hover:bg-neutral-200 border border-neutral-200'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                    <input
                      type="date"
                      value={customDate}
                      onChange={(e) => {
                        setCustomDate(e.target.value);
                        if (e.target.value) setSelectedDateFilter('custom');
                      }}
                      className="h-7 min-w-[132px] shrink-0 px-2.5 rounded-full text-[11px] font-semibold bg-white border border-neutral-200 text-neutral-800 outline-none cursor-pointer"
                      title="Select specific date"
                    />
                  </div>

                  {/* Time of Day Filter */}
                  <div className="flex flex-wrap items-center gap-1.5 py-0.5">
                    <span className="text-[11px] font-black uppercase text-neutral-500 shrink-0 flex items-center gap-1 mr-1">
                      <Clock className="w-3.5 h-3.5 text-neutral-400" />
                      <span>Time:</span>
                    </span>
                    {[
                      { id: 'all', label: 'All Times' },
                      { id: 'morning', label: 'Morning (08:00 - 12:00)' },
                      { id: 'afternoon', label: 'Afternoon (12:00 - 17:00)' },
                      { id: 'evening', label: 'Evening Prime (17:00 - 22:00)' },
                      { id: 'late_night', label: 'Late Night' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setSelectedTimeFilter(t.id as any)}
                        className={`h-7 px-3 rounded-full text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                          selectedTimeFilter === t.id
                            ? 'bg-black text-white'
                            : 'bg-white text-neutral-600 hover:bg-neutral-200 border border-neutral-200'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Curated Grid Display */}
            {sortedCuratedItems.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-3xl border border-neutral-200 text-neutral-400 space-y-3">
                <span className="material-symbols-outlined text-[36px] text-black mb-1 block">
                  calendar_month
                </span>
                <p className="text-sm font-bold text-black">
                  No drops or timed auctions matching your selected date and time filters.
                </p>
                <p className="text-xs text-neutral-500">
                  Try clearing the filters or selecting another date or category.
                </p>
                <button
                  onClick={handleResetFilters}
                  className="px-4 py-2 bg-black text-white rounded-full text-xs font-bold cursor-pointer hover:bg-neutral-800 transition-colors"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              /* Grid of Curated Items (Shows live first prioritized by views, then today scheduled by time) */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
                {sortedCuratedItems.map((item) => {
                  const isLive = item.isLive;
                  const isSubscribed = Boolean(alertSubscribedStreamIds[item.id]);
                  const normalizedCreatorHandle = formatAtHandle(item.creatorHandle || item.creatorName);
                  const isFollowingCreator = Boolean(followedCreators[normalizedCreatorHandle]);

                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (item.sourceType === 'live_stream' && item.rawStream) {
                          onSelectStream(item.rawStream);
                        } else if (item.sourceType === 'timed_auction') {
                          if (onNavigateTimedAuctions) onNavigateTimedAuctions();
                          else showToast(`Opening Timed Drop: ${item.title}`, 'schedule');
                        } else if (
                          item.format === 'buy_now' &&
                          item.rawInventoryItem &&
                          onRouteToCheckout
                        ) {
                          onRouteToCheckout({
                            itemId: item.rawInventoryItem.id,
                            title: item.title,
                            price: item.priceOrCurrentBidZAR,
                            sellerName: normalizedCreatorHandle,
                            sellerHandle: normalizedCreatorHandle,
                            imageUrl: item.thumbnailUrl,
                            isDigital: item.rawInventoryItem.type === 'Digital',
                          });
                        } else if (item.rawStream) {
                          onSelectStream(item.rawStream);
                        } else {
                          handleToggleAlert(item.id, normalizedCreatorHandle);
                        }
                      }}
                      className="group relative aspect-[3/4] w-full rounded-3xl overflow-hidden bg-[#0c0e14] border border-neutral-800 hover:border-neutral-500 shadow-xl cursor-pointer transition-all duration-300 hover:scale-[1.015]"
                    >
                      {/* Full Cover Item / Stream Thumbnail */}
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 filter contrast-105"
                      />

                      {/* Gradient Overlay for Text Legibility */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/45" />

                      {/* Top Bar: Subcategory Tag + Live / Timed / Upcoming Status */}
                      <div className="absolute top-3.5 inset-x-3.5 flex items-center justify-between z-10 gap-1.5">
                        <span className="px-2.5 py-1 rounded-full bg-black/80 backdrop-blur-md text-white text-[10px] font-bold tracking-wider uppercase border border-white/10 truncate max-w-[130px]">
                          {item.subcategory || item.category}
                        </span>

                        {isLive ? (
                          <span className="px-2.5 py-1 rounded-full bg-[#14532D] text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-lg shrink-0">
                            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                            <span>views • {item.viewerCount.toLocaleString()}</span>
                          </span>
                        ) : item.format === 'timed_auction' ? (
                          <span className="px-2.5 py-1 rounded-full bg-amber-500 text-black text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-lg shrink-0">
                            <Clock className="w-3 h-3 text-black" />
                            <span>TIMED DROP</span>
                          </span>
                        ) : item.format === 'buy_now' ? (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-lg shrink-0">
                            <Tag className="w-3 h-3 text-white" />
                            <span>BUY NOW</span>
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-indigo-600/95 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-lg shrink-0">
                            <Clock className="w-3 h-3 text-white" />
                            <span>UPCOMING</span>
                          </span>
                        )}
                      </div>

                      {/* Lot Title (Clean 2nd line without LIVE AUCTION tag) */}
                      <div className="absolute top-12 inset-x-3.5 z-10 space-y-1">
                        <div className="bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 text-white flex items-center justify-between">
                          <h4 className="text-xs font-bold truncate">
                            {item.title}
                          </h4>
                          {item.format === 'timed_auction' && (
                            <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded shrink-0 ml-2 bg-amber-500/20 text-amber-300">
                              Timed Drop
                            </span>
                          )}
                          {item.format === 'buy_now' && (
                            <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded shrink-0 ml-2 bg-emerald-500/20 text-emerald-400">
                              Fixed Price
                            </span>
                          )}
                        </div>

                        {(() => {
                          const countdownStr = formatCountdownTimer(item.scheduledAt);
                          if (countdownStr) {
                            return (
                              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#14532D]/95 border border-[#7CE84E]/40 backdrop-blur-xs text-[10px] font-mono font-black text-white w-fit shadow-md">
                                <Clock className="w-3 h-3 text-[#7CE84E]" />
                                <span>
                                  {item.format === 'timed_auction' ? 'Ends in' : 'Starts in'} {countdownStr}
                                </span>
                              </div>
                            );
                          }
                          if (!isLive && item.scheduleDisplay && item.scheduleDisplay !== 'LIVE NOW' && item.scheduleDisplay !== 'BUY NOW' && item.scheduleDisplay !== 'Available Now') {
                            return (
                              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-xs text-[10px] font-bold text-neutral-300 w-fit">
                                <Calendar className="w-3 h-3 text-neutral-400" />
                                <span>{item.scheduleDisplay}</span>
                              </div>
                            );
                          }
                          return null;
                        })()}
                      </div>

                      {/* Center Action Button (Hover or Touch) */}
                      <div className="absolute inset-x-3.5 top-1/2 -translate-y-1/2 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        {isLive ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (item.rawStream) onSelectStream(item.rawStream);
                            }}
                            className="w-full h-10 px-4 rounded-2xl bg-[#14532D] hover:bg-[#0A0A0A] text-white font-black text-xs uppercase tracking-wider shadow-2xl flex items-center justify-center gap-2 transition-all cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px]">videocam</span>
                            <span>Join Live Stream</span>
                          </button>
                        ) : item.format === 'timed_auction' ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onNavigateTimedAuctions) onNavigateTimedAuctions();
                            }}
                            className="w-full h-10 px-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs uppercase tracking-wider shadow-2xl flex items-center justify-center gap-2 transition-all cursor-pointer"
                          >
                            <Gavel className="w-4 h-4 text-black" />
                            <span>Bid in Timed Auction</span>
                          </button>
                        ) : item.format === 'buy_now' ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onRouteToCheckout && item.rawInventoryItem) {
                                onRouteToCheckout({
                                  itemId: item.rawInventoryItem.id,
                                  title: item.title,
                                  price: item.priceOrCurrentBidZAR,
                                  sellerName: normalizedCreatorHandle,
                                  sellerHandle: normalizedCreatorHandle,
                                  imageUrl: item.thumbnailUrl,
                                  isDigital: item.rawInventoryItem.type === 'Digital',
                                });
                              }
                            }}
                            className="w-full h-10 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider shadow-2xl flex items-center justify-center gap-2 transition-all cursor-pointer"
                          >
                            <ShieldCheck className="w-4 h-4 text-white" />
                            <span>Buy Now (Escrow)</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleAlert(item.id, normalizedCreatorHandle);
                            }}
                            className={`w-full h-10 px-4 rounded-2xl font-black text-xs uppercase tracking-wider shadow-2xl flex items-center justify-center gap-2 transition-all cursor-pointer ${
                              isSubscribed
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white text-black hover:bg-neutral-200'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              {isSubscribed ? 'check_circle' : 'notifications'}
                            </span>
                            <span>{isSubscribed ? 'Alert Set ✓' : 'Get Alerts When Live'}</span>
                          </button>
                        )}
                      </div>

                      {/* Bottom Floating Capsules Bar */}
                      <div className="absolute bottom-3.5 inset-x-3.5 flex items-center justify-between z-10 gap-2">
                        {/* Bottom-Left Capsule: Creator Avatar, Handle & Follow */}
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onNavigateStorefront) {
                              onNavigateStorefront(normalizedCreatorHandle.replace(/^@/, ''));
                            }
                          }}
                          className="bg-black/85 backdrop-blur-md px-3 py-1.5 rounded-full flex items-center gap-2 border border-white/10 shadow-lg min-w-0 hover:border-white/30 transition-colors"
                        >
                          <img
                            src={item.creatorAvatar}
                            alt={normalizedCreatorHandle}
                            className="w-7 h-7 rounded-full object-cover border border-white/20 shrink-0"
                          />
                          <div className="min-w-0 flex flex-col justify-center text-left leading-tight pr-1">
                            <span className="text-xs font-black text-white truncate max-w-[100px]">
                              {normalizedCreatorHandle}
                            </span>
                            <span className="text-[10px] text-neutral-400 font-medium truncate">
                              {item.followersCount ? `${(item.followersCount + (isFollowingCreator ? 1 : 0)).toLocaleString()} followers` : '1,200 followers'}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleFollow(normalizedCreatorHandle);
                            }}
                            className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full cursor-pointer transition-all shrink-0 ${
                              isFollowingCreator
                                ? 'bg-neutral-800 text-neutral-300 border border-neutral-700'
                                : 'bg-white text-black hover:bg-neutral-200'
                            }`}
                            title="Follow Creator"
                          >
                            {isFollowingCreator ? '✓' : '+ Follow'}
                          </button>
                        </div>

                        {/* Bottom-Right Capsule: Current Bid / Price */}
                        <div className="bg-black/85 backdrop-blur-md px-3.5 py-2 rounded-full border border-white/10 shadow-lg shrink-0 flex items-center">
                          <span className="font-mono font-black text-white text-xs tracking-tight">
                            R {item.priceOrCurrentBidZAR.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Structured Blaka Footer */}
      <SiteFooter
        onNavigate={onNavigate}
        onSelectCategory={(macroId) => {
          if (macroId === 'all') {
            setSelectedCategory('All Drops');
            setSelectedSubcategory('All');
          } else {
            const matched = CATEGORY_DEFINITIONS.find(
              (c) => c.id.toLowerCase() === macroId.toLowerCase()
            );
            if (matched) {
              setSelectedCategory(matched.name);
              setSelectedSubcategory('All');
            }
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenCreatives={onOpenCreativesView}
        onBecomeSeller={onBecomeSeller}
        onOpenScanner={onOpenScanner}
        onOpenRateBlaka={onOpenRateBlaka}
      />
    </div>
  </div>
  );
}
