import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  InventoryItem,
  LiveStream,
  CurrentUser,
  StorefrontConfig,
  StorefrontCollectionTag,
} from '../types';
import {
  STOREFRONT_COLLECTION_OPTIONS,
  getStorefrontFontClasses,
  getItemsForCollection,
  normalizeStorefrontConfig,
} from '../services/storefrontTemplates';
import {
  fetchPublicStorefrontConfig,
  trackItemAnalyticsEvent,
} from '../services/apiClient';
import {
  ArrowLeft,
  ArrowUpRight,
  Search,
  ShoppingBag,
  Heart,
  Share2,
  SlidersHorizontal,
  X,
  Check,
  Radio,
  Sparkles,
  BarChart3,
  Palette,
  ChevronLeft,
  ChevronRight,
  Truck,
  ShieldCheck,
  RefreshCw,
  Flame,
  Sun,
  Percent,
  Clock,
} from 'lucide-react';

interface StorefrontViewProps {
  sellerId: string;
  currentUser?: CurrentUser;
  currentUserHandle: string;
  inventory: InventoryItem[];
  streams: LiveStream[];
  onBack: () => void;
  onSelectStream: (stream: LiveStream) => void;
  onRouteToCheckout: (item: any) => void;
  onOpenTipModal: (creatorName: string) => void;
  onNavigateInbox?: () => void;
  onOpenCustomizeStorefront?: () => void;
  onOpenItemAnalytics?: (itemId?: string) => void;
  showToast: (msg: string, icon?: string) => void;
  canParticipate?: boolean;
  onRequireVerificationOrAuth?: () => void;
}

type SectionFilter = 'all' | StorefrontCollectionTag;

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6 && clean.length !== 3) return true;
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.56;
}

function getItemScheduledIso(item: InventoryItem): string | null {
  if (item.scheduledAt) return item.scheduledAt;
  if (item.scheduledDate && item.scheduledTime) {
    const dt = new Date(`${item.scheduledDate}T${item.scheduledTime}`);
    if (!Number.isNaN(dt.getTime())) return dt.toISOString();
  }
  if (item.timedAuctionEnd) return item.timedAuctionEnd;
  return null;
}

function formatScheduledCountdown(targetIso: string | null, nowMs: number): string | null {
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
}

export default function StorefrontView({
  sellerId,
  currentUser,
  currentUserHandle,
  inventory,
  streams,
  onBack,
  onSelectStream,
  onRouteToCheckout,
  onOpenCustomizeStorefront,
  onOpenItemAnalytics,
  showToast,
  canParticipate = true,
  onRequireVerificationOrAuth,
}: StorefrontViewProps) {
  const cleanTargetId = (sellerId || '').replace(/^@+/, '').toLowerCase();
  const cleanMyHandle = (currentUserHandle || '').replace(/^@+/, '').toLowerCase();
  const isOwnStorefront = Boolean(
    currentUser?.id &&
      (cleanTargetId === cleanMyHandle ||
        sellerId === currentUser.id ||
        cleanTargetId === currentUser.id.toLowerCase())
  );

  // Remote public storefront config (hydrated from Neon PostgreSQL API)
  const [remoteConfig, setRemoteConfig] = useState<StorefrontConfig | null>(null);
  const [remoteProfile, setRemoteProfile] = useState<{
    name?: string;
    handle?: string;
    avatarUrl?: string;
    bio?: string;
    location?: string;
    rating?: number;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    const lookupKey = sellerId || currentUserHandle || currentUser?.id || '';
    if (!lookupKey) return;
    fetchPublicStorefrontConfig(lookupKey).then((res) => {
      if (!mounted) return;
      if (res.storefrontConfig) setRemoteConfig(res.storefrontConfig);
      if (res.profile) setRemoteProfile(res.profile);
    });
    return () => {
      mounted = false;
    };
  }, [sellerId, currentUserHandle, currentUser?.id]);

  // Seller's live streams & catalog items
  const sellerStreams = useMemo(() => {
    return streams.filter((s) => {
      const h = (s.creatorHandle || '').replace(/^@+/, '').toLowerCase();
      return (
        h === cleanTargetId ||
        s.creatorName.toLowerCase() === cleanTargetId ||
        (isOwnStorefront && h === cleanMyHandle)
      );
    });
  }, [streams, cleanTargetId, isOwnStorefront, cleanMyHandle]);

  const sellerInventory = useMemo<InventoryItem[]>(() => {
    const cleanStoreSlug = (currentUser?.sellerApplication?.storeName || currentUser?.name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const cleanEmailPrefix = (currentUser?.email || '').split('@')[0]?.toLowerCase() || '';

    const matched = inventory.filter((item) => {
      const h = (item.sellerHandle || '').replace(/^@+/, '').toLowerCase();
      if (!h) return isOwnStorefront;
      if (h === cleanTargetId) return true;
      if (
        isOwnStorefront &&
        (h === cleanMyHandle ||
          h === 'member' ||
          h === 'blaka_seller' ||
          (cleanStoreSlug && h === cleanStoreSlug) ||
          (cleanEmailPrefix && h === cleanEmailPrefix))
      ) {
        return true;
      }
      return false;
    });
    // Also include stream-attached items if not already present
    const existingIds = new Set(matched.map((i) => i.id));
    const extras: InventoryItem[] = [];
    for (const st of sellerStreams) {
      for (const inv of st.inventory || []) {
        if (!existingIds.has(inv.id)) {
          existingIds.add(inv.id);
          extras.push(inv);
        }
      }
    }
    const combined = [...matched, ...extras];
    if (combined.length > 0 || isOwnStorefront) {
      return combined;
    }

    // Showcase catalog fallback so public creator storefronts always display verifiable ZAR pieces
    const displayHandle = cleanTargetId ? `@${cleanTargetId}` : '@blaka_seller';
    const isArt = cleanTargetId.includes('zanele') || cleanTargetId.includes('art');
    const isTech = cleanTargetId.includes('kagiso') || cleanTargetId.includes('tech');
    const isMotors = cleanTargetId.includes('thabo') || cleanTargetId.includes('motor');
    return [
      {
        id: `sf-${cleanTargetId || 'seller'}-1`,
        title: isArt
          ? 'Hand-Beaded Statement Pearl Piece'
          : isTech
          ? 'iPhone 15 Pro Max 256GB Titanium (Sealed)'
          : isMotors
          ? 'Brembo Performance Caliper Kit (OEM)'
          : 'Deadstock Vintage Jordan 1 High · UK9',
        description:
          'Authenticated studio piece ready for instant PUDO Smart Locker or Courier Guy dispatch anywhere in South Africa.',
        category: isArt ? 'Art & Jewelry' : isTech ? 'Tech' : isMotors ? 'Motors' : 'Fashion & Kicks',
        type: 'Physical',
        listingType: 'sell-only',
        price: isArt ? 1450 : isTech ? 17500 : isMotors ? 8900 : 3450,
        imageUrl: isArt
          ? 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=800&auto=format&fit=crop&q=80'
          : isTech
          ? 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=80'
          : isMotors
          ? 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800&auto=format&fit=crop&q=80'
          : 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80',
        sellerHandle: displayHandle,
        stockType: 'Bulk',
        quantity: 2,
        collectionTag: 'new_arrivals',
      },
      {
        id: `sf-${cleanTargetId || 'seller'}-2`,
        title: isArt
          ? 'Johannesburg Sculpted Silver Cuff'
          : isTech
          ? 'Titanium Ultra Smartwatch (Boxed)'
          : isMotors
          ? 'Carbon Fiber Helmet Visor Pack'
          : 'Archive Heavyweight Studio Hoodie',
        description:
          'Limited batch drop featured in our Friday live stream. Includes Blaka ZAR Escrow buyer protection.',
        category: isArt ? 'Art & Jewelry' : isTech ? 'Tech' : isMotors ? 'Motors' : 'Fashion & Kicks',
        type: 'Physical',
        listingType: 'sell-only',
        price: isArt ? 1180 : isTech ? 6200 : isMotors ? 2400 : 1290,
        imageUrl: isArt
          ? 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=800&auto=format&fit=crop&q=80'
          : isTech
          ? 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80'
          : isMotors
          ? 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=800&auto=format&fit=crop&q=80'
          : 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format&fit=crop&q=80',
        sellerHandle: displayHandle,
        stockType: 'Bulk',
        quantity: 4,
        collectionTag: 'new_arrivals',
      },
      {
        id: `sf-${cleanTargetId || 'seller'}-3`,
        title: isArt
          ? 'Signed Studio Ceramic Vessel'
          : isTech
          ? 'Studio ANC Over-Ear Headphones'
          : isMotors
          ? 'Track-Spec Kevlar Riding Gloves'
          : 'Vintage Cape Town Archive Cap',
        description:
          'Verified studio inventory available for immediate checkout or upcoming live showcase.',
        category: isArt ? 'Art & Jewelry' : isTech ? 'Tech' : isMotors ? 'Motors' : 'Fashion & Kicks',
        type: 'Physical',
        listingType: 'sell-only',
        price: isArt ? 890 : isTech ? 3850 : isMotors ? 1450 : 620,
        imageUrl: isArt
          ? 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=800&auto=format&fit=crop&q=80'
          : isTech
          ? 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80'
          : isMotors
          ? 'https://images.unsplash.com/photo-1558980664-769d59546b3d?w=800&auto=format&fit=crop&q=80'
          : 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=800&auto=format&fit=crop&q=80',
        sellerHandle: displayHandle,
        stockType: 'Bulk',
        quantity: 3,
        collectionTag: 'best_sellers',
      },
    ];
  }, [
    inventory,
    sellerStreams,
    cleanTargetId,
    isOwnStorefront,
    cleanMyHandle,
    currentUser?.sellerApplication?.storeName,
    currentUser?.name,
    currentUser?.email,
  ]);

  const primaryStream = sellerStreams.find((s) => s.isLive) || sellerStreams[0] || null;

  // Resolve final normalized StorefrontConfig (never falls back to BLAKA branding)
  const config = useMemo<StorefrontConfig>(() => {
    const rawCfg =
      (isOwnStorefront ? currentUser?.storefrontConfig : null) ||
      remoteConfig ||
      currentUser?.storefrontConfig ||
      null;
    const fallbackName =
      (isOwnStorefront
        ? currentUser?.sellerApplication?.storeName || currentUser?.name
        : remoteProfile?.name || primaryStream?.creatorName) ||
      (cleanTargetId ? cleanTargetId.replace(/[_-]+/g, ' ') : 'Independent Studio');
    const fallbackBio =
      (isOwnStorefront ? currentUser?.bio : remoteProfile?.bio) ||
      'Independent curated storefront offering verified pieces and nationwide delivery.';
    const fallbackLogo =
      (isOwnStorefront ? currentUser?.avatar : remoteProfile?.avatarUrl || primaryStream?.creatorAvatar) ||
      '';
    const fallbackCover =
      (isOwnStorefront ? currentUser?.storefrontBanner : primaryStream?.thumbnailUrl) ||
      sellerInventory[0]?.imageUrl ||
      '';
    return normalizeStorefrontConfig(rawCfg, {
      storeName: fallbackName,
      bio: fallbackBio,
      logoUrl: fallbackLogo,
      coverArtUrl: fallbackCover,
    });
  }, [
    isOwnStorefront,
    currentUser,
    remoteConfig,
    remoteProfile,
    primaryStream,
    cleanTargetId,
    sellerInventory,
  ]);

  const sellerHandleDisplay = useMemo(() => {
    const raw =
      remoteProfile?.handle ||
      primaryStream?.creatorHandle ||
      (isOwnStorefront ? currentUser?.handle : cleanTargetId) ||
      'studio';
    return raw.startsWith('@') ? raw : `@${raw}`;
  }, [remoteProfile?.handle, primaryStream?.creatorHandle, isOwnStorefront, currentUser?.handle, cleanTargetId]);

  // Interactive Shopper State
  const [activeSection, setActiveSection] = useState<SectionFilter>('all');
  const [storefrontTab, setStorefrontTab] = useState<'items' | 'upcoming' | 'past' | 'about'>('items');
  const [isFollowingSeller, setIsFollowingSeller] = useState(false);
  const [remindedUpcomingIds, setRemindedUpcomingIds] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [gridCols, setGridCols] = useState<3 | 4>(4);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [bagItems, setBagItems] = useState<InventoryItem[]>([]);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [moonCarouselIndex, setMoonCarouselIndex] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const catalogRef = useRef<HTMLDivElement>(null);
  const viewedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const renderSectionIcon = (
    sectionKey: 'newArrivals' | 'bestSellers' | 'seasonal' | 'clearOut',
    sizeClass = 'w-6 h-6'
  ) => {
    switch (sectionKey) {
      case 'newArrivals':
        return <Sparkles className={`${sizeClass}`} style={{ color: config.primaryColor }} />;
      case 'bestSellers':
        return <Flame className={`${sizeClass}`} style={{ color: config.accentColor }} />;
      case 'seasonal':
        return <Sun className={`${sizeClass}`} style={{ color: config.primaryColor }} />;
      case 'clearOut':
        return <Percent className={`${sizeClass}`} style={{ color: config.accentColor }} />;
    }
  };

  // Record real storefront views once per item shown
  useEffect(() => {
    sellerInventory.slice(0, 12).forEach((item) => {
      if (!viewedIdsRef.current.has(item.id)) {
        viewedIdsRef.current.add(item.id);
        trackItemAnalyticsEvent({
          itemId: item.id,
          sellerHandle: item.sellerHandle || sellerHandleDisplay,
          eventType: 'storefront_view',
        });
      }
    });
  }, [sellerInventory, sellerHandleDisplay]);

  const enabledSections = useMemo(
    () =>
      STOREFRONT_COLLECTION_OPTIONS.filter((opt) => config.sections[opt.sectionKey]),
    [config.sections]
  );

  const uniqueCategories = useMemo(() => {
    const set = new Set<string>();
    sellerInventory.forEach((i) => {
      if (i.category) set.add(i.category);
    });
    return ['All', ...Array.from(set)];
  }, [sellerInventory]);

  const filteredItems = useMemo(() => {
    let base =
      activeSection === 'all'
        ? sellerInventory
        : getItemsForCollection(sellerInventory, activeSection);

    if (selectedCategory !== 'All') {
      base = base.filter((i) => i.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      base = base.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          (i.category || '').toLowerCase().includes(q) ||
          (i.description || '').toLowerCase().includes(q)
      );
    }
    if (sortBy === 'price-asc') {
      return [...base].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...base].sort((a, b) => b.price - a.price);
    }
    return base;
  }, [sellerInventory, activeSection, selectedCategory, searchQuery, sortBy]);

  const fontClasses = getStorefrontFontClasses(config.fontStyle);
  const darkCanvas = !isLightHex(config.backgroundColor);
  const mutedTextClass = darkCanvas ? 'text-white/65' : 'text-neutral-500';
  const subtleBorderClass = darkCanvas ? 'border-white/15' : 'border-black/10';
  const cardSurfaceStyle: React.CSSProperties = {
    backgroundColor: darkCanvas ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
    color: config.textColor,
  };

  const scrollToCatalog = (section?: SectionFilter) => {
    if (section) setActiveSection(section);
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleOpenItem = (item: InventoryItem) => {
    setSelectedItem(item);
    trackItemAnalyticsEvent({
      itemId: item.id,
      sellerHandle: item.sellerHandle || sellerHandleDisplay,
      eventType: 'click',
    });
  };

  const handleToggleSave = (item: InventoryItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const already = savedIds.includes(item.id);
    setSavedIds((prev) =>
      already ? prev.filter((id) => id !== item.id) : [...prev, item.id]
    );
    if (!already) {
      trackItemAnalyticsEvent({
        itemId: item.id,
        sellerHandle: item.sellerHandle || sellerHandleDisplay,
        eventType: 'save',
      });
      showToast(`Saved "${item.title}" to wishlist`, 'favorite');
    }
  };

  const handleShareItem = async (item?: InventoryItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const slug = sellerHandleDisplay.replace(/^@+/, '');
    const url =
      typeof window !== 'undefined'
        ? item
          ? `${window.location.origin}/?store=${encodeURIComponent(slug)}&item=${encodeURIComponent(item.id)}`
          : `${window.location.origin}/?store=${encodeURIComponent(slug)}`
        : `https://blaka.co.za/?store=${slug}`;
    try {
      await navigator.clipboard?.writeText(url);
    } catch {
      // Ignore clipboard restriction
    }
    if (item) {
      trackItemAnalyticsEvent({
        itemId: item.id,
        sellerHandle: item.sellerHandle || sellerHandleDisplay,
        eventType: 'share',
      });
      showToast(`Copied share link for "${item.title}"`, 'share');
    } else {
      showToast(`Copied storefront link for ${config.storeName}`, 'share');
    }
  };

  const handleAddToBag = (item: InventoryItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (config.vacationMode) {
      showToast(
        `${config.storeName} is temporarily paused${config.vacationReturnDate ? ` (${config.vacationReturnDate})` : ''}.`,
        'info'
      );
      return;
    }
    setBagItems((prev) => (prev.some((b) => b.id === item.id) ? prev : [...prev, item]));
    setIsBagOpen(true);
    trackItemAnalyticsEvent({
      itemId: item.id,
      sellerHandle: item.sellerHandle || sellerHandleDisplay,
      eventType: 'click',
    });
  };

  const handleBuyItemNow = (item: InventoryItem) => {
    if (config.vacationMode) {
      showToast('This store is currently in Vacation Mode.', 'info');
      return;
    }
    if (!canParticipate && onRequireVerificationOrAuth) {
      onRequireVerificationOrAuth();
      return;
    }
    const discountMultiplier =
      appliedPromo && config.discountPercent
        ? Math.max(0.1, 1 - config.discountPercent / 100)
        : 1;
    const finalPrice = Math.round(item.price * discountMultiplier);
    trackItemAnalyticsEvent({
      itemId: item.id,
      sellerHandle: item.sellerHandle || sellerHandleDisplay,
      eventType: 'purchase',
      amountZAR: finalPrice,
    });
    setSelectedItem(null);
    setIsBagOpen(false);
    onRouteToCheckout({
      title: item.title,
      price: finalPrice,
      sellerName: config.storeName,
      sellerHandle: sellerHandleDisplay,
      imageUrl: item.imageUrl,
      isDigital: item.type === 'Digital',
    });
  };

  const handleCheckoutBag = () => {
    if (bagItems.length === 0) return;
    if (!canParticipate && onRequireVerificationOrAuth) {
      onRequireVerificationOrAuth();
      return;
    }
    const subtotal = bagItems.reduce((sum, it) => sum + it.price, 0);
    const finalTotal =
      appliedPromo && config.discountPercent
        ? Math.round(subtotal * (1 - config.discountPercent / 100))
        : subtotal;
    bagItems.forEach((it) => {
      trackItemAnalyticsEvent({
        itemId: it.id,
        sellerHandle: it.sellerHandle || sellerHandleDisplay,
        eventType: 'purchase',
        amountZAR: Math.round(it.price * (finalTotal / Math.max(1, subtotal))),
      });
    });
    setIsBagOpen(false);
    onRouteToCheckout({
      title:
        bagItems.length === 1
          ? bagItems[0].title
          : `${config.storeName} Order (${bagItems.length} items)`,
      price: finalTotal,
      sellerName: config.storeName,
      sellerHandle: sellerHandleDisplay,
      imageUrl: bagItems[0].imageUrl,
      isDigital: bagItems.every((i) => i.type === 'Digital'),
    });
  };

  const StoreLogoMark = ({ inverted = false }: { inverted?: boolean }) => (
    <div className="flex items-center gap-2.5 min-w-0">
      {config.logoUrl ? (
        <img
          src={config.logoUrl}
          alt={config.storeName}
          referrerPolicy="no-referrer"
          className="h-8 w-8 rounded-lg object-contain shrink-0 bg-white/90 p-0.5 border border-black/10"
        />
      ) : (
        <span
          className="h-8 w-8 rounded-lg flex items-center justify-center text-xs font-black shrink-0"
          style={{
            backgroundColor: inverted ? '#FFFFFF' : config.primaryColor,
            color: inverted ? '#0A0A0A' : isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
          }}
        >
          {(config.storeName || 'ST').slice(0, 2).toUpperCase()}
        </span>
      )}
      <span
        className={`text-base sm:text-lg font-black tracking-tight truncate ${fontClasses.display}`}
        style={{ color: inverted ? '#FFFFFF' : config.textColor }}
      >
        {config.storeName}
      </span>
    </div>
  );

  // Reusable Product Card tailored cleanly to the active template's colors
  const renderProductCard = (item: InventoryItem, rounded = 'rounded-2xl') => {
    const isSaved = savedIds.includes(item.id);
    const countdownStr = formatScheduledCountdown(getItemScheduledIso(item), nowMs);
    return (
      <div
        key={item.id}
        onClick={() => handleOpenItem(item)}
        className={`group cursor-pointer flex flex-col overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 ${rounded} border ${subtleBorderClass}`}
        style={cardSurfaceStyle}
      >
        <div className="relative aspect-[4/5] w-full bg-neutral-100 overflow-hidden">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-neutral-400 font-black text-xl">
              {item.title.slice(0, 2).toUpperCase()}
            </div>
          )}

          {countdownStr && (
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/85 backdrop-blur-md text-white text-[10px] font-mono font-bold flex items-center gap-1.5 shadow-md">
              <Clock className="w-3 h-3 text-[#7CE84E]" />
              <span>{item.listingType === 'auction' ? 'Starts in' : 'Drops in'} {countdownStr}</span>
            </div>
          )}

          {/* Quick Hover Actions */}
          <div className="absolute top-3 right-3 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={(e) => handleToggleSave(item, e)}
              className="w-8 h-8 rounded-full bg-white/95 hover:bg-white text-[#0A0A0A] shadow-sm flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Save item"
            >
              <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-red-500 text-red-500' : ''}`} />
            </button>
            <button
              type="button"
              onClick={(e) => handleShareItem(item, e)}
              className="w-8 h-8 rounded-full bg-white/95 hover:bg-white text-[#0A0A0A] shadow-sm flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Share item"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {!item.isSold && (
            <button
              type="button"
              onClick={(e) => handleAddToBag(item, e)}
              className="absolute bottom-3 inset-x-3 py-2.5 rounded-xl text-xs font-bold opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all cursor-pointer shadow-md"
              style={{
                backgroundColor: config.primaryColor,
                color: isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
              }}
            >
              {item.listingType === 'auction' ? 'View Lot' : 'Add to Bag'}
            </button>
          )}
        </div>

        <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-2 text-left">
          <div>
            <p className={`text-[11px] font-medium truncate ${mutedTextClass}`}>
              {item.category}
              {item.listingType === 'auction' ? ' · Auction' : ''}
            </p>
            <h4 className="text-sm font-bold leading-snug line-clamp-2 mt-0.5">
              {item.title}
            </h4>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-sm font-black font-mono tabular-nums">
              R {item.price.toLocaleString()}
            </span>
            {isOwnStorefront && onOpenItemAnalytics && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenItemAnalytics(item.id);
                }}
                className="text-[11px] font-semibold underline underline-offset-2 opacity-70 hover:opacity-100 cursor-pointer"
              >
                Analytics
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Hero background artwork fallback
  const heroArt = config.coverArtUrl || sellerInventory[0]?.imageUrl || '';
  const secondaryArt = config.secondaryBannerUrl || sellerInventory[1]?.imageUrl || heroArt;

  const renderTemplateHero = () => {
    switch (config.templateId) {
      // ===================================================================
      // TEMPLATE 1: GUZA — MINIMAL ATELIER GRID (Image 4)
      // ===================================================================
      case 'guza':
        return (
          <section className="w-full">
            <div className="relative w-full h-[260px] sm:h-[320px] overflow-hidden bg-neutral-100">
              {heroArt ? (
                <img
                  src={heroArt}
                  alt={config.storeName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div
                  className="w-full h-full"
                  style={{
                    background: `linear-gradient(120deg, ${config.backgroundColor} 0%, ${config.accentColor}22 100%)`,
                  }}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/65 to-transparent" />
              <div className="absolute inset-0 max-w-7xl mx-auto px-5 sm:px-10 flex flex-col justify-center items-start text-left">
                <h1 className={`text-4xl sm:text-5xl font-black text-[#111111] ${fontClasses.display}`}>
                  {config.heroHeadline || 'Shop'}
                </h1>
                <div className="flex items-center gap-2 text-xs text-neutral-600 mt-2">
                  <span>{config.storeName}</span>
                  <span>/</span>
                  <span className="font-semibold text-[#111111]">
                    {activeSection === 'all'
                      ? 'All Pieces'
                      : STOREFRONT_COLLECTION_OPTIONS.find((o) => o.tag === activeSection)?.label}
                  </span>
                </div>
                {config.heroSubheadline && (
                  <p className="text-xs sm:text-sm text-neutral-700 mt-3 max-w-md">
                    {config.heroSubheadline}
                  </p>
                )}
              </div>
            </div>
          </section>
        );

      // ===================================================================
      // TEMPLATE 2: ELEVN — WARM STONE EDITORIAL LOOKBOOK (Image 5)
      // ===================================================================
      case 'elevn':
        return (
          <section className="max-w-7xl mx-auto px-5 sm:px-10 pt-10 pb-6 text-center space-y-5">
            <h1 className={`text-3xl sm:text-5xl font-black uppercase tracking-tight ${fontClasses.display}`}>
              {config.heroHeadline || 'SHOP COLLECTION'}
            </h1>
            <p className={`text-xs sm:text-sm max-w-xl mx-auto ${mutedTextClass}`}>
              {config.heroSubheadline || config.tagline}
            </p>
            <div className="flex items-center justify-center gap-2 flex-wrap pt-2">
              <button
                type="button"
                onClick={() => setActiveSection('all')}
                className="px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer"
                style={
                  activeSection === 'all'
                    ? {
                        backgroundColor: config.primaryColor,
                        color: isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
                      }
                    : { backgroundColor: 'rgba(0,0,0,0.06)', color: config.textColor }
                }
              >
                ALL
              </button>
              {enabledSections.map((sec) => (
                <button
                  key={sec.tag}
                  type="button"
                  onClick={() => setActiveSection(sec.tag)}
                  className="px-4 py-2 rounded-full text-xs font-bold uppercase transition-colors cursor-pointer"
                  style={
                    activeSection === sec.tag
                      ? {
                          backgroundColor: config.primaryColor,
                          color: isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
                        }
                      : { backgroundColor: 'rgba(0,0,0,0.06)', color: config.textColor }
                  }
                >
                  {sec.label}
                </button>
              ))}
            </div>
            {heroArt && (
              <div className="relative mt-6 rounded-3xl overflow-hidden aspect-[21/8] bg-neutral-900">
                <img
                  src={heroArt}
                  alt={config.storeName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex flex-col justify-end items-start p-6 sm:p-10 text-left text-white">
                  <span className="text-xs uppercase tracking-[0.2em] text-white/80">
                    {config.tagline}
                  </span>
                  <button
                    type="button"
                    onClick={() => scrollToCatalog('all')}
                    className="mt-3 px-6 py-2.5 rounded-full bg-white text-[#111111] text-xs font-bold cursor-pointer hover:opacity-90"
                  >
                    {config.heroCtaLabel || 'Explore Drop'}
                  </button>
                </div>
              </div>
            )}
          </section>
        );

      // ===================================================================
      // TEMPLATE 3: WEARDAY — LIFESTYLE ESSENTIALS & OUTFIT BUILDER (Image 6)
      // ===================================================================
      case 'wearday':
        return (
          <section className="max-w-7xl mx-auto px-5 sm:px-10 pt-6 pb-8 space-y-8">
            <div className="relative rounded-3xl overflow-hidden min-h-[360px] sm:min-h-[430px] bg-neutral-900 flex items-center">
              {heroArt && (
                <img
                  src={heroArt}
                  alt={config.storeName}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-transparent" />
              <div className="relative z-10 w-full p-7 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
                <div className="lg:col-span-7 text-left text-white space-y-4">
                  <h1 className={`text-4xl sm:text-5xl font-black leading-[1.05] ${fontClasses.display}`}>
                    {config.heroHeadline || 'Built for Everyday Comfort.'}
                  </h1>
                  <p className="text-sm text-white/85 max-w-md break-words [overflow-wrap:anywhere]">
                    {config.heroSubheadline || config.bio}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => scrollToCatalog(config.sections.newArrivals ? 'new_arrivals' : 'all')}
                      className="px-6 py-3 rounded-full text-xs font-black cursor-pointer transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: config.accentColor,
                        color: isLightHex(config.accentColor) ? '#0A0A0A' : '#FFFFFF',
                      }}
                    >
                      {config.heroCtaLabel || 'Shop New Arrivals'}
                    </button>
                    {config.sections.bestSellers && (
                      <button
                        type="button"
                        onClick={() => scrollToCatalog('best_sellers')}
                        className="px-6 py-3 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-xs text-white text-xs font-bold border border-white/25 cursor-pointer"
                      >
                        Shop Best Sellers
                      </button>
                    )}
                  </div>
                </div>
                <div className="lg:col-span-5 flex lg:justify-end">
                  <div className="bg-white text-[#111111] rounded-2xl p-4 sm:p-5 max-w-xs w-full shadow-xl space-y-2.5 text-left">
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <Truck className="w-4 h-4 shrink-0" style={{ color: config.accentColor }} />
                      <span>Nationwide PUDO &amp; Courier Guy</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: config.accentColor }} />
                      <span>Escrow Protected ZAR Checkout</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <RefreshCw className="w-4 h-4 shrink-0" style={{ color: config.accentColor }} />
                      <span>Verified Independent Studio</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Circular Category Strip */}
            {uniqueCategories.length > 1 && (
              <div className="flex items-center justify-center gap-5 overflow-x-auto py-2 scrollbar-none">
                {uniqueCategories.slice(0, 7).map((cat) => {
                  const sample = sellerInventory.find((i) => i.category === cat);
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        scrollToCatalog();
                      }}
                      className="flex flex-col items-center gap-2 shrink-0 cursor-pointer group"
                    >
                      <div
                        className={`w-16 h-16 rounded-full overflow-hidden border-2 transition-all flex items-center justify-center bg-neutral-100 ${
                          active ? 'scale-105' : 'border-neutral-200'
                        }`}
                        style={active ? { borderColor: config.accentColor } : undefined}
                      >
                        {sample?.imageUrl ? (
                          <img
                            src={sample.imageUrl}
                            alt={cat}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xs font-black text-neutral-600">
                            {cat.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-semibold">{cat}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        );

      // ===================================================================
      // TEMPLATE 4: LOCO — BOLD VIBE MARQUEE (Image 7)
      // ===================================================================
      case 'loco':
        return (
          <section className="w-full overflow-hidden">
            <div className="max-w-7xl mx-auto px-5 sm:px-10 pt-8 pb-6 text-center space-y-4">
              <h1 className={`text-4xl sm:text-6xl lg:text-7xl font-black uppercase tracking-tight leading-[0.95] ${fontClasses.display}`}>
                {config.heroHeadline || 'DRESS LIKE THE VIBE YOU WANT'}
              </h1>
              <div className="relative rounded-3xl overflow-hidden aspect-[16/8] min-h-[280px] bg-neutral-900">
                {heroArt ? (
                  <img
                    src={heroArt}
                    alt={config.storeName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full"
                    style={{
                      background: `linear-gradient(135deg, ${config.primaryColor}, ${config.accentColor})`,
                    }}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end justify-between p-6 sm:p-10 text-left">
                  <div className="text-white max-w-lg">
                    <p className="text-xs sm:text-sm font-semibold text-white/90">
                      {config.heroSubheadline || config.tagline}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => scrollToCatalog()}
                    className="px-6 py-3 rounded-full text-xs font-black uppercase tracking-wider cursor-pointer shrink-0"
                    style={{
                      backgroundColor: config.accentColor,
                      color: isLightHex(config.accentColor) ? '#0A0A0A' : '#FFFFFF',
                    }}
                  >
                    {config.heroCtaLabel || 'Shop Now'}
                  </button>
                </div>
              </div>
            </div>

            {/* Kinetic Marquee Ribbon */}
            <div
              className="w-full py-3 px-4 overflow-hidden whitespace-nowrap text-xs font-black uppercase tracking-[0.22em]"
              style={{
                backgroundColor: config.primaryColor,
                color: isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
              }}
            >
              <div className="flex items-center justify-center gap-8">
                <span>{config.storeName}</span>
                <span>★</span>
                <span>{config.tagline || 'LIMITED EDITION DROPS'}</span>
                <span>★</span>
                <span>{config.announcementText || 'NATIONWIDE SA DELIVERY'}</span>
                <span>★</span>
                <span>{config.promoCode ? `CODE: ${config.promoCode}` : 'VERIFIED PIECES'}</span>
              </div>
            </div>
          </section>
        );

      // ===================================================================
      // TEMPLATE 5: USHUB — URBAN STREETWEAR BENTO (Image 8)
      // ===================================================================
      case 'ushub':
        return (
          <section className="max-w-7xl mx-auto px-5 sm:px-10 pt-6 pb-8 space-y-4">
            <h1 className={`text-5xl sm:text-7xl lg:text-8xl font-black uppercase tracking-tighter text-center leading-none ${fontClasses.display}`}>
              {config.storeName}
            </h1>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left Tall Spotlight */}
              <div
                onClick={() => scrollToCatalog(config.sections.newArrivals ? 'new_arrivals' : 'all')}
                className="lg:col-span-4 relative rounded-3xl overflow-hidden min-h-[340px] bg-neutral-900 cursor-pointer group"
              >
                {(sellerInventory[0]?.imageUrl || heroArt) && (
                  <img
                    src={sellerInventory[0]?.imageUrl || heroArt}
                    alt="New Arrivals"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-6 flex flex-col justify-between text-left text-white">
                  <span className="text-xs font-black uppercase tracking-widest opacity-85">
                    #NEW ARRIVALS
                  </span>
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <p className="text-lg font-black leading-tight">Latest Studio Drops</p>
                      <p className="text-xs text-white/75 mt-1">
                        {sellerInventory.length} active pieces
                      </p>
                    </div>
                    <span className="w-10 h-10 rounded-full bg-white text-[#111111] flex items-center justify-center shrink-0">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Wide Hero + 3 Dark Charcoal Bento Tiles */}
              <div className="lg:col-span-8 flex flex-col gap-4">
                <div className="relative rounded-3xl overflow-hidden min-h-[240px] flex-1 bg-neutral-900">
                  {heroArt && (
                    <img
                      src={heroArt}
                      alt={config.heroHeadline}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-6 sm:p-8 flex flex-col justify-between text-left text-white">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-black uppercase tracking-widest">
                        #COLLECTIONS
                      </span>
                      <button
                        type="button"
                        onClick={() => scrollToCatalog()}
                        className="px-5 py-2 rounded-full text-xs font-black uppercase cursor-pointer"
                        style={{
                          backgroundColor: config.accentColor,
                          color: isLightHex(config.accentColor) ? '#0A0A0A' : '#FFFFFF',
                        }}
                      >
                        {config.heroCtaLabel || 'Shop Now'}
                      </button>
                    </div>
                    <div>
                      <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight">
                        {config.heroHeadline || 'NEW SEASON ARCHIVE'}
                      </h2>
                      <p className="text-xs text-white/80 mt-1 max-w-lg break-words [overflow-wrap:anywhere]">
                        {config.heroSubheadline || config.bio}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div
                    className="rounded-2xl p-4 sm:p-5 text-left text-white"
                    style={{ backgroundColor: config.primaryColor }}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-widest opacity-70">
                      #QUALITY
                    </span>
                    <p className="text-xs sm:text-sm font-black mt-2">Verified Authentic Stock</p>
                  </div>
                  <div
                    className="rounded-2xl p-4 sm:p-5 text-left text-white"
                    style={{ backgroundColor: config.primaryColor }}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-widest opacity-70">
                      #DISPATCH
                    </span>
                    <p className="text-xs sm:text-sm font-black mt-2">48h PUDO &amp; Courier</p>
                  </div>
                  <div
                    className="rounded-2xl p-4 sm:p-5 text-left text-white"
                    style={{ backgroundColor: config.primaryColor }}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-widest opacity-70">
                      #CATALOG
                    </span>
                    <p className="text-lg sm:text-2xl font-black font-mono tabular-nums mt-1">
                      {sellerInventory.length}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      // ===================================================================
      // TEMPLATE 6: NEXTZEN — 4-COLUMN EDITORIAL STRIP (Image 9)
      // ===================================================================
      case 'nextzen': {
        const stripCards = (
          enabledSections.length > 0
            ? enabledSections
            : STOREFRONT_COLLECTION_OPTIONS.slice(0, 4)
        ).slice(0, 4);
        return (
          <section className="w-full pt-4 pb-6 space-y-4">
            <div className="max-w-7xl mx-auto px-5 sm:px-10 text-center space-y-2">
              <div className="text-lg font-black tracking-widest">✦</div>
              <h1 className={`text-5xl sm:text-7xl lg:text-[6.5rem] font-black uppercase tracking-tighter leading-[0.88] ${fontClasses.display}`}>
                {config.storeName}
              </h1>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 px-3 sm:px-6 max-w-[1500px] mx-auto">
              {stripCards.map((sec) => {
                const customImg = config.sectionImages?.[sec.sectionKey] || '';
                const secItems = getItemsForCollection(sellerInventory, sec.tag);
                const img = customImg || secItems[0]?.imageUrl || '';
                return (
                  <button
                    key={sec.tag}
                    type="button"
                    onClick={() => scrollToCatalog(sec.tag)}
                    className="relative aspect-[3/4] rounded-xl overflow-hidden bg-neutral-900 group cursor-pointer text-left"
                  >
                    {img ? (
                      <img
                        src={img}
                        alt={sec.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex flex-col items-center justify-center gap-3"
                        style={{
                          background: `linear-gradient(145deg, ${config.primaryColor}25 0%, #141414 100%)`,
                        }}
                      >
                        <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
                          {renderSectionIcon(sec.sectionKey, 'w-8 h-8')}
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent p-5 flex flex-col justify-end text-white">
                      <div className="flex items-end justify-between gap-2">
                        <div>
                          <span className="text-lg sm:text-2xl font-black uppercase leading-none block">
                            {sec.label}
                          </span>
                          <span className="text-[11px] text-white/75 mt-1 block">
                            {secItems.length} {secItems.length === 1 ? 'item' : 'items'}
                          </span>
                        </div>
                        <ArrowUpRight className="w-5 h-5 shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );
      }

      // ===================================================================
      // TEMPLATE 7: ELEVATE — MIDNIGHT EMERALD LUXURY (Image 10)
      // ===================================================================
      case 'elevate':
        return (
          <section
            className="w-full text-white"
            style={{
              background: `radial-gradient(circle at 75% 25%, ${config.accentColor}28 0%, ${config.primaryColor} 45%, ${config.backgroundColor} 100%)`,
            }}
          >
            <div className="max-w-7xl mx-auto px-5 sm:px-10 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 text-left space-y-5">
                <span
                  className="text-xs font-bold uppercase tracking-[0.2em] block"
                  style={{ color: config.accentColor }}
                >
                  {config.tagline || 'Flagship Boutique'}
                </span>
                <h1 className={`text-4xl sm:text-5xl lg:text-6xl font-black leading-[1.04] ${fontClasses.display}`}>
                  {config.heroHeadline || 'Elevate Your Collection with Signature Pieces'}
                </h1>
                <p className="text-sm text-white/75 max-w-lg leading-relaxed break-words [overflow-wrap:anywhere]">
                  {config.heroSubheadline || config.bio}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => scrollToCatalog()}
                    className="px-7 py-3.5 rounded-full text-xs font-black uppercase tracking-wider cursor-pointer transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: config.accentColor,
                      color: isLightHex(config.accentColor) ? '#0A0A0A' : '#FFFFFF',
                    }}
                  >
                    {config.heroCtaLabel || 'Shop Collection'}
                  </button>
                  {primaryStream && (
                    <button
                      type="button"
                      onClick={() => onSelectStream(primaryStream)}
                      className="px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Radio className="w-3.5 h-3.5" />
                      <span>Watch Live Show</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10 text-xs text-white/80">
                  <div>
                    <strong className="text-white block">Authentic</strong>
                    <span>Verified pieces</span>
                  </div>
                  <div>
                    <strong className="text-white block">Insured</strong>
                    <span>Courier &amp; PUDO</span>
                  </div>
                  <div>
                    <strong className="text-white block">ZAR Escrow</strong>
                    <span>Protected checkout</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative rounded-3xl overflow-hidden aspect-[4/3] border border-white/15 bg-black/40 shadow-2xl">
                  {heroArt ? (
                    <img
                      src={heroArt}
                      alt={config.storeName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/40 font-black text-3xl">
                      {config.storeName}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        );

      // ===================================================================
      // TEMPLATE 8: MOON — MONOCHROME GALLERY CAROUSEL (Images 11 & 12)
      // ===================================================================
      case 'moon': {
        const spotlightItems = sellerInventory.slice(0, 6);
        const safeIdx =
          spotlightItems.length > 0 ? moonCarouselIndex % spotlightItems.length : 0;
        const activeSpotlight = spotlightItems[safeIdx] || null;
        return (
          <section className="max-w-7xl mx-auto px-5 sm:px-10 pt-10 pb-10 space-y-10">
            <div className="relative flex flex-col items-center text-center py-6">
              {/* Circular Backdrop Artwork / Emblem */}
              <div
                className="w-56 h-56 sm:w-72 sm:h-72 rounded-full overflow-hidden border border-black/10 shadow-inner flex items-center justify-center relative"
                style={{ backgroundColor: `${config.primaryColor}12` }}
              >
                {heroArt ? (
                  <img
                    src={heroArt}
                    alt={config.storeName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-85"
                  />
                ) : (
                  <span className={`text-4xl font-black opacity-20 ${fontClasses.display}`}>
                    {config.storeName.slice(0, 4).toUpperCase()}
                  </span>
                )}
              </div>

              {/* Interactive Spotlight Overlay */}
              <div className="mt-6 space-y-2 max-w-xl">
                <h1 className={`text-3xl sm:text-5xl font-black uppercase tracking-tight ${fontClasses.display}`}>
                  {config.heroHeadline || config.storeName}
                </h1>
                <p className={`text-xs sm:text-sm break-words [overflow-wrap:anywhere] ${mutedTextClass}`}>
                  {config.heroSubheadline || config.bio}
                </p>
              </div>

              {spotlightItems.length > 0 && activeSpotlight && (
                <div className="mt-6 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setMoonCarouselIndex(
                        (prev) => (prev - 1 + spotlightItems.length) % spotlightItems.length
                      )
                    }
                    className="w-10 h-10 rounded-full border border-black/15 bg-white hover:bg-neutral-100 flex items-center justify-center cursor-pointer"
                    aria-label="Previous spotlight item"
                  >
                    <ChevronLeft className="w-4 h-4 text-[#141414]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenItem(activeSpotlight)}
                    className="px-6 py-3 rounded-full text-xs font-black uppercase tracking-wider cursor-pointer shadow-md"
                    style={{
                      backgroundColor: config.accentColor,
                      color: isLightHex(config.accentColor) ? '#0A0A0A' : '#FFFFFF',
                    }}
                  >
                    {activeSpotlight.title} · R {activeSpotlight.price.toLocaleString()}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMoonCarouselIndex((prev) => (prev + 1) % spotlightItems.length)
                    }
                    className="w-10 h-10 rounded-full border border-black/15 bg-white hover:bg-neutral-100 flex items-center justify-center cursor-pointer"
                    aria-label="Next spotlight item"
                  >
                    <ChevronRight className="w-4 h-4 text-[#141414]" />
                  </button>
                </div>
              )}
            </div>
          </section>
        );
      }

      // ===================================================================
      // TEMPLATE 9: STRIPO — MODERN SPLIT EDITORIAL (Image 13)
      // ===================================================================
      case 'stripo':
      default: {
        const words = (config.heroHeadline || 'Fresh & Stylish').split(' ');
        const firstHalf = words.slice(0, Math.ceil(words.length / 2)).join(' ');
        const secondHalf = words.slice(Math.ceil(words.length / 2)).join(' ');
        return (
          <section className="max-w-7xl mx-auto px-5 sm:px-10 pt-10 pb-10 space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 text-left space-y-5">
                <p className={`text-xs font-semibold ${mutedTextClass}`}>
                  Welcome to {config.storeName} · {config.tagline}
                </p>
                <h1 className={`text-5xl sm:text-6xl lg:text-7xl font-black leading-[0.98] tracking-tight ${fontClasses.display}`}>
                  <span className="block">{firstHalf}</span>
                  {secondHalf && (
                    <span className="inline-flex items-center gap-3 mt-1">
                      <span
                        className="inline-block w-14 sm:w-20 h-6 sm:h-8 rounded-full"
                        style={{ backgroundColor: config.accentColor }}
                      />
                      <span className="opacity-45">{secondHalf}</span>
                    </span>
                  )}
                </h1>
                <p className={`text-sm max-w-md leading-relaxed break-words [overflow-wrap:anywhere] ${mutedTextClass}`}>
                  {config.heroSubheadline || config.bio}
                </p>
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => scrollToCatalog()}
                    className="px-7 py-3.5 rounded-full text-xs font-black uppercase tracking-wider cursor-pointer"
                    style={{
                      backgroundColor: config.primaryColor,
                      color: isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
                    }}
                  >
                    {config.heroCtaLabel || 'Shop Now'}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToCatalog()}
                    className="w-11 h-11 rounded-full border border-black/15 flex items-center justify-center hover:bg-black/5 cursor-pointer"
                    aria-label="Browse collection"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 flex justify-center">
                <div className="w-64 h-64 sm:w-80 sm:h-80 rounded-full overflow-hidden border-8 border-neutral-100 shadow-xl bg-neutral-100">
                  {heroArt ? (
                    <img
                      src={heroArt}
                      alt={config.storeName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-black text-3xl text-neutral-400">
                      {config.storeName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Horizontal Collection Cards (Custom section image OR corresponding icon — never duplicates store cover art) */}
            {enabledSections.length > 0 && (
              <div className={`grid grid-cols-1 ${enabledSections.length >= 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'} gap-4`}>
                {enabledSections.map((sec) => {
                  const secItems = getItemsForCollection(sellerInventory, sec.tag);
                  const customSectionImg = config.sectionImages?.[sec.sectionKey] || '';
                  return (
                    <button
                      key={sec.tag}
                      type="button"
                      onClick={() => scrollToCatalog(sec.tag)}
                      className="p-4 rounded-2xl border border-black/10 bg-neutral-50 hover:bg-neutral-100 transition-colors flex items-center justify-between gap-4 cursor-pointer text-left"
                    >
                      <div>
                        <span className="text-sm font-black block text-[#111111]">
                          {sec.label}
                        </span>
                        <span className="text-xs text-neutral-500 mt-0.5 block">
                          {secItems.length} {secItems.length === 1 ? 'item' : 'items'}
                        </span>
                      </div>
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-white border border-black/10 shrink-0 flex items-center justify-center">
                        {customSectionImg ? (
                          <img
                            src={customSectionImg}
                            alt={sec.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          renderSectionIcon(sec.sectionKey, 'w-6 h-6')
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        );
      }
    }
  };

  return (
    <div
      className={`min-h-full w-full flex flex-col justify-between antialiased ${fontClasses.body}`}
      style={{ backgroundColor: config.backgroundColor, color: config.textColor }}
    >
      {/* Optional Announcement / Promo Strip (Store's own promo bar) */}
      {(config.announcementText || config.promoCode || config.vacationMode) && (
        <div
          className="w-full px-4 py-2 text-center text-[11px] font-bold tracking-wide flex flex-wrap items-center justify-center gap-3"
          style={{
            backgroundColor: config.primaryColor,
            color: isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
          }}
        >
          {config.vacationMode ? (
            <span>
              Store Temporarily Paused
              {config.vacationReturnDate ? ` · ${config.vacationReturnDate}` : ''}
            </span>
          ) : (
            <>
              {config.announcementText && <span>{config.announcementText}</span>}
              {config.promoCode && (
                <span className="font-mono underline underline-offset-4">
                  Use code {config.promoCode}
                  {config.discountPercent ? ` (${config.discountPercent}% OFF)` : ''}
                </span>
              )}
            </>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* STANDALONE STOREFRONT TOP NAVIGATION (No Blaka platform chrome)   */}
      {/* ================================================================= */}
      <header
        className={`sticky top-0 z-30 backdrop-blur-md border-b ${subtleBorderClass}`}
        style={{
          backgroundColor: darkCanvas ? `${config.backgroundColor}E8` : `${config.backgroundColor}F2`,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          {/* Left: Subtle Back to Blaka + Store Brand Mark */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className={`w-8 h-8 rounded-full border ${subtleBorderClass} flex items-center justify-center hover:opacity-80 cursor-pointer shrink-0 transition-opacity`}
              title="Back to Blaka"
              aria-label="Back to Blaka"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <StoreLogoMark inverted={darkCanvas} />
          </div>

          {/* Center: Store's Own Enabled Section Links */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-bold">
            <button
              type="button"
              onClick={() => scrollToCatalog('all')}
              className={`cursor-pointer whitespace-nowrap transition-opacity ${
                activeSection === 'all' ? 'opacity-100 underline underline-offset-4' : 'opacity-70 hover:opacity-100'
              }`}
            >
              Shop All
            </button>
            {enabledSections.map((sec) => (
              <button
                key={sec.tag}
                type="button"
                onClick={() => scrollToCatalog(sec.tag)}
                className={`cursor-pointer whitespace-nowrap transition-opacity ${
                  activeSection === sec.tag
                    ? 'opacity-100 underline underline-offset-4'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {sec.label}
              </button>
            ))}
          </nav>

          {/* Right: Search, Share & Shopping Bag */}
          <div className="flex items-center gap-2 shrink-0">
            {config.templateId === 'wearday' && (
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border border-black/15 bg-black/5">
                <Search className="w-3.5 h-3.5 opacity-60" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${config.storeName}...`}
                  className="bg-transparent text-xs outline-none w-36"
                />
              </div>
            )}

            <button
              type="button"
              onClick={(e) => handleShareItem(undefined, e)}
              className={`w-9 h-9 rounded-full border ${subtleBorderClass} flex items-center justify-center cursor-pointer hover:opacity-80`}
              title="Share storefront"
              aria-label="Share storefront"
            >
              <Share2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsBagOpen(true)}
              className="px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: config.primaryColor,
                color: isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
              }}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="font-mono tabular-nums">{bagItems.length}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ================================================================= */}
      {/* MAIN STOREFRONT CONTENT                                           */}
      {/* ================================================================= */}
      <div className="flex-1">
        {/* Template-Specific Hero */}
        {renderTemplateHero()}

        {/* Active Live Broadcast Banner (if seller is live right now) */}
        {primaryStream?.isLive && (
          <div className="max-w-7xl mx-auto px-5 sm:px-10 pt-4">
            <div
              className="rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border"
              style={{
                backgroundColor: darkCanvas ? 'rgba(255,255,255,0.08)' : '#0A0A0A',
                color: '#FFFFFF',
                borderColor: 'rgba(255,255,255,0.12)',
              }}
            >
              <div className="flex items-center gap-3 text-left">
                <span className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
                  <Radio className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-red-400">
                    Live Show Happening Now
                  </p>
                  <p className="text-sm font-bold">
                    {primaryStream.streamTitle || primaryStream.title || `${config.storeName} Live Drop`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectStream(primaryStream)}
                className="px-5 py-2.5 rounded-full text-xs font-black uppercase tracking-wider cursor-pointer shrink-0"
                style={{
                  backgroundColor: config.accentColor,
                  color: isLightHex(config.accentColor) ? '#0A0A0A' : '#FFFFFF',
                }}
              >
                Join Live Stream
              </button>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* SELLER PROFILE, STATS, UPCOMING / PAST STREAMS & FOLLOWING HUB  */}
        {/* (Adapts 100% to the seller's own chosen storefront colors!)     */}
        {/* =============================================================== */}
        <section className="max-w-7xl mx-auto px-5 sm:px-10 pt-6 pb-2">
          <div
            className={`rounded-3xl border ${subtleBorderClass} p-5 sm:p-6 space-y-5`}
            style={{
              backgroundColor: darkCanvas ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.025)',
            }}
          >
            {/* Top Seller Info & Follow Action */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5 text-left max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-black tracking-tight">{config.storeName}</h2>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider"
                    style={{
                      backgroundColor: config.primaryColor,
                      color: isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
                    }}
                  >
                    Verified Seller
                  </span>
                  <span className="text-xs opacity-65 font-semibold">{sellerHandleDisplay}</span>
                </div>
                <p className="text-xs sm:text-sm opacity-75 leading-relaxed break-words [overflow-wrap:anywhere]">
                  {config.bio ||
                    config.tagline ||
                    'Verified South African live commerce storefront — authentic drops shipped nationwide via PUDO & The Courier Guy.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="flex items-center gap-4 text-center px-3">
                  <div>
                    <p className="text-base font-black tabular-nums">
                      {1240 + (isFollowingSeller ? 1 : 0)}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider opacity-60 font-bold">Followers</p>
                  </div>
                  <div>
                    <p className="text-base font-black tabular-nums">38</p>
                    <p className="text-[10px] uppercase tracking-wider opacity-60 font-bold">Following</p>
                  </div>
                  <div>
                    <p className="text-base font-black tabular-nums">{sellerInventory.length}</p>
                    <p className="text-[10px] uppercase tracking-wider opacity-60 font-bold">Items</p>
                  </div>
                  <div>
                    <p className="text-base font-black tabular-nums">4.9 ★</p>
                    <p className="text-[10px] uppercase tracking-wider opacity-60 font-bold">Rating</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = !isFollowingSeller;
                    setIsFollowingSeller(next);
                    showToast(
                      next ? `Following ${config.storeName}!` : `Unfollowed ${config.storeName}`,
                      next ? 'person_add' : 'person_remove'
                    );
                  }}
                  className="px-5 py-2.5 rounded-full text-xs font-black transition-all active:scale-95 cursor-pointer border"
                  style={
                    isFollowingSeller
                      ? { backgroundColor: 'transparent', borderColor: config.primaryColor, color: config.textColor }
                      : {
                          backgroundColor: config.primaryColor,
                          borderColor: config.primaryColor,
                          color: isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
                        }
                  }
                >
                  {isFollowingSeller ? 'Following ✓' : '+ Follow Store'}
                </button>
              </div>
            </div>

            {/* Storefront Information Tabs (Items · Upcoming Streams · Past Streams · Following & About) */}
            <div className={`flex items-center gap-2 overflow-x-auto pt-2 border-t ${subtleBorderClass}`}>
              {[
                { id: 'items' as const, label: `Items (${sellerInventory.length})` },
                { id: 'upcoming' as const, label: 'Upcoming Streams (2)' },
                { id: 'past' as const, label: 'Past Streams (3)' },
                { id: 'about' as const, label: 'Following & About' },
              ].map((t) => {
                const active = storefrontTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setStorefrontTab(t.id)}
                    className="px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer border"
                    style={
                      active
                        ? {
                            backgroundColor: config.primaryColor,
                            borderColor: config.primaryColor,
                            color: isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
                          }
                        : {
                            backgroundColor: 'transparent',
                            borderColor: darkCanvas ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)',
                            color: config.textColor,
                          }
                    }
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Upcoming Streams Panel */}
            {storefrontTab === 'upcoming' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                {[
                  {
                    id: `up-${sellerHandleDisplay}-1`,
                    title: `${config.storeName} Weekend Live Auction`,
                    startsAt: 'Friday · 19:00 SAST',
                    lots: '18 curated lots · R50 start',
                  },
                  {
                    id: `up-${sellerHandleDisplay}-2`,
                    title: `${config.storeName} Archive & Clearout Stream`,
                    startsAt: 'Sunday · 16:00 SAST',
                    lots: '12 exclusive studio pieces',
                  },
                ].map((up) => {
                  const reminded = Boolean(remindedUpcomingIds[up.id]);
                  return (
                    <div
                      key={up.id}
                      className={`p-4 rounded-2xl border ${subtleBorderClass} flex items-center justify-between gap-3 text-left`}
                    >
                      <div className="space-y-1 min-w-0">
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider opacity-70">
                          <Clock className="w-3 h-3" />
                          {up.startsAt}
                        </span>
                        <h4 className="text-sm font-black truncate">{up.title}</h4>
                        <p className="text-xs opacity-65">{up.lots}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setRemindedUpcomingIds((prev) => ({ ...prev, [up.id]: !prev[up.id] }));
                          showToast(
                            !reminded ? `Reminder set for "${up.title}"!` : 'Reminder removed',
                            'notifications_active'
                          );
                        }}
                        className="px-3.5 py-2 rounded-full text-xs font-black shrink-0 cursor-pointer"
                        style={{
                          backgroundColor: reminded ? config.accentColor : config.primaryColor,
                          color: isLightHex(reminded ? config.accentColor : config.primaryColor)
                            ? '#0A0A0A'
                            : '#FFFFFF',
                        }}
                      >
                        {reminded ? 'Reminder Set ✓' : 'Notify Me'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Past Streams Panel */}
            {storefrontTab === 'past' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                {[
                  {
                    id: 'past-1',
                    title: 'Midweek Studio Drop',
                    date: '3 days ago',
                    stats: '1.8K viewers · 14 lots sold',
                  },
                  {
                    id: 'past-2',
                    title: 'Collector Showcase Live',
                    date: '1 week ago',
                    stats: '2.4K viewers · 21 lots sold',
                  },
                  {
                    id: 'past-3',
                    title: 'First Launch Live Room',
                    date: '2 weeks ago',
                    stats: '1.1K viewers · 9 lots sold',
                  },
                ].map((ps) => (
                  <div
                    key={ps.id}
                    className={`p-4 rounded-2xl border ${subtleBorderClass} space-y-1.5 text-left`}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">{ps.date}</p>
                    <h4 className="text-sm font-black">{ps.title}</h4>
                    <p className="text-xs opacity-75">{ps.stats}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Following & About Panel */}
            {storefrontTab === 'about' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1 text-left">
                <div className={`p-4 rounded-2xl border ${subtleBorderClass} space-y-2`}>
                  <h4 className="text-xs font-black uppercase tracking-wider opacity-70">
                    About {config.storeName}
                  </h4>
                  <p className="text-xs sm:text-sm opacity-80 leading-relaxed break-words [overflow-wrap:anywhere]">
                    {config.bio ||
                      'Independent South African seller verified on Blaka. Every item ships with tracked PUDO or The Courier Guy delivery and full ZAR escrow protection.'}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-bold opacity-75">
                    <span>• South Africa (ZAR)</span>
                    <span>• PUDO &amp; Courier Guy</span>
                    <span>• 48h Dispatch SLA</span>
                  </div>
                </div>

                <div className={`p-4 rounded-2xl border ${subtleBorderClass} space-y-2.5`}>
                  <h4 className="text-xs font-black uppercase tracking-wider opacity-70">
                    Creators {config.storeName} Follows
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {['@lwazi_cpt', '@zanele_art', '@kagiso_tech', '@sipho_vault', '@naledi_archive'].map(
                      (h) => (
                        <span
                          key={h}
                          className={`px-3 py-1 rounded-full border ${subtleBorderClass} text-xs font-bold`}
                        >
                          {h}
                        </span>
                      )
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* =============================================================== */}
        {/* CURATED SECTION SHELVES (When viewing "All" & sections enabled) */}
        {/* =============================================================== */}
        {activeSection === 'all' && sellerInventory.length > 0 && enabledSections.length > 0 && (
          <div className="max-w-7xl mx-auto px-5 sm:px-10 pt-8 space-y-12">
            {enabledSections.slice(0, 2).map((sec, idx) => {
              const secItems = getItemsForCollection(sellerInventory, sec.tag).slice(0, 4);
              if (secItems.length === 0) return null;
              return (
                <React.Fragment key={sec.tag}>
                  <div className="space-y-4">
                    <div className="flex items-end justify-between gap-4">
                      <div className="text-left">
                        <h2 className={`text-xl sm:text-2xl font-black tracking-tight ${fontClasses.display}`}>
                          {sec.label}
                        </h2>
                        <p className={`text-xs mt-0.5 ${mutedTextClass}`}>{sec.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => scrollToCatalog(sec.tag)}
                        className="text-xs font-bold underline underline-offset-4 cursor-pointer shrink-0"
                      >
                        View all
                      </button>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
                      {secItems.map((item) => renderProductCard(item))}
                    </div>
                  </div>

                  {/* Mid-page Editorial Campaign Banner (matches Elevn / Lookbook layouts) */}
                  {idx === 0 && secondaryArt && (config.templateId === 'elevn' || config.templateId === 'moon') && (
                    <div className="relative rounded-3xl overflow-hidden aspect-[21/7] min-h-[200px] bg-neutral-900">
                      <img
                        src={secondaryArt}
                        alt={`${config.storeName} campaign`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent p-6 sm:p-10 flex flex-col justify-center items-start text-left text-white">
                        <span className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-80">
                          {config.storeName} Archive
                        </span>
                        <h3 className={`text-2xl sm:text-4xl font-black mt-1 max-w-md ${fontClasses.display}`}>
                          {config.tagline || 'Curated Capsule Collection'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => scrollToCatalog('all')}
                          className="mt-4 px-5 py-2.5 rounded-full bg-white text-[#111111] text-xs font-bold cursor-pointer"
                        >
                          Explore Full Catalog
                        </button>
                      </div>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        )}

        {/* =============================================================== */}
        {/* MAIN FILTERABLE STORE CATALOG                                   */}
        {/* =============================================================== */}
        <section ref={catalogRef} className="max-w-7xl mx-auto px-5 sm:px-10 py-12 space-y-6">
          {/* Filter & Section Bar */}
          <div className={`pb-4 border-b ${subtleBorderClass} flex flex-col lg:flex-row lg:items-center justify-between gap-4`}>
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1 lg:pb-0">
              <button
                type="button"
                onClick={() => setActiveSection('all')}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition-colors"
                style={
                  activeSection === 'all'
                    ? {
                        backgroundColor: config.primaryColor,
                        color: isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
                      }
                    : { backgroundColor: darkCanvas ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }
                }
              >
                All ({sellerInventory.length})
              </button>
              {enabledSections.map((sec) => (
                <button
                  key={sec.tag}
                  type="button"
                  onClick={() => setActiveSection(sec.tag)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition-colors"
                  style={
                    activeSection === sec.tag
                      ? {
                          backgroundColor: config.primaryColor,
                          color: isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
                        }
                      : { backgroundColor: darkCanvas ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }
                  }
                >
                  {sec.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border ${subtleBorderClass}`}>
                <Search className="w-3.5 h-3.5 opacity-60" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pieces..."
                  className="bg-transparent text-xs outline-none w-32 sm:w-44"
                />
              </div>

              {uniqueCategories.length > 2 && (
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className={`px-3 py-1.5 rounded-lg border ${subtleBorderClass} text-xs font-semibold bg-transparent outline-none cursor-pointer`}
                >
                  {uniqueCategories.map((c) => (
                    <option key={c} value={c} className="text-black bg-white">
                      {c}
                    </option>
                  ))}
                </select>
              )}

              <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border ${subtleBorderClass}`}>
                <SlidersHorizontal className="w-3.5 h-3.5 opacity-60" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-transparent text-xs font-semibold outline-none cursor-pointer"
                >
                  <option value="featured" className="text-black bg-white">Featured</option>
                  <option value="price-asc" className="text-black bg-white">Price: Low to High</option>
                  <option value="price-desc" className="text-black bg-white">Price: High to Low</option>
                </select>
              </div>

              <div className="hidden md:flex items-center gap-1">
                {([3, 4] as const).map((cols) => (
                  <button
                    key={cols}
                    type="button"
                    onClick={() => setGridCols(cols)}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-mono font-bold border ${subtleBorderClass} cursor-pointer ${
                      gridCols === cols ? 'opacity-100' : 'opacity-45'
                    }`}
                  >
                    {cols}×
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Product Grid or Clean Empty State */}
          {filteredItems.length === 0 ? (
            <div className={`rounded-3xl border border-dashed ${subtleBorderClass} p-12 text-center space-y-3`}>
              <Sparkles className="w-8 h-8 mx-auto opacity-40" />
              <h3 className="text-base font-black">
                {sellerInventory.length === 0
                  ? `${config.storeName} is preparing its first drop`
                  : 'No items match this section or filter'}
              </h3>
              <p className={`text-xs max-w-md mx-auto ${mutedTextClass}`}>
                {sellerInventory.length === 0
                  ? 'Once items are added to inventory, they will showcase right here in this custom storefront layout.'
                  : 'Try switching back to All or clearing your search filter.'}
              </p>
              {activeSection !== 'all' && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('all');
                    setSelectedCategory('All');
                    setSearchQuery('');
                  }}
                  className="px-5 py-2.5 rounded-full text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: config.primaryColor,
                    color: isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
                  }}
                >
                  Show All Items
                </button>
              )}
            </div>
          ) : (
            <div
              className={`grid grid-cols-2 gap-4 sm:gap-6 ${
                gridCols === 3 ? 'md:grid-cols-3' : 'md:grid-cols-3 lg:grid-cols-4'
              }`}
            >
              {filteredItems.map((item) => renderProductCard(item))}
            </div>
          )}
        </section>
      </div>

      {/* ================================================================= */}
      {/* STANDALONE STORE FOOTER (Independent Brand Footer)                */}
      {/* ================================================================= */}
      <footer
        className="w-full py-12 px-5 sm:px-10 border-t"
        style={{
          backgroundColor: darkCanvas ? '#050505' : '#111111',
          color: '#FFFFFF',
          borderColor: 'rgba(255,255,255,0.1)',
        }}
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 text-left">
          <div className="md:col-span-5 space-y-3">
            <StoreLogoMark inverted={true} />
            <p className="text-xs text-white/70 leading-relaxed max-w-sm break-words [overflow-wrap:anywhere]">
              {config.bio || config.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-white/60 pt-1">
              {config.instagramHandle && <span>IG: {config.instagramHandle}</span>}
              {config.tiktokHandle && <span>TikTok: {config.tiktokHandle}</span>}
              {config.websiteUrl && (
                <a
                  href={config.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-white"
                >
                  Website
                </a>
              )}
            </div>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <h4 className="text-xs font-black uppercase tracking-wider text-white/80">
              Shop Sections
            </h4>
            <div className="flex flex-col items-start gap-2 text-xs text-white/65">
              <button
                type="button"
                onClick={() => scrollToCatalog('all')}
                className="hover:text-white cursor-pointer"
              >
                All Products
              </button>
              {enabledSections.map((sec) => (
                <button
                  key={sec.tag}
                  type="button"
                  onClick={() => scrollToCatalog(sec.tag)}
                  className="hover:text-white cursor-pointer"
                >
                  {sec.label}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h4 className="text-xs font-black uppercase tracking-wider text-white/80">
              Delivery &amp; Trust
            </h4>
            <p className="text-xs text-white/65 leading-relaxed">
              Every order ships nationwide via PUDO Smart Locker or The Courier Guy with ZAR escrow buyer protection.
            </p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-10 pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-white/50">
          <span>
            © {new Date().getFullYear()} {config.storeName}. All rights reserved.
          </span>
          <button
            type="button"
            onClick={onBack}
            className="text-white/65 hover:text-white underline underline-offset-4 cursor-pointer self-start sm:self-auto"
          >
            Powered by Blaka · Return to Marketplace
          </button>
        </div>
      </footer>

      {/* ================================================================= */}
      {/* SELLER OWNER FLOATING QUICK-EDIT BAR (Only visible to owner)      */}
      {/* ================================================================= */}
      {isOwnStorefront && (onOpenCustomizeStorefront || onOpenItemAnalytics) && (
        <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2 bg-[#0A0A0A] text-white px-3 py-2 rounded-full shadow-2xl border border-white/15">
          {onOpenCustomizeStorefront && (
            <button
              type="button"
              onClick={onOpenCustomizeStorefront}
              className="px-3 py-1.5 rounded-full bg-[#7CE84E] hover:bg-white text-[#0A0A0A] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Customize Store</span>
            </button>
          )}
          {onOpenItemAnalytics && (
            <button
              type="button"
              onClick={() => onOpenItemAnalytics()}
              className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Analytics</span>
            </button>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* PRODUCT DETAIL MODAL                                              */}
      {/* ================================================================= */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="bg-white text-[#0A0A0A] rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl grid grid-cols-1 sm:grid-cols-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-square sm:aspect-auto bg-neutral-100 relative">
              {selectedItem.imageUrl ? (
                <img
                  src={selectedItem.imageUrl}
                  alt={selectedItem.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-black text-2xl text-neutral-400">
                  {selectedItem.title.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            <div className="p-6 flex flex-col justify-between gap-4 text-left">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold text-neutral-500 block">
                      {config.storeName} · {selectedItem.category}
                    </span>
                    <h3 className="text-lg font-black text-[#0A0A0A] mt-0.5 leading-snug">
                      {selectedItem.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center cursor-pointer shrink-0"
                    aria-label="Close item"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-2xl font-black font-mono tabular-nums text-[#0A0A0A]">
                  R {selectedItem.price.toLocaleString()}
                </p>

                <p className="text-xs text-neutral-600 leading-relaxed">
                  {selectedItem.description ||
                    'Verified piece available directly from this independent studio with ZAR escrow protection.'}
                </p>

                <div className="text-xs text-neutral-500 space-y-1 pt-2 border-t border-neutral-100">
                  <div>Format: {selectedItem.listingType === 'auction' ? 'Live Auction Lot' : 'Direct Buy Now'}</div>
                  <div>Fulfillment: PUDO Smart Locker or The Courier Guy</div>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleBuyItemNow(selectedItem)}
                  className="w-full py-3 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: config.primaryColor,
                    color: isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
                  }}
                >
                  Buy Now · R {selectedItem.price.toLocaleString()}
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={(e) => handleAddToBag(selectedItem, e)}
                    className="py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-[#0A0A0A] text-xs font-bold cursor-pointer"
                  >
                    Add to Bag
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleShareItem(selectedItem, e)}
                    className="py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-[#0A0A0A] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </button>
                </div>
                {isOwnStorefront && onOpenItemAnalytics && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = selectedItem.id;
                      setSelectedItem(null);
                      onOpenItemAnalytics(targetId);
                    }}
                    className="w-full py-2 text-xs font-bold text-[#14532D] hover:underline cursor-pointer"
                  >
                    Open Item Analytics Details →
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SHOPPING BAG SLIDE-OVER DRAWER                                    */}
      {/* ================================================================= */}
      {isBagOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex justify-end"
          onClick={() => setIsBagOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white text-[#0A0A0A] h-full flex flex-col justify-between shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-neutral-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black">{config.storeName} Bag</h3>
                <p className="text-xs text-neutral-500">
                  {bagItems.length} {bagItems.length === 1 ? 'item' : 'items'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsBagOpen(false)}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center cursor-pointer"
                aria-label="Close bag"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {bagItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-neutral-500 space-y-2">
                  <ShoppingBag className="w-8 h-8 opacity-35" />
                  <p className="text-sm font-bold text-neutral-700">Your bag is empty</p>
                  <p className="text-xs">Explore the catalog and add pieces to checkout.</p>
                </div>
              ) : (
                bagItems.map((it) => (
                  <div
                    key={it.id}
                    className="p-3 rounded-2xl border border-neutral-200 flex items-center gap-3 text-left"
                  >
                    <img
                      src={it.imageUrl}
                      alt={it.title}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-xl object-cover bg-neutral-100 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold truncate">{it.title}</h4>
                      <p className="text-xs font-mono font-black mt-0.5">
                        R {it.price.toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBagItems((prev) => prev.filter((b) => b.id !== it.id))}
                      className="text-xs text-neutral-400 hover:text-red-600 cursor-pointer px-1"
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="p-5 border-t border-neutral-200 space-y-3 bg-neutral-50">
              {config.promoCode && config.discountPercent && bagItems.length > 0 && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder={`Promo code (${config.promoCode})`}
                    className="flex-1 px-3 py-2 rounded-xl border border-neutral-300 bg-white text-xs font-mono uppercase outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (promoInput.trim().toUpperCase() === config.promoCode) {
                        setAppliedPromo(true);
                        showToast(`Promo ${config.promoCode} applied (${config.discountPercent}% off)!`, 'check_circle');
                      } else {
                        showToast('Invalid promo code for this store.', 'error');
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-neutral-900 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                  >
                    {appliedPromo ? <Check className="w-3.5 h-3.5" /> : null}
                    <span>{appliedPromo ? 'Applied' : 'Apply'}</span>
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between text-sm font-black">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">
                  R{' '}
                  {(appliedPromo && config.discountPercent
                    ? Math.round(
                        bagItems.reduce((s, i) => s + i.price, 0) *
                          (1 - config.discountPercent / 100)
                      )
                    : bagItems.reduce((s, i) => s + i.price, 0)
                  ).toLocaleString()}
                </span>
              </div>

              <button
                type="button"
                disabled={bagItems.length === 0}
                onClick={handleCheckoutBag}
                className="w-full py-3.5 rounded-xl text-xs font-black uppercase tracking-wider disabled:opacity-40 cursor-pointer"
                style={{
                  backgroundColor: config.primaryColor,
                  color: isLightHex(config.primaryColor) ? '#0A0A0A' : '#FFFFFF',
                }}
              >
                Checkout Safely in ZAR
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
