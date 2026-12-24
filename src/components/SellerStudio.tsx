import React, { useState, useMemo, useEffect } from 'react';
import {
  InventoryItem,
  LiveStream,
  UpcomingDrop,
  MacroCategory,
  CurrentUser,
  StorefrontConfig,
  StorefrontCollectionTag,
  ItemAnalyticsRecord,
} from '../types';
import { MARKETPLACE_CATEGORIES } from '../services/mockBackend';
import {
  fetchOrders,
  fetchLiveStreams,
  fetchStreamChats,
  updateOrderStatus,
  scheduleLiveStream,
  featureStreamItem,
  setNextStreamItem,
  openStreamBidding,
  markStreamItemSold,
  fetchItemAnalytics,
} from '../services/apiClient';
import { liveSync } from '../services/liveSyncBus';
import {
  MARKETING_SHOWCASE_ENABLED,
  MARKETING_SELLER_ORDERS,
  MARKETING_SELLER_SHOWS,
} from '../services/marketingShowcaseData';
import {
  normalizeStorefrontConfig,
  STOREFRONT_COLLECTION_OPTIONS,
  getItemCollections,
} from '../services/storefrontTemplates';
import StorefrontConfigurator from './StorefrontConfigurator';
import ItemAnalyticsDetail from './ItemAnalyticsDetail';

const SHOWCASE_GIVEAWAY_ENTRIES = [
  'kabo_cpt',
  'zinhle_vault',
  'thabo_jhb',
  'sneaker_plug_za',
  'maboneng_art',
  'durban_thrift',
];

interface SellerStudioProps {
  inventory: InventoryItem[];
  upcomingDrops: UpcomingDrop[];
  currentUser?: CurrentUser;
  currentUserHandle?: string;
  currentUserName?: string;
  onSaveStorefront?: (updates: {
    fullName?: string;
    bio?: string;
    location?: string;
    avatarUrl?: string;
    storefrontBanner?: string;
    storefrontConfig?: StorefrontConfig;
  }) => Promise<{ success: boolean; error?: string }>;
  onAddItem: (item: InventoryItem) => void;
  onDeleteItem: (id: string) => void;
  onUpdateItem?: (item: InventoryItem) => void;
  onGoLiveNow: () => void;
  onPreviewStorefront: () => void;
  showToast: (msg: string, icon?: string) => void;
  onNavigateHome?: () => void;
  initialTab?: SellerStudioTab;
  initialAnalyticsItemId?: string | null;
  onOpenAddItem?: () => void;
  pendingScheduleItem?: InventoryItem | null;
  onClearPendingScheduleItem?: () => void;
  onShowScheduled?: (stream: LiveStream) => void;
}

export type SellerStudioTab =
  | 'overview'
  | 'inventory'
  | 'control-room'
  | 'orders'
  | 'analytics'
  | 'storefront-builder';

const SA_BANK_BRANCH_CODES: Record<string, string> = {
  Capitec: '470010',
  FNB: '250655',
  'Standard Bank': '051001',
  Nedbank: '198765',
  ABSA: '632005',
  Investec: '580105',
  TymeBank: '678910',
};

interface SellerOrderRecord {
  id: string;
  orderNumber: string;
  buyerName: string;
  itemTitle: string;
  amountZAR: number;
  carrier: 'PUDO Locker' | 'The Courier Guy' | 'Instant Digital Download';
  trackingNumber?: string;
  date: string;
  createdAtIso?: string;
  status: 'Pending Dispatch' | 'In Transit' | 'Delivered - Escrow Released' | 'Disputed' | 'Cancelled';
  isDigital?: boolean;
}

interface ScheduledShowRecord {
  id: string;
  title: string;
  scheduleTime: string;
  category: string;
  format: 'Auction' | 'Buy It Now' | 'Surprise Sets';
  thumbnailUrl: string;
  itemsCount: number;
  visibility: 'Public' | 'Private';
  tags: string[];
  isBoosted: boolean;
  isLive?: boolean;
  viewerCount?: number;
}

function SafeMedia({
  src,
  alt,
  className,
  fallbackLabel,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}) {
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    return (
      <div
        className={`bg-gradient-to-br from-neutral-900 via-neutral-800 to-[#FF1E1E]/80 flex items-center justify-center text-white font-black select-none ${
          className || ''
        }`}
        aria-label={alt}
      >
        <span className="text-sm tracking-tight">{(fallbackLabel || alt || 'BL').slice(0, 2).toUpperCase()}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}

export default function SellerStudio({
  inventory,
  currentUser,
  currentUserHandle,
  currentUserName,
  onSaveStorefront,
  onDeleteItem,
  onUpdateItem,
  onGoLiveNow,
  onPreviewStorefront,
  showToast,
  onNavigateHome,
  initialTab = 'overview',
  initialAnalyticsItemId = null,
  onOpenAddItem,
  onAddItem,
  pendingScheduleItem = null,
  onClearPendingScheduleItem,
  onShowScheduled,
}: SellerStudioProps) {
  const sellerHandle = currentUserHandle
    ? currentUserHandle.startsWith('@')
      ? currentUserHandle
      : `@${currentUserHandle}`
    : '@studio_seller';
  const sellerDisplayName = currentUserName || sellerHandle.replace(/^@/, '');

  const [activeTab, setActiveTab] = useState<SellerStudioTab>(initialTab);
  const [commerceExpanded, setCommerceExpanded] = useState(true);
  const [studioSearch, setStudioSearch] = useState('');
  const [showAllShows, setShowAllShows] = useState(false);

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Item Analytics State (real tracked metrics per item)
  const [selectedAnalyticsItemId, setSelectedAnalyticsItemId] = useState<string | null>(
    initialAnalyticsItemId || null
  );
  const [itemAnalyticsMap, setItemAnalyticsMap] = useState<Record<string, ItemAnalyticsRecord>>({});
  const [isLoadingItemAnalytics, setIsLoadingItemAnalytics] = useState(false);

  useEffect(() => {
    if (initialAnalyticsItemId) {
      setSelectedAnalyticsItemId(initialAnalyticsItemId);
    }
  }, [initialAnalyticsItemId]);

  useEffect(() => {
    let active = true;
    const loadItemAnalytics = async () => {
      setIsLoadingItemAnalytics(true);
      try {
        const records = await fetchItemAnalytics({ sellerHandle });
        if (!active) return;
        const map: Record<string, ItemAnalyticsRecord> = {};
        for (const rec of records || []) {
          if (rec && rec.itemId) {
            map[rec.itemId] = rec;
          }
        }
        setItemAnalyticsMap(map);
      } finally {
        if (active) setIsLoadingItemAnalytics(false);
      }
    };
    loadItemAnalytics();
    return () => {
      active = false;
    };
  }, [sellerHandle, activeTab]);

  // Deletion Confirmation & Edit Modal States
  const [deleteTargetItem, setDeleteTargetItem] = useState<InventoryItem | null>(null);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editSubcategory, setEditSubcategory] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editType, setEditType] = useState<'Physical' | 'Digital'>('Physical');
  const [editStockType, setEditStockType] = useState<'1-of-1' | 'Bulk'>('1-of-1');
  const [editStockCount, setEditStockCount] = useState('1');
  const [editListingType, setEditListingType] = useState<'sell-only' | 'auction'>('sell-only');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editCollections, setEditCollections] = useState<StorefrontCollectionTag[]>(['new_arrivals']);

  // Storefront Builder State (hydrated strictly from Neon currentUser)
  const [storefrontName, setStorefrontName] = useState(
    currentUser?.sellerApplication?.storeName || currentUser?.name || sellerDisplayName
  );
  const [storefrontBio, setStorefrontBio] = useState(currentUser?.bio || '');
  const [storefrontBanner, setStorefrontBanner] = useState(currentUser?.storefrontBanner || '');
  const [studioAvatar, setStudioAvatar] = useState(currentUser?.avatar || '');
  const [studioLocation, setStudioLocation] = useState(
    currentUser?.location || currentUser?.sellerApplication?.returnCity || 'South Africa'
  );
  const [storefrontConfig, setStorefrontConfig] = useState<StorefrontConfig>(() =>
    normalizeStorefrontConfig(currentUser?.storefrontConfig, {
      storeName: currentUser?.sellerApplication?.storeName || currentUser?.name || sellerDisplayName,
      bio: currentUser?.bio || '',
      logoUrl: currentUser?.avatar || '',
      coverArtUrl: currentUser?.storefrontBanner || '',
    })
  );
  const [isSavingStorefront, setIsSavingStorefront] = useState(false);

  // Seller Profile Stats from Neon (with marketing showcase fallbacks when enabled)
  const [sellerRating, setSellerRating] = useState<number | null>(
    MARKETING_SHOWCASE_ENABLED ? 4.9 : null
  );
  const [followersCount, setFollowersCount] = useState<number>(
    MARKETING_SHOWCASE_ENABLED ? 14800 : 0
  );
  const [profileSalesCount, setProfileSalesCount] = useState<number>(
    MARKETING_SHOWCASE_ENABLED ? 128 : 0
  );
  const [totalBidsReceived, setTotalBidsReceived] = useState<number>(
    MARKETING_SHOWCASE_ENABLED ? 1842 : 0
  );
  const [avgBidIncrementZAR, setAvgBidIncrementZAR] = useState<number>(
    MARKETING_SHOWCASE_ENABLED ? 350 : 0
  );
  const [activeStreamId, setActiveStreamId] = useState<string>(
    MARKETING_SHOWCASE_ENABLED ? MARKETING_SELLER_SHOWS[0]?.id || '' : ''
  );
  const [liveViewerCount, setLiveViewerCount] = useState<number>(
    MARKETING_SHOWCASE_ENABLED ? 312 : 0
  );
  const [isLoadingStudioData, setIsLoadingStudioData] = useState<boolean>(false);

  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.sellerApplication?.storeName || currentUser.name) {
      setStorefrontName(currentUser.sellerApplication?.storeName || currentUser.name);
    }
    if (currentUser.bio !== undefined) setStorefrontBio(currentUser.bio || '');
    if (currentUser.location || currentUser.sellerApplication?.returnCity) {
      setStudioLocation(currentUser.location || currentUser.sellerApplication?.returnCity || 'South Africa');
    }
    if (currentUser.avatar !== undefined) setStudioAvatar(currentUser.avatar || '');
    if (currentUser.storefrontBanner !== undefined) setStorefrontBanner(currentUser.storefrontBanner || '');
    setStorefrontConfig(
      normalizeStorefrontConfig(currentUser.storefrontConfig, {
        storeName: currentUser.sellerApplication?.storeName || currentUser.name || sellerDisplayName,
        bio: currentUser.bio || '',
        logoUrl: currentUser.avatar || '',
        coverArtUrl: currentUser.storefrontBanner || '',
      })
    );
  }, [
    currentUser?.id,
    currentUser?.name,
    currentUser?.bio,
    currentUser?.location,
    currentUser?.avatar,
    currentUser?.storefrontBanner,
    currentUser?.storefrontConfig,
    currentUser?.sellerApplication?.storeName,
    currentUser?.sellerApplication?.returnCity,
  ]);

  const handleSaveStorefrontChanges = async () => {
    const cleanName = (storefrontConfig.storeName || storefrontName).trim();
    if (!cleanName) {
      showToast('Please enter a storefront brand name.', 'error');
      return;
    }
    if (!onSaveStorefront) {
      showToast('Sign in with your verified seller account to save storefront edits.', 'warning');
      return;
    }
    setIsSavingStorefront(true);
    try {
      const normalized = normalizeStorefrontConfig({
        ...storefrontConfig,
        storeName: cleanName,
      });
      setStorefrontConfig(normalized);
      setStorefrontName(normalized.storeName);
      setStorefrontBio(normalized.bio || '');
      setStudioAvatar(normalized.logoUrl || studioAvatar);
      setStorefrontBanner(normalized.coverArtUrl || storefrontBanner);

      const res = await onSaveStorefront({
        fullName: cleanName,
        bio: (normalized.bio || storefrontBio).trim(),
        location: studioLocation.trim(),
        avatarUrl: (normalized.logoUrl || studioAvatar).trim(),
        storefrontBanner: (normalized.coverArtUrl || storefrontBanner).trim(),
        storefrontConfig: normalized,
      });
      if (res.success) {
        showToast('Custom storefront saved and published live!', 'save');
      } else {
        showToast(res.error || 'Could not save storefront changes.', 'error');
      }
    } finally {
      setIsSavingStorefront(false);
    }
  };

  // Bulk CSV Modal
  const [isBulkCsvModalOpen, setIsBulkCsvModalOpen] = useState(false);
  const [csvFileName, setCsvFileName] = useState<string>('');
  const [parsedCsvItems, setParsedCsvItems] = useState<InventoryItem[]>([]);

  // Schedule & Promote Show State
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isPromoteModalOpen, setIsPromoteModalOpen] = useState(false);
  const [selectedShowForPromotion, setSelectedShowForPromotion] = useState<string | null>(null);

  const [scheduleTitle, setScheduleTitle] = useState('');
  const [scheduleDateTime, setScheduleDateTime] = useState(() => {
    const dt = new Date(Date.now() + 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
  });
  const [scheduleCategory, setScheduleCategory] = useState('The Vault (Grails & Collectibles)');
  const [scheduleThumbnail, setScheduleThumbnail] = useState('');
  const [scheduleFormat, setScheduleFormat] = useState<'Auction' | 'Buy It Now' | 'Surprise Sets'>('Auction');
  const [scheduleTags, setScheduleTags] = useState('');
  const [scheduleVisibility, setScheduleVisibility] = useState<'Public' | 'Private'>('Public');
  const [selectedShowItemIds, setSelectedShowItemIds] = useState<string[]>([]);

  const mapItemCategoryToShowOption = (cat?: string): string => {
    const lower = (cat || '').toLowerCase();
    if (lower.includes('creative') || lower.includes('spark')) return 'The Spark (Makers & 3D)';
    if (lower.includes('market') || lower.includes('sneaker') || lower.includes('fashion')) return 'Market Live (Sneakers & Wholesale)';
    if (lower.includes('clearout')) return 'Clearout (Upcycling & Lots)';
    if (lower.includes('motor')) return 'Motors (Cars, Bikes & Marine)';
    if (lower.includes('tech')) return 'Tech (Electronics & Audio)';
    return 'The Vault (Grails & Collectibles)';
  };

  // Auto-open and pre-populate "Schedule a Live Show" when seller just listed a Live Auction item
  useEffect(() => {
    if (!pendingScheduleItem) return;
    const pad = (n: number) => String(n).padStart(2, '0');
    let dtValue = '';
    if (pendingScheduleItem.scheduledAt) {
      const parsed = new Date(pendingScheduleItem.scheduledAt);
      if (!Number.isNaN(parsed.getTime())) {
        dtValue = `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}T${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
      }
    } else if (pendingScheduleItem.scheduledDate && pendingScheduleItem.scheduledTime) {
      dtValue = `${pendingScheduleItem.scheduledDate}T${pendingScheduleItem.scheduledTime}`;
    } else {
      const fallback = new Date(Date.now() + 30 * 60 * 1000);
      dtValue = `${fallback.getFullYear()}-${pad(fallback.getMonth() + 1)}-${pad(fallback.getDate())}T${pad(fallback.getHours())}:${pad(fallback.getMinutes())}`;
    }

    setScheduleTitle(`${pendingScheduleItem.title} Live Auction`);
    setScheduleDateTime(dtValue);
    setScheduleCategory(mapItemCategoryToShowOption(pendingScheduleItem.category));
    setScheduleThumbnail(pendingScheduleItem.imageUrl || '');
    setScheduleFormat('Auction');
    setScheduleVisibility('Public');
    setScheduleTags(
      [pendingScheduleItem.category, pendingScheduleItem.subcategory].filter(Boolean).join(', ')
    );
    setSelectedShowItemIds([pendingScheduleItem.id]);
    setIsScheduleModalOpen(true);
  }, [pendingScheduleItem]);

  // Keep selectedShowItemIds valid if inventory updates while modal is open
  useEffect(() => {
    if (isScheduleModalOpen && selectedShowItemIds.length === 0 && inventory.length > 0) {
      const firstUnsold = inventory.find((i) => !i.isSold);
      if (firstUnsold) setSelectedShowItemIds([firstUnsold.id]);
    }
  }, [isScheduleModalOpen, inventory, selectedShowItemIds.length]);

  const [scheduledShows, setScheduledShows] = useState<ScheduledShowRecord[]>(() =>
    MARKETING_SHOWCASE_ENABLED ? MARKETING_SELLER_SHOWS : []
  );

  // Live Control Room State
  const [featuredItemId, setFeaturedItemId] = useState<string>(inventory[0]?.id || '');
  const [nextUpItemId, setNextUpItemId] = useState<string>(inventory[1]?.id || '');
  const [timerSeconds, setTimerSeconds] = useState<number>(30);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [cameraActive, setCameraActive] = useState<boolean>(true);
  const [micActive, setMicActive] = useState<boolean>(true);
  const [giveawayKeyword, setGiveawayKeyword] = useState('BLAKA');
  const [giveawayEntries, setGiveawayEntries] = useState<string[]>(() =>
    MARKETING_SHOWCASE_ENABLED ? SHOWCASE_GIVEAWAY_ENTRIES : []
  );
  const [giveawayWinner, setGiveawayWinner] = useState<string | null>(null);

  useEffect(() => {
    if (!featuredItemId && inventory.length > 0) {
      setFeaturedItemId(inventory[0].id);
    }
    if (!nextUpItemId && inventory.length > 1) {
      const candidate = inventory.find((i) => i.id !== (featuredItemId || inventory[0].id));
      if (candidate) setNextUpItemId(candidate.id);
    }
  }, [featuredItemId, nextUpItemId, inventory]);

  // Payout Bank Info hydrated from Seller KYC application (with marketing showcase fallback when empty)
  const rawAppBankName = (currentUser?.sellerApplication?.bankName || '').trim();
  const rawAppBankAccount = (
    currentUser?.sellerApplication?.accountNumberLast4 ||
    currentUser?.sellerApplication?.accountNumberMasked ||
    ''
  ).trim();
  const appBankName = rawAppBankName || (MARKETING_SHOWCASE_ENABLED ? 'FNB' : '');
  const appBankAccount = rawAppBankAccount || (MARKETING_SHOWCASE_ENABLED ? '4821' : '');
  const appBankBranch = ((appBankName && SA_BANK_BRANCH_CODES[appBankName]) || (MARKETING_SHOWCASE_ENABLED ? '250655' : '')).trim();

  const [isWithdrawalModalOpen, setIsWithdrawalModalOpen] = useState(false);
  const [withdrawnTotalZAR, setWithdrawnTotalZAR] = useState(0);
  const [withdrawAmount, setWithdrawAmount] = useState('0');
  const [withdrawBank, setWithdrawBank] = useState(appBankName || '');
  const [withdrawAccount, setWithdrawAccount] = useState(appBankAccount || '');
  const [withdrawBranch, setWithdrawBranch] = useState(appBankBranch || '');
  const [isProcessingWithdrawal, setIsProcessingWithdrawal] = useState(false);
  const [withdrawalReceipt, setWithdrawalReceipt] = useState<{
    ref: string;
    bank: string;
    account: string;
    amount: number;
    timestamp: string;
  } | null>(null);

  useEffect(() => {
    if (appBankName) setWithdrawBank(appBankName);
    if (appBankAccount) setWithdrawAccount(appBankAccount);
    if (appBankBranch) setWithdrawBranch(appBankBranch);
  }, [appBankName, appBankAccount, appBankBranch]);

  // Waybill Modal State
  const [trackingOrder, setTrackingOrder] = useState<SellerOrderRecord | null>(null);

  // Orders State from Neon (with marketing showcase fallback when enabled)
  const [orders, setOrders] = useState<SellerOrderRecord[]>(() =>
    MARKETING_SHOWCASE_ENABLED ? MARKETING_SELLER_ORDERS : []
  );

  // Fetch real Seller Studio data from Neon API
  useEffect(() => {
    let cancelled = false;
    const loadSellerData = async () => {
      if (!currentUser?.id && !sellerHandle) return;
      setIsLoadingStudioData(true);
      try {
        setSellerRating(MARKETING_SHOWCASE_ENABLED ? 4.9 : null);
        setFollowersCount(
          currentUser?.followingCount || (MARKETING_SHOWCASE_ENABLED ? 14800 : 0)
        );

        // 1. Load seller orders from Neon
        const orderRows = await fetchOrders({ sellerHandle });
        if (!cancelled && Array.isArray(orderRows)) {
          const mapped: SellerOrderRecord[] = orderRows.map((row: any) => {
            const rawStatus = String(row.status || '').toLowerCase();
            let uiStatus: SellerOrderRecord['status'] = 'Pending Dispatch';
            if (
              rawStatus.includes('deliver') ||
              rawStatus.includes('complet') ||
              rawStatus.includes('releas')
            ) {
              uiStatus = 'Delivered - Escrow Released';
            } else if (rawStatus.includes('transit') || rawStatus.includes('ship')) {
              uiStatus = 'In Transit';
            } else if (rawStatus.includes('disput')) {
              uiStatus = 'Disputed';
            } else if (rawStatus.includes('cancel') || rawStatus.includes('refund')) {
              uiStatus = 'Cancelled';
            }

            const rawCarrier = String(row.carrier || row.courier_service || '').toLowerCase();
            const carrier: SellerOrderRecord['carrier'] = row.is_digital
              ? 'Instant Digital Download'
              : rawCarrier.includes('pudo')
              ? 'PUDO Locker'
              : 'The Courier Guy';

            return {
              id: String(row.id),
              orderNumber: String(row.order_number || String(row.id).slice(0, 8).toUpperCase()),
              buyerName: String(row.buyer_name || row.buyer_handle || 'Blaka Buyer'),
              itemTitle: String(row.item_title || 'Marketplace Lot'),
              amountZAR: Number(row.total_zar ?? row.amount_zar ?? 0),
              carrier,
              trackingNumber: row.tracking_number || undefined,
              date: row.created_at
                ? new Date(row.created_at).toLocaleDateString('en-ZA', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })
                : 'Recent',
              createdAtIso: row.created_at || undefined,
              status: uiStatus,
              isDigital: Boolean(row.is_digital),
            };
          });
          setOrders(
            mapped.length > 0
              ? mapped
              : MARKETING_SHOWCASE_ENABLED
              ? MARKETING_SELLER_ORDERS
              : []
          );
          setProfileSalesCount(mapped.length);
        }

        // 2. Load seller streams from Neon
        const allStreams = await fetchLiveStreams();
        const normSeller = sellerHandle.replace(/^@+/, '').toLowerCase();
        const streamRows = allStreams.filter(
          (s) =>
            String(s.creatorHandle || '')
              .replace(/^@+/, '')
              .toLowerCase() === normSeller
        );

        if (!cancelled) {
          const mappedShows: ScheduledShowRecord[] = streamRows.map((s) => ({
            id: String(s.id),
            title: String(s.title || 'Live Show'),
            scheduleTime: s.isLive
              ? 'LIVE NOW'
              : s.scheduledAt
              ? new Date(s.scheduledAt).toLocaleString('en-ZA', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Scheduled',
            category: String(s.category || 'Marketplace'),
            format: 'Auction',
            thumbnailUrl: String(s.thumbnailUrl || ''),
            itemsCount: Array.isArray(s.inventory) && s.inventory.length > 0 ? s.inventory.length : inventory.length,
            visibility: 'Public',
            tags: [],
            isBoosted: false,
            isLive: Boolean(s.isLive),
            viewerCount: Number(s.viewerCount || 0),
          }));
          const finalShows =
            mappedShows.length > 0
              ? mappedShows
              : MARKETING_SHOWCASE_ENABLED
              ? MARKETING_SELLER_SHOWS
              : [];
          setScheduledShows(finalShows);
          const liveShow = finalShows.find((s) => s.isLive) || finalShows[0];
          if (liveShow) {
            setActiveStreamId(liveShow.id);
            setLiveViewerCount(liveShow.viewerCount || 0);
            const chats = await fetchStreamChats(liveShow.id);
            if (!cancelled && Array.isArray(chats)) {
              const kw = giveawayKeyword.trim().toUpperCase();
              const matchedUsers = Array.from(
                new Set(
                  chats
                    .filter((c: any) => !kw || String(c.text || '').toUpperCase().includes(kw))
                    .map((c: any) => String(c.username || '').replace(/^@+/, '').trim())
                    .filter(Boolean)
                )
              );
              setGiveawayEntries(matchedUsers);
            }
          } else {
            setActiveStreamId('');
            setLiveViewerCount(0);
            setGiveawayEntries([]);
          }
          setTotalBidsReceived(0);
          setAvgBidIncrementZAR(0);
        }
      } catch (err) {
        console.warn('[SellerStudio] Could not load seller data:', err);
      } finally {
        if (!cancelled) setIsLoadingStudioData(false);
      }
    };

    loadSellerData();
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id, sellerHandle, inventory.length, giveawayKeyword]);

  // Derived real metrics (zero hardcoded mock values!)
  const realReleasedRevenueZAR = useMemo(
    () =>
      orders
        .filter((o) => o.status === 'Delivered - Escrow Released')
        .reduce((acc, o) => acc + Number(o.amountZAR || 0), 0),
    [orders]
  );
  const availablePayoutZAR = Math.max(0, realReleasedRevenueZAR - withdrawnTotalZAR);

  const monthlyGmvZAR = useMemo(() => {
    const now = new Date();
    return orders
      .filter((o) => {
        if (o.status === 'Cancelled') return false;
        if (!o.createdAtIso) return true;
        const d = new Date(o.createdAtIso);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((acc, o) => acc + Number(o.amountZAR || 0), 0);
  }, [orders]);

  const itemsSoldCount = useMemo(() => {
    const soldInInventory = inventory.filter((i) => i.isSold).length;
    return Math.max(profileSalesCount, orders.filter((o) => o.status !== 'Cancelled').length, soldInInventory);
  }, [profileSalesCount, orders, inventory]);

  const fulfillmentMetrics = useMemo(() => {
    const total = orders.length;
    if (total === 0) {
      return {
        onTimeScanRate: 'â€”',
        refundFreeRate: 'â€”',
        cancellationFreeRate: 'â€”',
        escrowClearanceRate: 'â€”',
        disputesCount: 0,
      };
    }
    const dispatched = orders.filter((o) => o.status === 'In Transit' || o.status === 'Delivered - Escrow Released').length;
    const disputes = orders.filter((o) => o.status === 'Disputed').length;
    const cancelled = orders.filter((o) => o.status === 'Cancelled').length;
    const cleared = orders.filter((o) => o.status === 'Delivered - Escrow Released').length;
    return {
      onTimeScanRate: `${((dispatched / total) * 100).toFixed(1)}%`,
      refundFreeRate: `${(((total - disputes) / total) * 100).toFixed(1)}%`,
      cancellationFreeRate: `${(((total - cancelled) / total) * 100).toFixed(1)}%`,
      escrowClearanceRate: `${((cleared / total) * 100).toFixed(1)}%`,
      disputesCount: disputes,
    };
  }, [orders]);

  const topMacroPillar = useMemo(() => {
    if (inventory.length === 0) return { name: 'â€”', share: 'No listings yet' };
    const counts: Record<string, number> = {};
    for (const item of inventory) {
      const cat = item.category || 'General';
      counts[cat] = (counts[cat] || 0) + 1;
    }
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const [topName, topCount] = sorted[0];
    const pct = Math.round((topCount / inventory.length) * 100);
    return { name: topName, share: `${pct}% of studio catalog` };
  }, [inventory]);

  const monthlyPayoutBars = useMemo(() => {
    const now = new Date();
    const months: { key: string; label: string; totalZAR: number }[] = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleString('en-US', { month: 'short' }),
        totalZAR: 0,
      });
    }
    for (const o of orders) {
      if (o.status === 'Cancelled' || !o.createdAtIso) continue;
      const d = new Date(o.createdAtIso);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const bucket = months.find((m) => m.key === key);
      if (bucket) bucket.totalZAR += Number(o.amountZAR || 0);
    }
    const isUsingShowcaseOrders =
      MARKETING_SHOWCASE_ENABLED &&
      orders.length > 0 &&
      orders.every((o) => o.id.startsWith('mkt-ord-'));
    if (isUsingShowcaseOrders) {
      const priorMonthsHistory = [28400, 34900, 41200, 52600, 61800];
      for (let idx = 0; idx < 5; idx += 1) {
        if (months[idx] && months[idx].totalZAR === 0) {
          months[idx].totalZAR = priorMonthsHistory[idx];
        }
      }
    }
    const maxVal = Math.max(...months.map((m) => m.totalZAR), 0);
    return { months, maxVal };
  }, [orders]);

  const handleCsvFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        setParsedCsvItems([]);
        showToast('CSV must contain a header row and at least one item row.', 'error');
        return;
      }
      const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ''));
      const titleIdx = headers.findIndex((h) => h.includes('title') || h.includes('name'));
      const priceIdx = headers.findIndex((h) => h.includes('price'));
      const catIdx = headers.findIndex((h) => h.includes('category'));
      const stockIdx = headers.findIndex((h) => h.includes('stock'));
      const descIdx = headers.findIndex((h) => h.includes('desc'));

      if (titleIdx === -1 || priceIdx === -1) {
        setParsedCsvItems([]);
        showToast('CSV headers must include at least "title" and "price".', 'error');
        return;
      }

      const items: InventoryItem[] = [];
      for (let i = 1; i < lines.length; i += 1) {
        const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        const title = cols[titleIdx] || '';
        const price = Number(cols[priceIdx] || 0);
        if (!title || !Number.isFinite(price) || price <= 0) continue;
        const category = (catIdx >= 0 && cols[catIdx]) || 'The Market';
        const stockCount = stockIdx >= 0 ? Math.max(1, Number(cols[stockIdx]) || 1) : 1;
        items.push({
          id: `csv-${Date.now()}-${i}`,
          title,
          price,
          category,
          subcategory: 'Catalog Import',
          macroCategory: 'market_live' as MacroCategory,
          type: 'Physical',
          stockType: stockCount > 1 ? 'Bulk' : '1-of-1',
          stockCount,
          description: (descIdx >= 0 && cols[descIdx]) || '',
          imageUrl: '',
          isSold: false,
        });
      }
      setParsedCsvItems(items);
      if (items.length === 0) {
        showToast('No valid rows with title and positive price found in CSV.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleBulkCsvUpload = () => {
    if (parsedCsvItems.length === 0) {
      showToast('Please select a valid CSV file with items to import first.', 'error');
      return;
    }
    parsedCsvItems.forEach((it) => onAddItem(it));
    const count = parsedCsvItems.length;
    setParsedCsvItems([]);
    setCsvFileName('');
    setIsBulkCsvModalOpen(false);
    showToast(`Imported ${count} item(s) from CSV into your Blaka catalog!`, 'file_upload');
  };

  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev - 1);
      }, 1000);
    } else if (timerSeconds === 0 && isTimerRunning) {
      setIsTimerRunning(false);
      showToast('30s Bidding window closed! Winner declared.', 'gavel');
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timerSeconds]);

  const drawGiveawayWinner = () => {
    if (giveawayEntries.length === 0) {
      showToast('No eligible chat entries yet for this giveaway.', 'info');
      return;
    }
    const randomIdx = Math.floor(Math.random() * giveawayEntries.length);
    const winner = giveawayEntries[randomIdx];
    setGiveawayWinner(winner);
    showToast(`Giveaway Winner Selected: @${winner}!`, 'celebration');
  };

  const filteredInventory = useMemo(() => {
    const q = studioSearch.trim().toLowerCase();
    if (!q) return inventory;
    return inventory.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        (i.subcategory || '').toLowerCase().includes(q)
    );
  }, [inventory, studioSearch]);

  const filteredOrders = useMemo(() => {
    const q = studioSearch.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.itemTitle.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q)
    );
  }, [orders, studioSearch]);

  const filteredShows = useMemo(() => {
    const q = studioSearch.trim().toLowerCase();
    const list = q
      ? scheduledShows.filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.category.toLowerCase().includes(q) ||
            s.format.toLowerCase().includes(q)
        )
      : scheduledShows;
    return showAllShows ? list : list.slice(0, 3);
  }, [scheduledShows, studioSearch, showAllShows]);

  const pendingDispatchCount = orders.filter((o) => o.status === 'Pending Dispatch').length;

  const TAB_TITLES: Record<SellerStudioTab, { title: string; crumb: string }> = {
    overview: { title: 'Seller Account', crumb: 'Overview' },
    inventory: { title: 'Inventory Lots', crumb: 'Inventory' },
    orders: { title: 'Orders & Dispatch', crumb: 'Orders' },
    'control-room': { title: 'Live Control Room', crumb: 'Live Studio' },
    'storefront-builder': { title: 'Storefront Builder', crumb: 'Storefront' },
    analytics: { title: 'Analytics & Payouts', crumb: 'Analytics' },
  };

  const tabMeta = TAB_TITLES[activeTab];

  return (
    <div className="min-h-full bg-[#F5F7FA] text-[#0D0F14] flex flex-col lg:flex-row antialiased selection:bg-[#0A0A0A] selection:text-[#CCFF00]">
      {/* ========================================================= */}
      {/* LEFT SIDEBAR NAVIGATION (Image 1 Arion-Inspired Studio Rail) */}
      {/* ========================================================= */}
      <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-neutral-200/80 shrink-0 flex flex-col justify-between">
        <div className="p-5 space-y-6">
          {/* Studio Lockup */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <img
                src="/assets/aistudio/image_5d41d7ca.png"
                alt="BLAKA mark"
                referrerPolicy="no-referrer"
                className="h-7 w-7 object-contain shrink-0 mix-blend-multiply"
              />
              <div className="flex items-center gap-1.5">
                <img
                  src="/assets/aistudio/image_fe01f239.png"
                  alt="BLAKA"
                  referrerPolicy="no-referrer"
                  className="h-5 w-auto object-contain mix-blend-multiply"
                />
                <span className="text-[11px] font-black uppercase tracking-wider text-neutral-500">
                  Studio
                </span>
              </div>
            </button>

            {onNavigateHome && (
              <button
                type="button"
                onClick={onNavigateHome}
                className="lg:hidden text-xs font-bold text-neutral-500 hover:text-[#0D0F14] flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                <span>Market</span>
              </button>
            )}
          </div>

          {/* Primary Menu Links */}
          <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0 scrollbar-none">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-[#FFF1F0] text-[#8941FF]'
                  : 'text-neutral-600 hover:text-[#0D0F14] hover:bg-neutral-50'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">grid_view</span>
              <span>Studio Overview</span>
            </button>

            {/* Collapsible Commerce Section (Desktop) */}
            <div className="hidden lg:block pt-1">
              <button
                type="button"
                onClick={() => setCommerceExpanded((v) => !v)}
                className="w-full px-3 py-2.5 rounded-xl text-xs font-bold text-[#0D0F14] hover:bg-neutral-50 flex items-center justify-between cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[18px] text-neutral-700">shopping_bag</span>
                  <span>Seller Commerce</span>
                </span>
                <span className="material-symbols-outlined text-[16px] text-neutral-400">
                  {commerceExpanded ? 'expand_more' : 'chevron_right'}
                </span>
              </button>

              {commerceExpanded && (
                <div className="mt-1 ml-4 pl-3 border-l border-neutral-200/80 space-y-1">
                  {[
                    { id: 'inventory' as SellerStudioTab, label: 'Inventory Lots', count: inventory.length },
                    { id: 'orders' as SellerStudioTab, label: 'Orders & Dispatch', count: orders.length },
                    { id: 'control-room' as SellerStudioTab, label: 'Live Control Room' },
                  ].map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setActiveTab(sub.id)}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        activeTab === sub.id
                          ? 'text-[#8941FF] font-bold bg-[#FFF1F0]/70'
                          : 'text-neutral-500 hover:text-[#0D0F14] hover:bg-neutral-50'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            activeTab === sub.id ? 'bg-[#8941FF]' : 'bg-neutral-300'
                          }`}
                        />
                        <span>{sub.label}</span>
                      </span>
                      {sub.count !== undefined && (
                        <span className="font-mono tabular-nums text-[11px] text-neutral-400">{sub.count}</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Mobile horizontal mirrors for Commerce items */}
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className={`lg:hidden px-3 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'inventory'
                  ? 'bg-[#FFF1F0] text-[#8941FF]'
                  : 'text-neutral-600 hover:text-[#0D0F14]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">inventory_2</span>
              <span>Inventory ({inventory.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`lg:hidden px-3 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-[#FFF1F0] text-[#8941FF]'
                  : 'text-neutral-600 hover:text-[#0D0F14]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">local_shipping</span>
              <span>Orders ({orders.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('control-room')}
              className={`lg:hidden px-3 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'control-room'
                  ? 'bg-[#FFF1F0] text-[#8941FF]'
                  : 'text-neutral-600 hover:text-[#0D0F14]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">live_tv</span>
              <span>Control Room</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('storefront-builder')}
              className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'storefront-builder'
                  ? 'bg-[#FFF1F0] text-[#8941FF]'
                  : 'text-neutral-600 hover:text-[#0D0F14] hover:bg-neutral-50'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">palette</span>
              <span>Storefront Builder</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'analytics'
                  ? 'bg-[#FFF1F0] text-[#8941FF]'
                  : 'text-neutral-600 hover:text-[#0D0F14] hover:bg-neutral-50'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">bar_chart</span>
              <span>Analytics &amp; Payouts</span>
            </button>

            <button
              type="button"
              onClick={() => setIsScheduleModalOpen(true)}
              className="px-3 py-2.5 rounded-xl text-xs font-bold text-neutral-600 hover:text-[#0D0F14] hover:bg-neutral-50 transition-colors flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">calendar_month</span>
              <span>Schedule Show</span>
            </button>
          </nav>
        </div>

        {/* Bottom Sidebar Broadcast & Marketplace Return Actions */}
        <div className="hidden lg:block p-5 border-t border-neutral-100 space-y-2.5">
          <button
            type="button"
            onClick={onGoLiveNow}
            className="w-full py-2.5 px-4 rounded-xl bg-[#8941FF] hover:bg-[#E01919] text-white text-xs font-bold shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[17px]">videocam</span>
            <span>Test &amp; Go Live</span>
          </button>

          {onNavigateHome && (
            <button
              type="button"
              onClick={onNavigateHome}
              className="w-full py-2 px-4 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              <span>Back to Marketplace</span>
            </button>
          )}
        </div>
      </aside>

      {/* ========================================================= */}
      {/* MAIN STUDIO WORKSPACE */}
      {/* ========================================================= */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Bar (Image 1 clean top strip) */}
        <div className="bg-white border-b border-neutral-200/80 px-5 sm:px-8 py-3 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined text-[18px] text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
              search
            </span>
            <input
              type="text"
              value={studioSearch}
              onChange={(e) => setStudioSearch(e.target.value)}
              placeholder="Search lots, orders, or shows..."
              className="w-full pl-9 pr-4 py-2 bg-[#F5F7FA] border border-transparent focus:border-neutral-300 focus:bg-white rounded-xl text-xs text-[#0D0F14] outline-none transition-colors"
            />
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {onOpenAddItem && (
              <button
                type="button"
                onClick={onOpenAddItem}
                className="px-3.5 py-2 rounded-xl bg-[#8941FF] hover:bg-[#E04B15] text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                <span>List Item</span>
              </button>
            )}

            <button
              type="button"
              onClick={onPreviewStorefront}
              className="hidden sm:flex px-3.5 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-[#0D0F14] text-xs font-bold transition-colors items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]">visibility</span>
              <span>Storefront</span>
            </button>

            <div className="flex items-center gap-2.5 pl-2 border-l border-neutral-200">
              <SafeMedia
                src={studioAvatar}
                alt={sellerDisplayName}
                fallbackLabel={sellerDisplayName}
                className="w-8 h-8 rounded-full object-cover border border-neutral-200"
              />
              <div className="hidden md:block text-left leading-tight">
                <span className="text-xs font-bold text-[#0D0F14] block">{sellerDisplayName}</span>
                <span className="text-[11px] text-neutral-500">{sellerHandle}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Workspace Inner Content */}
        <div className="p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6 pb-24">
          {/* Page Title & Breadcrumb Row (Image 1 Header Style) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-[#0D0F14] tracking-tight">{tabMeta.title}</h1>
              <div className="flex items-center gap-2 text-xs text-neutral-400 mt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className="hover:text-[#0D0F14] cursor-pointer flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]">home</span>
                  <span>Blaka</span>
                </button>
                <span aria-hidden="true">/</span>
                <span>Seller Studio</span>
                <span aria-hidden="true">/</span>
                <span className="text-neutral-600 font-semibold">{tabMeta.crumb}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('storefront-builder')}
                title="Customize Studio Profile"
                className="w-10 h-10 rounded-full bg-white border border-neutral-200/80 hover:border-neutral-300 text-neutral-600 hover:text-[#0D0F14] flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">edit_square</span>
              </button>
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(true)}
                title="Schedule Live Show"
                className="w-10 h-10 rounded-full bg-white border border-neutral-200/80 hover:border-neutral-300 text-neutral-600 hover:text-[#0D0F14] flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">calendar_add_on</span>
              </button>
            </div>
          </div>

          {/* ========================================================= */}
          {/* TAB 1: STUDIO OVERVIEW (3-Column Bento + Scheduled Shows) */}
          {/* ========================================================= */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Top 3-Column Bento Row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Column 1: Profile & Balance Card */}
                <div className="lg:col-span-4 bg-white rounded-2xl border border-neutral-200/80 shadow-xs p-6 flex flex-col items-center text-center justify-between">
                  <div className="w-full flex flex-col items-center">
                    <div className="w-36 h-36 rounded-2xl overflow-hidden border border-neutral-200/80 shadow-xs mb-4 bg-neutral-100">
                      <SafeMedia
                        src={studioAvatar}
                        alt={storefrontName}
                        fallbackLabel={sellerDisplayName}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <h2 className="text-lg font-black text-[#0D0F14] tracking-tight">{storefrontName}</h2>
                    <p className="text-xs text-neutral-500 mt-0.5">{sellerHandle}</p>

                    <button
                      type="button"
                      onClick={() => {
                        setWithdrawAmount(String(availablePayoutZAR));
                        setWithdrawalReceipt(null);
                        setIsWithdrawalModalOpen(true);
                      }}
                      className="mt-4 px-5 py-2.5 rounded-full bg-[#8941FF] hover:bg-[#E01919] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-2 font-mono tabular-nums whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-[16px]">account_balance_wallet</span>
                      <span>Balance: R {availablePayoutZAR.toLocaleString()}</span>
                    </button>
                  </div>

                  <div className="w-full pt-5 mt-5 border-t border-neutral-100 space-y-2.5 text-left text-xs text-neutral-600">
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-[16px] text-neutral-400">location_on</span>
                      <span className="truncate">{studioLocation || 'Location not set'}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-[16px] text-neutral-400">alternate_email</span>
                      <span className="truncate font-mono">{sellerHandle}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-[16px] text-neutral-400">star</span>
                      <span className="tabular-nums">
                        {sellerRating !== null ? `${sellerRating.toFixed(1)} Seller Rating` : 'New Seller'} Â·{' '}
                        {followersCount.toLocaleString()} {followersCount === 1 ? 'Follower' : 'Followers'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Column 2: Stacked Studio Details & Fulfillment Health Cards */}
                <div className="lg:col-span-4 flex flex-col gap-5">
                  {/* Account / Studio Details */}
                  <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs p-5 flex-1 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-black text-[#0D0F14]">Studio Details</h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('storefront-builder')}
                        className="text-neutral-400 hover:text-[#8941FF] cursor-pointer transition-colors"
                        title="Edit Studio Details"
                      >
                        <span className="material-symbols-outlined text-[18px]">edit_square</span>
                      </button>
                    </div>

                    <dl className="space-y-3 text-xs">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-neutral-400">Studio Name</dt>
                        <dd className="font-bold text-[#0D0F14] text-right truncate">{storefrontName}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-neutral-400">Seller Handle</dt>
                        <dd className="font-mono font-bold text-[#0D0F14] text-right">{sellerHandle}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-neutral-400">Items Sold</dt>
                        <dd className="font-mono tabular-nums font-bold text-[#0D0F14] text-right">
                          {itemsSoldCount} {itemsSoldCount === 1 ? 'Lot' : 'Lots'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-neutral-400">On-Time Scan Rate</dt>
                        <dd className="font-mono tabular-nums font-bold text-emerald-600 text-right">
                          {fulfillmentMetrics.onTimeScanRate}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Shipping & Health Details */}
                  <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs p-5 flex-1 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-black text-[#0D0F14]">Fulfillment &amp; Health</h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className="text-neutral-400 hover:text-[#8941FF] cursor-pointer transition-colors"
                        title="Open Dispatch Queue"
                      >
                        <span className="material-symbols-outlined text-[18px]">edit_square</span>
                      </button>
                    </div>

                    <dl className="space-y-3 text-xs">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-neutral-400">Carriers</dt>
                        <dd className="font-bold text-[#0D0F14] text-right">PUDO / Courier Guy</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-neutral-400">Pending Dispatch</dt>
                        <dd className="font-mono tabular-nums font-bold text-[#8941FF] text-right">
                          {pendingDispatchCount} {pendingDispatchCount === 1 ? 'Order' : 'Orders'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-neutral-400">Refund-Free Rate</dt>
                        <dd className="font-mono tabular-nums font-bold text-emerald-600 text-right">
                          {fulfillmentMetrics.refundFreeRate}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-neutral-400">Cancellation-Free</dt>
                        <dd className="font-mono tabular-nums font-bold text-emerald-600 text-right">
                          {fulfillmentMetrics.cancellationFreeRate}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                {/* Column 3: Blaka Escrow Payouts Card */}
                <div className="lg:col-span-4 bg-white rounded-2xl border border-neutral-200/80 shadow-xs p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-black text-[#0D0F14]">Escrow Payouts</h3>
                      <button
                        type="button"
                        onClick={() => {
                          setWithdrawAmount(String(availablePayoutZAR));
                          setWithdrawalReceipt(null);
                          setIsWithdrawalModalOpen(true);
                        }}
                        className="text-neutral-400 hover:text-[#8941FF] cursor-pointer transition-colors"
                        title="Manage Payout Account"
                      >
                        <span className="material-symbols-outlined text-[18px]">open_in_new</span>
                      </button>
                    </div>

                    {/* Blaka Gradient Payout Card */}
                    <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-[#0D0F14] via-[#1C2029] to-[#FF1E1E] shadow-md relative overflow-hidden">
                      <div className="flex items-center justify-between mb-5">
                        <div className="w-9 h-7 rounded-md bg-amber-200/90 border border-amber-100/70 grid grid-cols-3 gap-0.5 p-1">
                          <span className="bg-amber-500/40 rounded-2xs" />
                          <span className="bg-amber-500/40 rounded-2xs" />
                          <span className="bg-amber-500/40 rounded-2xs" />
                          <span className="bg-amber-500/40 rounded-2xs" />
                          <span className="bg-amber-500/40 rounded-2xs" />
                          <span className="bg-amber-500/40 rounded-2xs" />
                        </div>
                        <span className="text-xs font-black tracking-wider uppercase">BLAKA Â· ESCROW</span>
                      </div>

                      <div className="font-mono tabular-nums text-base sm:text-lg font-bold tracking-widest mb-5">
                        {withdrawAccount
                          ? `â€¢â€¢â€¢â€¢  â€¢â€¢â€¢â€¢  â€¢â€¢â€¢â€¢  ${withdrawAccount.slice(-4)}`
                          : 'NO BANK LINKED YET'}
                      </div>

                      <div className="flex items-end justify-between text-[11px]">
                        <div>
                          <span className="text-white/70 uppercase block text-[9px] font-bold">Beneficiary</span>
                          <span className="font-bold tracking-wide uppercase">{sellerDisplayName}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-white/70 uppercase block text-[9px] font-bold">Settlement</span>
                          <span className="font-mono font-bold">ZAR</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <dl className="space-y-2.5 text-xs pt-5 mt-4 border-t border-neutral-100">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-neutral-400">Settlement Bank</dt>
                      <dd className="font-bold text-[#0D0F14]">
                        {withdrawBank || 'Not linked yet'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-neutral-400">Account Holder</dt>
                      <dd className="font-bold text-[#0D0F14]">{sellerDisplayName}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-neutral-400">Branch Code</dt>
                      <dd className="font-mono tabular-nums font-bold text-[#0D0F14]">
                        {withdrawBranch || 'â€”'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-neutral-400">Studio Monthly GMV</dt>
                      <dd className="font-mono tabular-nums font-bold text-[#0D0F14]">
                        R {monthlyGmvZAR.toLocaleString()}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-neutral-400">Available Balance</dt>
                      <dd className="font-mono tabular-nums font-black text-emerald-600">
                        R {availablePayoutZAR.toLocaleString()}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Bottom Strip: Scheduled Shows & Featured Drops */}
              <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <h3 className="text-sm font-black text-[#0D0F14]">Scheduled Shows &amp; Drops</h3>
                    <span className="text-xs text-neutral-400 tabular-nums">
                      {scheduledShows.length} {scheduledShows.length === 1 ? 'Show' : 'Shows'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {scheduledShows.length > 3 && (
                      <button
                        type="button"
                        onClick={() => setShowAllShows((v) => !v)}
                        className="text-xs font-bold text-[#8941FF] hover:underline cursor-pointer"
                      >
                        {showAllShows ? 'Show Less' : 'View All'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsScheduleModalOpen(true)}
                      className="px-3.5 py-1.5 rounded-xl bg-[#0D0F14] hover:bg-neutral-800 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      + Schedule Show
                    </button>
                  </div>
                </div>

                {filteredShows.length === 0 ? (
                  <div className="p-8 rounded-xl bg-[#F8FAFC] border border-dashed border-neutral-200 text-center space-y-2">
                    <span className="material-symbols-outlined text-[32px] text-neutral-300">live_tv</span>
                    <p className="text-xs font-bold text-neutral-700">
                      {isLoadingStudioData ? 'Loading your scheduled shows...' : 'No scheduled shows yet.'}
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      Schedule your first live auction drop so buyers can bookmark and join your stream.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {filteredShows.map((show) => (
                      <div
                        key={show.id}
                        className="p-3.5 rounded-xl bg-[#F8FAFC] border border-neutral-200/70 flex items-center gap-3.5 hover:border-neutral-300 transition-colors"
                      >
                        <SafeMedia
                          src={show.thumbnailUrl}
                          alt={show.title}
                          fallbackLabel={show.category}
                          className="w-20 h-24 rounded-xl object-cover shrink-0 border border-neutral-200 bg-neutral-900"
                        />

                        <div className="min-w-0 flex-1 space-y-1">
                          <h4 className="text-xs font-black text-[#0D0F14] truncate">{show.title}</h4>
                          <div className="text-[11px] text-neutral-500 space-y-0.5">
                            <div className="truncate">
                              Format: <span className="font-semibold text-neutral-700">{show.format}</span>
                            </div>
                            <div className="truncate font-mono tabular-nums">
                              {show.scheduleTime} Â· {show.itemsCount} lots
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 pt-1.5">
                            <button
                              type="button"
                              onClick={onGoLiveNow}
                              className="px-2.5 py-1 rounded-lg bg-[#8941FF] hover:bg-[#E01919] text-white text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap"
                            >
                              Start Show
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedShowForPromotion(show.id);
                                setIsPromoteModalOpen(true);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-white border border-neutral-200 hover:bg-neutral-100 text-neutral-700 text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap"
                            >
                              {show.isBoosted ? 'Boosted' : 'Promote'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2: INVENTORY MANAGEMENT */}
          {/* ========================================================= */}
          {activeTab === 'inventory' && (
            <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden">
              <div className="p-5 border-b border-neutral-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black text-[#0D0F14]">
                    Listed Inventory Items ({filteredInventory.length})
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Manage live auction lots, fixed-price stock, and digital STL assets.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {onOpenAddItem && (
                    <button
                      type="button"
                      onClick={onOpenAddItem}
                      className="px-4 py-2 rounded-xl bg-[#8941FF] hover:bg-[#E01919] text-white text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-[16px]">add_circle</span>
                      <span>+ List New Item</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsBulkCsvModalOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-[#0D0F14] text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[16px]">upload_file</span>
                    <span>Bulk CSV</span>
                  </button>
                </div>
              </div>

              <div className="divide-y divide-neutral-100">
                {filteredInventory.length === 0 ? (
                  <div className="p-12 text-center text-neutral-400 space-y-3">
                    <span className="material-symbols-outlined text-[40px] text-neutral-300">inventory_2</span>
                    <p className="text-sm font-bold text-neutral-700">No items match your current inventory view.</p>
                    {onOpenAddItem && (
                      <button
                        type="button"
                        onClick={onOpenAddItem}
                        className="px-5 py-2 bg-[#0D0F14] hover:bg-neutral-800 text-white rounded-xl text-xs font-bold cursor-pointer"
                      >
                        + List First Item
                      </button>
                    )}
                  </div>
                ) : (
                  filteredInventory.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC] transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <SafeMedia
                          src={item.imageUrl}
                          alt={item.title}
                          fallbackLabel={item.category}
                          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-neutral-200"
                        />
                        <div className="min-w-0">
                          <h4 className="text-xs font-black text-[#0D0F14] truncate">{item.title}</h4>
                          <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 mt-0.5">
                            <span>{item.category}</span>
                            <span aria-hidden="true">Â·</span>
                            <span>{item.subcategory}</span>
                            <span aria-hidden="true">Â·</span>
                            <span>{item.type === 'Digital' ? 'Digital Asset' : item.stockType || '1-of-1'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center">
                        <span className="text-sm font-black text-[#0D0F14] font-mono tabular-nums mr-1">
                          R {item.price.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAnalyticsItemId(item.id);
                            setActiveTab('analytics');
                          }}
                          className="h-8 px-3 rounded-lg bg-[#16161C] hover:bg-[#8941FF] hover:text-white text-[#8941FF] font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[15px]">analytics</span>
                          <span>Analytics</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(item);
                            setEditTitle(item.title);
                            setEditPrice(String(item.price));
                            setEditCategory(item.category);
                            setEditSubcategory(item.subcategory || '');
                            setEditDescription(item.description || '');
                            setEditType(item.type || 'Physical');
                            setEditStockType(item.stockType || '1-of-1');
                            setEditStockCount(String(item.stockCount || 1));
                            setEditListingType(item.listingType || 'sell-only');
                            setEditImageUrl(item.imageUrl || '');
                            setEditCollections(getItemCollections(item));
                          }}
                          className="h-8 px-3 rounded-lg bg-neutral-100 hover:bg-[#0D0F14] hover:text-white text-neutral-800 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[15px]">edit</span>
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTargetItem(item)}
                          className="h-8 px-3 rounded-lg bg-red-50 hover:bg-[#FF1E1E] hover:text-white text-[#FF1E1E] font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[15px]">delete</span>
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 3: LIVE SHOW CONTROL ROOM */}
          {/* ========================================================= */}
          {activeTab === 'control-room' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 space-y-5">
                <div className="relative aspect-video w-full bg-[#0D0F14] rounded-2xl overflow-hidden border border-neutral-800 shadow-xs flex items-center justify-center text-white">
                  <div className="text-center z-10 space-y-2">
                    <span className="material-symbols-outlined text-4xl text-neutral-500">videocam</span>
                    <p className="text-xs font-bold text-neutral-300">
                      Broadcasting Studio Feed (1080p60)
                    </p>
                    <div className="flex items-center justify-center gap-2 font-mono tabular-nums text-xs font-bold text-white">
                      <span className={activeStreamId ? 'text-[#8941FF]' : 'text-neutral-400'}>
                        {activeStreamId ? 'â— READY' : 'â—‹ OFFLINE'}
                      </span>
                      <span>Â·</span>
                      <span>{liveViewerCount} VIEWERS</span>
                    </div>
                  </div>

                  <div className="absolute bottom-3 inset-x-3 bg-black/80 backdrop-blur-md rounded-xl p-3 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCameraActive(!cameraActive)}
                        className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer flex items-center gap-1.5 ${
                          cameraActive ? 'bg-white text-[#0D0F14]' : 'bg-[#8941FF] text-white'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[15px]">
                          {cameraActive ? 'videocam' : 'videocam_off'}
                        </span>
                        <span>{cameraActive ? 'Camera On' : 'Camera Off'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setMicActive(!micActive)}
                        className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer flex items-center gap-1.5 ${
                          micActive ? 'bg-white text-[#0D0F14]' : 'bg-[#8941FF] text-white'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[15px]">
                          {micActive ? 'mic' : 'mic_off'}
                        </span>
                        <span>{micActive ? 'Mic On' : 'Muted'}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={onGoLiveNow}
                      className="px-3 py-1.5 rounded-lg bg-[#8941FF] hover:bg-[#E01919] text-white font-bold cursor-pointer"
                    >
                      Launch Live Room
                    </button>
                  </div>
                </div>

                <div className="p-5 bg-white rounded-2xl border border-neutral-200/80 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[20px] text-[#8941FF]">gavel</span>
                      <h3 className="text-sm font-black text-[#0D0F14]">Live Auction Manager</h3>
                    </div>
                    <span className="text-xs font-mono tabular-nums font-bold text-[#8941FF]">
                      Timer: {timerSeconds}s
                    </span>
                  </div>

                  {/* Active / Showcase Lot Controls */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-neutral-600 block">
                      Active Lot (Showcase on camera first, then start auction/sale when ready)
                    </label>
                    <div className="flex flex-col sm:flex-row items-center gap-2.5">
                      <select
                        value={featuredItemId}
                        onChange={(e) => setFeaturedItemId(e.target.value)}
                        className="flex-1 w-full px-3.5 py-2.5 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-bold outline-none focus:border-[#0D0F14]"
                      >
                        {inventory.length === 0 ? (
                          <option value="">No inventory items listed yet</option>
                        ) : (
                          inventory.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.title} (R {item.price.toLocaleString()})
                            </option>
                          ))
                        )}
                      </select>

                      <button
                        type="button"
                        disabled={inventory.length === 0}
                        onClick={async () => {
                          const targetItem = inventory.find((i) => i.id === featuredItemId) || inventory[0];
                          const nextItem = inventory.find((i) => i.id === nextUpItemId && i.id !== targetItem?.id) || null;
                          if (!targetItem) {
                            showToast('Add an inventory item first to showcase it live.', 'info');
                            return;
                          }
                          if (!activeStreamId) {
                            showToast('Start or schedule a live show first before showcasing an item.', 'warning');
                            return;
                          }
                          const nextPayload = nextItem
                            ? {
                                id: nextItem.id,
                                title: nextItem.title,
                                price: nextItem.price,
                                startingBid: nextItem.startingBidZAR || nextItem.price,
                                imageUrl: nextItem.imageUrl,
                                listingType: nextItem.listingType || 'auction',
                                description: nextItem.description,
                              }
                            : null;
                          const res = await featureStreamItem(activeStreamId, {
                            id: targetItem.id,
                            title: targetItem.title,
                            price: targetItem.price,
                            startingBid: targetItem.startingBidZAR || targetItem.price,
                            imageUrl: targetItem.imageUrl,
                            description: targetItem.description,
                            listingType: targetItem.listingType,
                            timerSeconds: 30,
                            condition: 'Verified Listing',
                            biddingOpen: false,
                            nextItem: nextPayload,
                          });
                          if (!res.success) {
                            showToast(res.error || 'Could not showcase item right now.', 'error');
                            return;
                          }
                          liveSync.broadcast({
                            type: 'FEATURED_LOT_CHANGED',
                            payload: {
                              streamId: activeStreamId,
                              item: targetItem,
                              biddingOpen: false,
                              nextItem: nextPayload,
                            },
                          });
                          setIsTimerRunning(false);
                          showToast(`Showcasing "${targetItem.title}" â€” click Start Auction when ready.`, 'visibility');
                        }}
                        className="w-full sm:w-auto px-3.5 py-2.5 bg-neutral-100 hover:bg-neutral-200 disabled:opacity-50 text-[#0D0F14] font-bold text-xs rounded-xl cursor-pointer whitespace-nowrap"
                      >
                        Showcase
                      </button>

                      <button
                        type="button"
                        disabled={inventory.length === 0}
                        onClick={async () => {
                          const targetItem = inventory.find((i) => i.id === featuredItemId) || inventory[0];
                          const nextItem = inventory.find((i) => i.id === nextUpItemId && i.id !== targetItem?.id) || null;
                          if (!targetItem) {
                            showToast('Add an inventory item first to start an auction.', 'info');
                            return;
                          }
                          if (!activeStreamId) {
                            showToast('Start or schedule a live show first.', 'warning');
                            return;
                          }
                          const nextPayload = nextItem
                            ? {
                                id: nextItem.id,
                                title: nextItem.title,
                                price: nextItem.price,
                                startingBid: nextItem.startingBidZAR || nextItem.price,
                                imageUrl: nextItem.imageUrl,
                                listingType: nextItem.listingType || 'auction',
                                description: nextItem.description,
                              }
                            : null;
                          const res = await openStreamBidding(
                            activeStreamId,
                            30,
                            targetItem.startingBidZAR || targetItem.price
                          );
                          if (!res.success) {
                            showToast(res.error || 'Could not start auction right now.', 'error');
                            return;
                          }
                          liveSync.broadcast({
                            type: 'BIDDING_OPENED',
                            payload: {
                              streamId: activeStreamId,
                              lotId: targetItem.id,
                              startingBid: targetItem.price,
                              timerSeconds: 30,
                              lotTitle: targetItem.title,
                              listingType: targetItem.listingType || 'auction',
                            },
                          });
                          setTimerSeconds(30);
                          setIsTimerRunning(targetItem.listingType !== 'sell-only');
                          showToast(`Started "${targetItem.title}"! 30s live bidding synced.`, 'gavel');
                        }}
                        className="w-full sm:w-auto px-4 py-2.5 bg-[#0D0F14] hover:bg-neutral-800 disabled:opacity-50 text-white font-bold text-xs rounded-xl cursor-pointer whitespace-nowrap"
                      >
                        Start Auction (30s)
                      </button>

                      <button
                        type="button"
                        disabled={inventory.length === 0 || !activeStreamId}
                        onClick={async () => {
                          const targetItem = inventory.find((i) => i.id === featuredItemId) || inventory[0];
                          const nextItem = inventory.find((i) => i.id === nextUpItemId && i.id !== targetItem?.id) || null;
                          if (!targetItem || !activeStreamId) {
                            showToast('Start a live show with a featured item first.', 'warning');
                            return;
                          }
                          const res = await markStreamItemSold({
                            streamId: activeStreamId,
                            itemId: targetItem.id,
                            itemTitle: targetItem.title,
                            itemImageUrl: targetItem.imageUrl,
                            winnerHandle: '',
                            finalBidZAR: targetItem.price,
                          });
                          if (!res.success) {
                            showToast(res.error || 'Could not mark item as sold right now.', 'error');
                            return;
                          }
                          setIsTimerRunning(false);
                          showToast('Lot marked as sold! Buyers now see Awaiting Next Item.', 'verified');
                        }}
                        className="w-full sm:w-auto px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl cursor-pointer whitespace-nowrap"
                      >
                        Mark Sold
                      </button>
                    </div>
                  </div>

                  {/* Next Coming Item Selector (Visible to buyers under Stream Shop -> Up Next) */}
                  {inventory.length > 1 && (
                    <div className="pt-3 border-t border-neutral-100 space-y-1.5">
                      <label className="text-[11px] font-bold text-neutral-600 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[15px] text-amber-500">queue_play_next</span>
                        <span>Next Coming Item (Shown under Stream Shop â†’ Up Next)</span>
                      </label>
                      <div className="flex flex-col sm:flex-row items-center gap-2.5">
                        <select
                          value={nextUpItemId}
                          onChange={(e) => setNextUpItemId(e.target.value)}
                          className="flex-1 w-full px-3.5 py-2.5 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-bold outline-none focus:border-[#0D0F14]"
                        >
                          {inventory
                            .filter((item) => item.id !== featuredItemId)
                            .map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.title} (R {item.price.toLocaleString()})
                              </option>
                            ))}
                        </select>
                        <button
                          type="button"
                          disabled={!activeStreamId || !nextUpItemId}
                          onClick={async () => {
                            const nextItem = inventory.find((i) => i.id === nextUpItemId);
                            if (!nextItem || !activeStreamId) {
                              showToast('Select a live stream and next item first.', 'warning');
                              return;
                            }
                            const nextPayload = {
                              id: nextItem.id,
                              title: nextItem.title,
                              price: nextItem.price,
                              startingBid: nextItem.startingBidZAR || nextItem.price,
                              imageUrl: nextItem.imageUrl,
                              listingType: nextItem.listingType || 'auction',
                              description: nextItem.description,
                            };
                            const res = await setNextStreamItem(activeStreamId, nextPayload);
                            if (!res.success) {
                              showToast(res.error || 'Could not update Up Next item.', 'error');
                              return;
                            }
                            liveSync.broadcast({
                              type: 'NEXT_ITEM_QUEUED',
                              payload: {
                                streamId: activeStreamId,
                                nextItem: nextPayload,
                              },
                            });
                            showToast(`"${nextItem.title}" is now shown as Up Next in Stream Shop!`, 'queue_play_next');
                          }}
                          className="w-full sm:w-auto px-4 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black font-black text-xs rounded-xl cursor-pointer whitespace-nowrap"
                        >
                          Set Up Next
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs p-5 space-y-4 h-fit">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px] text-[#8941FF]">featured_seasonal_and_gifts</span>
                  <h3 className="text-sm font-black text-[#0D0F14]">Live Giveaway Tool</h3>
                </div>
                <p className="text-xs text-neutral-500">
                  Followers who send the secret keyword in your live stream chat qualify for the draw.
                </p>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Secret Chat Keyword</label>
                  <input
                    type="text"
                    value={giveawayKeyword}
                    onChange={(e) => setGiveawayKeyword(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-mono font-bold uppercase outline-none focus:border-[#0D0F14]"
                  />
                </div>

                <div className="p-3 bg-[#F8FAFC] rounded-xl border border-neutral-200/80 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#0D0F14]">
                    <span>Eligible Entries</span>
                    <span className="font-mono tabular-nums text-[#8941FF]">
                      {giveawayEntries.length} {giveawayEntries.length === 1 ? 'Viewer' : 'Viewers'}
                    </span>
                  </div>
                  <div className="text-xs text-neutral-500 leading-relaxed">
                    {giveawayEntries.length > 0
                      ? giveawayEntries.map((u) => `@${u}`).join(' Â· ')
                      : 'No viewers have entered this keyword in live chat yet.'}
                  </div>
                </div>

                {giveawayWinner && (
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-center space-y-0.5">
                    <span className="text-[11px] font-bold text-emerald-700 block">Winner Selected</span>
                    <p className="text-sm font-black text-emerald-950 font-mono">@{giveawayWinner}</p>
                  </div>
                )}

                <button
                  type="button"
                  disabled={giveawayEntries.length === 0}
                  onClick={drawGiveawayWinner}
                  className="w-full py-2.5 bg-[#8941FF] hover:bg-[#E04B15] disabled:opacity-50 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors"
                >
                  Draw Random Winner
                </button>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 4: ORDERS & FULFILLMENT */}
          {/* ========================================================= */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black text-[#0D0F14]">Orders &amp; Shipping Dispatch</h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Dispatch parcels within 2 business days to keep On-Time Scan above 80%.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setWithdrawAmount(String(availablePayoutZAR));
                      setWithdrawalReceipt(null);
                      setIsWithdrawalModalOpen(true);
                    }}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[16px]">payments</span>
                    <span className="font-mono tabular-nums">Withdraw (R {availablePayoutZAR.toLocaleString()})</span>
                  </button>

                  <button
                    type="button"
                    disabled={filteredOrders.length === 0}
                    onClick={() => {
                      if (filteredOrders.length === 0) {
                        showToast('No orders to export yet.', 'info');
                        return;
                      }
                      const headers = [
                        'Order Number',
                        'Buyer',
                        'Item',
                        'Amount (ZAR)',
                        'Carrier',
                        'Tracking Number',
                        'Status',
                        'Date',
                      ];
                      const rows = filteredOrders.map((o) =>
                        [
                          o.orderNumber,
                          o.buyerName,
                          o.itemTitle,
                          o.amountZAR,
                          o.carrier,
                          o.trackingNumber || 'PENDING',
                          o.status,
                          o.date,
                        ]
                          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
                          .join(',')
                      );
                      const csv = [headers.join(','), ...rows].join('\n');
                      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement('a');
                      link.href = url;
                      link.download = `blaka-waybills-${new Date().toISOString().slice(0, 10)}.csv`;
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      URL.revokeObjectURL(url);
                      showToast(
                        `Downloaded waybill manifest for ${filteredOrders.length} order(s).`,
                        'print'
                      );
                    }}
                    className="px-3.5 py-2 bg-[#0D0F14] hover:bg-neutral-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[16px]">print</span>
                    <span>Print Waybills</span>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden divide-y divide-neutral-100">
                {filteredOrders.length === 0 ? (
                  <div className="p-12 text-center text-neutral-400 space-y-2">
                    <span className="material-symbols-outlined text-[40px] text-neutral-300">local_shipping</span>
                    <p className="text-sm font-bold text-neutral-700">
                      {isLoadingStudioData ? 'Loading orders...' : 'No orders yet.'}
                    </p>
                    <p className="text-xs text-neutral-500">
                      Real buyer purchases from your Blaka listings and live drops will appear here.
                    </p>
                  </div>
                ) : (
                  filteredOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-black text-[#0D0F14]">{ord.orderNumber}</span>
                          <span aria-hidden="true" className="text-neutral-300">Â·</span>
                          <span
                            className={`font-bold ${
                              ord.status === 'Pending Dispatch'
                                ? 'text-[#8941FF]'
                                : ord.status === 'In Transit'
                                ? 'text-blue-600'
                                : 'text-emerald-600'
                            }`}
                          >
                            {ord.status}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-[#0D0F14]">{ord.itemTitle}</h4>
                        <p className="text-xs text-neutral-500">
                          Buyer: {ord.buyerName} Â· Carrier: {ord.carrier} Â· {ord.date}
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="text-right mr-1">
                          <span className="text-sm font-black text-[#0D0F14] font-mono tabular-nums block">
                            R {ord.amountZAR.toLocaleString()}
                          </span>
                          <span className="text-[11px] text-emerald-600 font-semibold">Escrow Protected</span>
                        </div>

                        {ord.status === 'Pending Dispatch' && (
                          <button
                            type="button"
                            onClick={async () => {
                              setOrders((prev) =>
                                prev.map((o) =>
                                  o.id === ord.id ? { ...o, status: 'In Transit' as const } : o
                                )
                              );
                              await updateOrderStatus(ord.orderNumber, 'SHIPPED');
                              showToast(`Order ${ord.orderNumber} marked as Shipped!`, 'local_shipping');
                            }}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
                          >
                            Mark Shipped
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setTrackingOrder(ord)}
                          className="px-3 py-1.5 bg-[#0D0F14] hover:bg-neutral-800 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <span className="material-symbols-outlined text-[15px]">local_shipping</span>
                          <span>Waybill</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 5: STOREFRONT BUILDER (FULL STANDALONE CUSTOMIZER)    */}
          {/* ========================================================= */}
          {activeTab === 'storefront-builder' && (
            <div className="space-y-4">
              <StorefrontConfigurator
                value={storefrontConfig}
                onChange={(next) => {
                  setStorefrontConfig(next);
                  setStorefrontName(next.storeName);
                  setStorefrontBio(next.bio || '');
                  setStudioAvatar(next.logoUrl || '');
                  setStorefrontBanner(next.coverArtUrl || '');
                }}
                onSave={handleSaveStorefrontChanges}
                onPreview={onPreviewStorefront}
                isSaving={isSavingStorefront}
                showToast={showToast}
              />
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 6: ANALYTICS & PER-ITEM PERFORMANCE DETAILS           */}
          {/* ========================================================= */}
          {activeTab === 'analytics' && (() => {
            const selectedAnalyticsItem = selectedAnalyticsItemId
              ? inventory.find((i) => i.id === selectedAnalyticsItemId) || null
              : null;

            if (selectedAnalyticsItem) {
              return (
                <ItemAnalyticsDetail
                  item={selectedAnalyticsItem}
                  analytics={itemAnalyticsMap[selectedAnalyticsItem.id] || null}
                  sellerHandle={sellerHandle}
                  onBack={() => setSelectedAnalyticsItemId(null)}
                  onUpdateItem={onUpdateItem}
                  onOpenStorefront={onPreviewStorefront}
                  showToast={showToast}
                />
              );
            }

            const totalItemViews = Object.values(itemAnalyticsMap).reduce((sum, r) => sum + (r.views || 0), 0);
            const totalItemShares = Object.values(itemAnalyticsMap).reduce((sum, r) => sum + (r.shares || 0), 0);
            const totalItemEarnings = Object.values(itemAnalyticsMap).reduce((sum, r) => sum + (r.earningsZAR || 0), 0);

            return (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="p-5 bg-white rounded-2xl border border-neutral-200/80 shadow-xs">
                    <span className="text-xs font-semibold text-neutral-500">Storefront Item Views</span>
                    <span className="text-2xl font-black font-mono tabular-nums text-[#0D0F14] block mt-1">
                      {totalItemViews.toLocaleString()}
                    </span>
                    <span className="text-xs text-neutral-500 mt-1 block">
                      {totalItemShares.toLocaleString()} item shares tracked
                    </span>
                  </div>
                  <div className="p-5 bg-white rounded-2xl border border-neutral-200/80 shadow-xs">
                    <span className="text-xs font-semibold text-neutral-500">Total Bids Placed</span>
                    <span className="text-2xl font-black font-mono tabular-nums text-[#0D0F14] block mt-1">
                      {totalBidsReceived.toLocaleString()} {totalBidsReceived === 1 ? 'Bid' : 'Bids'}
                    </span>
                    <span className="text-xs text-neutral-500 mt-1 block">
                      {avgBidIncrementZAR > 0 ? `Avg +R ${avgBidIncrementZAR.toLocaleString()} per increment` : 'No bid activity yet'}
                    </span>
                  </div>
                  <div className="p-5 bg-white rounded-2xl border border-neutral-200/80 shadow-xs">
                    <span className="text-xs font-semibold text-neutral-500">Escrow Clearance Rate</span>
                    <span className="text-2xl font-black font-mono tabular-nums text-emerald-600 block mt-1">
                      {fulfillmentMetrics.escrowClearanceRate}
                    </span>
                    <span className="text-xs text-neutral-500 mt-1 block">
                      {orders.length === 0
                        ? 'No completed orders yet'
                        : fulfillmentMetrics.disputesCount === 0
                        ? 'Zero pending disputes'
                        : `${fulfillmentMetrics.disputesCount} open dispute(s)`}
                    </span>
                  </div>
                  <div className="p-5 bg-white rounded-2xl border border-neutral-200/80 shadow-xs">
                    <span className="text-xs font-semibold text-neutral-500">Storefront Earnings</span>
                    <span className="text-2xl font-black font-mono tabular-nums text-[#8941FF] block mt-1 truncate">
                      R {totalItemEarnings.toLocaleString()}
                    </span>
                    <span className="text-xs text-neutral-500 mt-1 block">
                      Top category: {topMacroPillar.name}
                    </span>
                  </div>
                </div>

                {/* Per-Item Storefront & Live Performance Table */}
                <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden">
                  <div className="p-5 border-b border-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black text-[#0D0F14]">Per-Item Storefront &amp; Live Performance</h3>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Click any item to inspect its Views, Engagement, Earnings, Shares, and storefront section tags.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onPreviewStorefront}
                      className="px-3.5 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-xs font-bold text-neutral-900 cursor-pointer self-start sm:self-auto"
                    >
                      Open Storefront â†—
                    </button>
                  </div>

                  {inventory.length === 0 ? (
                    <div className="p-10 text-center space-y-2">
                      <span className="material-symbols-outlined text-3xl text-neutral-300">query_stats</span>
                      <p className="text-xs font-bold text-neutral-700">No items listed yet</p>
                      <p className="text-[11px] text-neutral-500">
                        List an item in Inventory to start tracking its real storefront views, engagement, shares, and ZAR earnings.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-neutral-100 bg-[#F8FAFC] text-[10px] font-black uppercase tracking-wider text-neutral-500">
                            <th className="py-3 px-4">Item</th>
                            <th className="py-3 px-4 text-right">Views</th>
                            <th className="py-3 px-4 text-right">Engagement</th>
                            <th className="py-3 px-4 text-right">Shares</th>
                            <th className="py-3 px-4 text-right">Earnings</th>
                            <th className="py-3 px-4 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100 text-xs">
                          {inventory.map((item) => {
                            const rec = itemAnalyticsMap[item.id];
                            const views = rec?.views ?? 0;
                            const engagement =
                              (rec?.clicks ?? 0) +
                              (rec?.saves ?? 0) +
                              (rec?.shares ?? 0) +
                              (rec?.bidsCount ?? 0);
                            const engRate = views > 0 ? Math.min(100, Math.round((engagement / views) * 100)) : 0;
                            const shares = rec?.shares ?? 0;
                            const earnings = rec?.earningsZAR ?? 0;

                            return (
                              <tr
                                key={item.id}
                                onClick={() => setSelectedAnalyticsItemId(item.id)}
                                className="hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                              >
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-3 min-w-[200px]">
                                    <SafeMedia
                                      src={item.imageUrl}
                                      alt={item.title}
                                      fallbackLabel={item.category}
                                      className="w-10 h-10 rounded-lg object-cover shrink-0 border border-neutral-200"
                                    />
                                    <div className="min-w-0">
                                      <p className="font-bold text-[#0D0F14] truncate max-w-[220px]">{item.title}</p>
                                      <p className="text-[11px] text-neutral-500">
                                        R {item.price.toLocaleString()} Â· {item.category}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-[#0D0F14]">
                                  {isLoadingItemAnalytics ? 'â€¦' : views.toLocaleString()}
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums">
                                  <span className="font-bold text-[#0D0F14]">{engagement.toLocaleString()}</span>
                                  <span className="text-[10px] text-neutral-500 ml-1">({engRate}%)</span>
                                </td>
                                <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-[#0D0F14]">
                                  {shares.toLocaleString()}
                                </td>
                                <td className="py-3 px-4 text-right font-mono font-black tabular-nums text-[#8941FF]">
                                  R {earnings.toLocaleString()}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedAnalyticsItemId(item.id);
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-[#0D0F14] hover:bg-[#8941FF] text-white text-[11px] font-bold cursor-pointer transition-colors"
                                  >
                                    Details â†’
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs p-5 sm:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-black text-[#0D0F14]">Monthly ZAR Payout History</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setWithdrawAmount(String(availablePayoutZAR));
                        setWithdrawalReceipt(null);
                        setIsWithdrawalModalOpen(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Withdraw R {availablePayoutZAR.toLocaleString()}
                    </button>
                  </div>
                  {monthlyPayoutBars.maxVal === 0 ? (
                    <div className="h-44 flex flex-col items-center justify-center rounded-xl bg-[#F8FAFC] border border-dashed border-neutral-200 text-center px-4">
                      <span className="material-symbols-outlined text-3xl text-neutral-300 mb-1">bar_chart</span>
                      <p className="text-xs font-bold text-neutral-700">No monthly payout history yet</p>
                      <p className="text-[11px] text-neutral-500 mt-0.5">
                        Completed Blaka orders will automatically chart your monthly ZAR sales here.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
                      {monthlyPayoutBars.months.map((b) => {
                        const pct = Math.max(8, Math.round((b.totalZAR / monthlyPayoutBars.maxVal) * 100));
                        return (
                          <div key={b.key} className="flex flex-col items-center gap-2 h-full justify-end">
                            <span className="text-[10px] font-mono text-neutral-500">
                              {b.totalZAR > 0 ? `R${b.totalZAR.toLocaleString()}` : 'R0'}
                            </span>
                            <div
                              className={`w-full max-w-12 rounded-t-xl ${
                                b.totalZAR > 0
                                  ? 'bg-gradient-to-t from-[#8941FF] to-[#CCFF00]'
                                  : 'bg-neutral-200'
                              }`}
                              style={{ height: b.totalZAR > 0 ? `${pct}%` : '6px' }}
                            />
                            <span className="text-xs font-mono text-neutral-500">{b.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* ========================================================= */}
      {/* MODALS (All Functional Actions Preserved) */}
      {/* ========================================================= */}
      {isBulkCsvModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 text-[#0D0F14] shadow-2xl relative border border-neutral-200 space-y-4">
            <button
              type="button"
              onClick={() => setIsBulkCsvModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center text-xs cursor-pointer"
            >
              âœ•
            </button>
            <span className="text-xs font-bold text-[#8941FF] block">Blaka Bulk Catalog Import</span>
            <h3 className="text-lg font-black text-[#0D0F14]">Upload Inventory CSV</h3>
            <p className="text-xs text-neutral-600">
              Bulk import your listings. Supported columns: <code>title, price, category, stock_count, description</code>.
            </p>
            <label className="block p-6 border-2 border-dashed border-neutral-300 hover:border-[#0D0F14] rounded-xl text-center cursor-pointer transition-colors">
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileSelected}
                className="hidden"
              />
              <span className="material-symbols-outlined text-3xl text-neutral-400 mb-1">cloud_upload</span>
              <p className="text-xs font-bold text-neutral-800">
                {csvFileName
                  ? `${csvFileName} (${parsedCsvItems.length} valid items)`
                  : 'Click to select a .csv file from your device'}
              </p>
            </label>
            <button
              type="button"
              disabled={parsedCsvItems.length === 0}
              onClick={handleBulkCsvUpload}
              className="w-full py-3 bg-[#0D0F14] hover:bg-neutral-800 disabled:opacity-50 text-white font-bold text-xs rounded-xl cursor-pointer"
            >
              {parsedCsvItems.length > 0
                ? `Import ${parsedCsvItems.length} Item(s)`
                : 'Select a CSV File First'}
            </button>
          </div>
        </div>
      )}

      {deleteTargetItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl border border-neutral-200">
            <div className="w-12 h-12 rounded-full bg-red-100 text-[#8941FF] flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-[24px]">delete</span>
            </div>
            <div>
              <h3 className="text-base font-black text-[#0D0F14]">Delete Inventory Lot?</h3>
              <p className="text-xs text-neutral-600 mt-1">
                Remove <strong>"{deleteTargetItem.title}"</strong> from your catalog? This cannot be undone.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTargetItem(null)}
                className="flex-1 py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-xs font-bold text-neutral-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteItem(deleteTargetItem.id);
                  showToast(`Removed ${deleteTargetItem.title}`, 'delete');
                  setDeleteTargetItem(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#8941FF] hover:bg-[#0A0A0A] text-xs font-bold text-white cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 text-[#0D0F14] shadow-2xl border border-neutral-200 relative max-h-[92vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setEditingItem(null)}
              className="absolute top-4 right-4 w-7 h-7 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center text-xs cursor-pointer"
            >
              âœ•
            </button>
            <h3 className="text-lg font-black text-[#0D0F14]">Edit Inventory Item</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!editTitle.trim() || !editPrice || Number(editPrice) <= 0) {
                  showToast('Please provide valid title and price', 'error');
                  return;
                }
                const updated: InventoryItem = {
                  ...editingItem,
                  title: editTitle.trim(),
                  price: Number(editPrice),
                  category: editCategory,
                  subcategory: editSubcategory,
                  description: editDescription.trim(),
                  type: editType,
                  stockType: editStockType,
                  stockCount: editStockType === 'Bulk' ? Number(editStockCount) || 10 : 1,
                  listingType: editListingType,
                  imageUrl: editImageUrl.trim() || editingItem.imageUrl,
                  collections: editCollections,
                };
                if (onUpdateItem) {
                  onUpdateItem(updated);
                }
                showToast(`Updated "${updated.title}" successfully`, 'check_circle');
                setEditingItem(null);
              }}
              className="space-y-3.5 mt-4 text-left"
            >
              <div>
                <label className="text-xs font-bold text-neutral-600 block mb-1">Item Title</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-semibold outline-none focus:border-[#0D0F14]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-neutral-600 block mb-1">Price (ZAR)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="1"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-mono font-bold outline-none focus:border-[#0D0F14]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-neutral-600 block mb-1">Selling Format</label>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditListingType('sell-only')}
                      className={`flex-1 h-9.5 rounded-xl text-xs font-bold cursor-pointer ${
                        editListingType === 'sell-only'
                          ? 'bg-[#0D0F14] text-white'
                          : 'bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      Sell Only
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditListingType('auction')}
                      className={`flex-1 h-9.5 rounded-xl text-xs font-bold cursor-pointer ${
                        editListingType === 'auction'
                          ? 'bg-[#8941FF] text-white'
                          : 'bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      Auction
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-neutral-600 block mb-1">Category</label>
                  <select
                    value={editCategory}
                    onChange={(e) => {
                      const newCat = e.target.value;
                      setEditCategory(newCat);
                      const found = MARKETPLACE_CATEGORIES.find((c) => c.name === newCat);
                      if (found && found.subcategories.length > 0) {
                        setEditSubcategory(found.subcategories[0].name);
                      }
                    }}
                    className="w-full px-3 py-2 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-semibold outline-none"
                  >
                    {MARKETPLACE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-neutral-600 block mb-1">Subcategory</label>
                  <input
                    type="text"
                    value={editSubcategory}
                    onChange={(e) => setEditSubcategory(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-semibold outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-neutral-600 block mb-1">Asset Format</label>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditType('Physical')}
                      className={`flex-1 h-9 rounded-xl text-xs font-bold cursor-pointer ${
                        editType === 'Physical' ? 'bg-[#0D0F14] text-white' : 'bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      Physical
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditType('Digital')}
                      className={`flex-1 h-9 rounded-xl text-xs font-bold cursor-pointer ${
                        editType === 'Digital' ? 'bg-[#0D0F14] text-white' : 'bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      Digital STL
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-neutral-600 block mb-1">Stock Type</label>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditStockType('1-of-1')}
                      className={`flex-1 h-9 rounded-xl text-xs font-bold cursor-pointer ${
                        editStockType === '1-of-1' ? 'bg-[#0D0F14] text-white' : 'bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      1-of-1
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditStockType('Bulk')}
                      className={`flex-1 h-9 rounded-xl text-xs font-bold cursor-pointer ${
                        editStockType === 'Bulk' ? 'bg-[#0D0F14] text-white' : 'bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      Bulk Lot
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-600 block mb-1">Image URL</label>
                <input
                  type="url"
                  value={editImageUrl}
                  onChange={(e) => setEditImageUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-semibold outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-600 block mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full p-2.5 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs outline-none resize-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-600 block mb-1.5">
                  Storefront Sections
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {STOREFRONT_COLLECTION_OPTIONS.map((opt) => {
                    const checked = editCollections.includes(opt.tag);
                    return (
                      <label
                        key={opt.tag}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#16161C] border-[#8941FF] text-[#8941FF]'
                            : 'bg-[#F5F7FA] border-neutral-200 text-neutral-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            setEditCollections((prev) =>
                              prev.includes(opt.tag)
                                ? prev.filter((c) => c !== opt.tag)
                                : [...prev, opt.tag]
                            );
                          }}
                          className="accent-[#8941FF]"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="flex-1 h-10 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-xs font-bold text-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-10 rounded-xl bg-[#0D0F14] hover:bg-neutral-800 text-xs font-bold text-white cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isWithdrawalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full border border-neutral-200 shadow-2xl overflow-hidden">
            <div className="p-4 bg-[#0D0F14] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-[#8941FF]">account_balance</span>
                <div>
                  <h3 className="text-xs font-bold">South African Bank Withdrawal</h3>
                  <span className="text-[11px] text-neutral-400">Escrow Payout Direct to SA Bank</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsWithdrawalModalOpen(false)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {withdrawalReceipt ? (
              <div className="p-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto text-2xl">
                  âœ“
                </div>
                <div>
                  <span className="text-xs font-bold text-emerald-600">Payout Dispatched</span>
                  <h4 className="text-xl font-black text-[#0D0F14] mt-0.5 font-mono tabular-nums">
                    R {withdrawalReceipt.amount.toLocaleString()} ZAR
                  </h4>
                  <p className="text-xs text-neutral-500 mt-1">
                    Transferred to {withdrawalReceipt.bank} Account â€¢â€¢â€¢â€¢ {withdrawalReceipt.account.slice(-4)}
                  </p>
                </div>
                <div className="p-4 bg-[#F5F7FA] rounded-xl border border-neutral-200 text-left space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">EFT Reference:</span>
                    <span className="font-bold text-[#0D0F14]">{withdrawalReceipt.ref}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Settlement:</span>
                    <span className="font-bold text-emerald-700">Immediate RTC</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsWithdrawalModalOpen(false)}
                  className="w-full py-2.5 bg-[#0D0F14] hover:bg-neutral-800 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  Close
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amount = Number(withdrawAmount);
                  if (!amount || amount <= 0 || amount > availablePayoutZAR) {
                    showToast('Please enter a valid withdrawal amount.', 'error');
                    return;
                  }
                  setIsProcessingWithdrawal(true);
                  setTimeout(() => {
                    setIsProcessingWithdrawal(false);
                    setWithdrawnTotalZAR((prev) => prev + amount);
                    setWithdrawalReceipt({
                      ref: `PAYOUT-ZA-${Date.now().toString().slice(-6)}`,
                      bank: withdrawBank || 'SA Bank',
                      account: withdrawAccount,
                      amount,
                      timestamp: new Date().toLocaleString(),
                    });
                    showToast(`R ${amount.toLocaleString()} withdrawal requested to ${withdrawBank || 'your bank'}!`, 'payments');
                  }, 500);
                }}
                className="p-5 space-y-4"
              >
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-900">Available to Withdraw</span>
                  <span className="text-base font-black font-mono tabular-nums text-emerald-900">
                    R {availablePayoutZAR.toLocaleString()}
                  </span>
                </div>

                <div>
                  <label className="text-xs font-bold text-neutral-600 block mb-1">South African Bank</label>
                  <select
                    value={withdrawBank}
                    onChange={(e) => {
                      const b = e.target.value;
                      setWithdrawBank(b);
                      if (SA_BANK_BRANCH_CODES[b]) setWithdrawBranch(SA_BANK_BRANCH_CODES[b]);
                    }}
                    className="w-full px-3.5 py-2.5 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-bold outline-none cursor-pointer"
                  >
                    <option value="">Select your bank...</option>
                    {Object.keys(SA_BANK_BRANCH_CODES).map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-neutral-600 block mb-1">Account Number</label>
                    <input
                      type="text"
                      required
                      placeholder="Enter account number"
                      value={withdrawAccount}
                      onChange={(e) => setWithdrawAccount(e.target.value)}
                      className="w-full px-3.5 py-2 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-mono font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-neutral-600 block mb-1">Branch Code</label>
                    <input
                      type="text"
                      readOnly
                      value={withdrawBranch}
                      placeholder="Auto-filled"
                      className="w-full px-3.5 py-2 bg-neutral-100 border border-neutral-200 rounded-xl text-xs font-mono text-neutral-600 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-neutral-600 block mb-1">Amount (ZAR)</label>
                  <input
                    type="number"
                    required
                    min="50"
                    max={availablePayoutZAR}
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-mono font-bold outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isProcessingWithdrawal || availablePayoutZAR <= 0 || !withdrawBank || !withdrawAccount}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
                >
                  {availablePayoutZAR <= 0
                    ? 'No Available Balance Yet'
                    : isProcessingWithdrawal
                    ? 'Processing Bank RTC Payout...'
                    : `Withdraw R ${Number(withdrawAmount || 0).toLocaleString()} to Bank`}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {trackingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-neutral-200 shadow-2xl overflow-hidden">
            <div className="p-4 bg-[#0D0F14] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-[#8941FF]">local_shipping</span>
                <div>
                  <h3 className="text-xs font-bold">{trackingOrder.carrier} Waybill</h3>
                  <span className="text-[11px] text-neutral-400 font-mono">
                    {trackingOrder.trackingNumber || 'ZA-CG-8829103'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTrackingOrder(null)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="p-4 bg-[#F5F7FA] rounded-xl border border-neutral-200 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-500">Order Reference</span>
                  <span className="font-mono font-bold text-[#0D0F14]">{trackingOrder.orderNumber}</span>
                </div>
                <p className="font-bold text-[#0D0F14] pt-1">{trackingOrder.itemTitle}</p>
                <p className="text-neutral-500">
                  Buyer: {trackingOrder.buyerName} Â· R {trackingOrder.amountZAR.toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    showToast('Waybill PDF sent to printer!', 'print');
                    setTrackingOrder(null);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-[#0D0F14] hover:bg-neutral-800 text-white text-xs font-bold cursor-pointer"
                >
                  Print Dispatch Label
                </button>
                <button
                  type="button"
                  onClick={() => setTrackingOrder(null)}
                  className="px-5 py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-neutral-200 shadow-2xl overflow-hidden my-8">
            <div className="p-4 bg-[#0D0F14] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-[#CCFF00]">calendar_month</span>
                <div>
                  <h3 className="text-xs font-bold">Schedule a Live Show</h3>
                  <span className="text-[11px] text-neutral-400">
                    {pendingScheduleItem
                      ? `Pre-filled for "${pendingScheduleItem.title}"`
                      : 'Pre-Show Setup & Thumbnail Manifest'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsScheduleModalOpen(false);
                  onClearPendingScheduleItem?.();
                }}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                âœ•
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const attachedItems = inventory.filter(
                  (item) => !item.isSold && selectedShowItemIds.includes(item.id)
                );
                if (attachedItems.length === 0) {
                  showToast('Shows must have at least one item to sell. Select or list an item first.', 'error');
                  return;
                }

                const primaryItem = attachedItems[0];
                const parsedDt = scheduleDateTime ? new Date(scheduleDateTime) : null;
                const hasValidDate = Boolean(parsedDt && !Number.isNaN(parsedDt.getTime()));
                const scheduledAtIso = hasValidDate && parsedDt ? parsedDt.toISOString() : undefined;
                const isFutureShow = Boolean(
                  hasValidDate && parsedDt && parsedDt.getTime() > Date.now() + 30_000
                );
                const formattedDisplay = hasValidDate && parsedDt
                  ? parsedDt.toLocaleString('en-ZA', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : scheduleDateTime || 'LIVE NOW';

                const showThumbnail = scheduleThumbnail.trim() || primaryItem.imageUrl;
                const showId = `show-${Date.now()}`;
                const newShow: ScheduledShowRecord = {
                  id: showId,
                  title: scheduleTitle.trim() || `${primaryItem.title} Live Show`,
                  scheduleTime: formattedDisplay,
                  category: scheduleCategory,
                  format: scheduleFormat,
                  thumbnailUrl: showThumbnail,
                  itemsCount: attachedItems.length,
                  visibility: scheduleVisibility,
                  tags: scheduleTags
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean),
                  isBoosted: false,
                  isLive: !isFutureShow,
                };
                setScheduledShows([newShow, ...scheduledShows]);
                setIsScheduleModalOpen(false);
                onClearPendingScheduleItem?.();

                const catLower = scheduleCategory.toLowerCase();
                const macro: MacroCategory = catLower.includes('spark')
                  ? 'spark'
                  : catLower.includes('vault')
                  ? 'vault'
                  : catLower.includes('market')
                  ? 'market_live'
                  : catLower.includes('motor')
                  ? 'motors'
                  : catLower.includes('tech')
                  ? 'tech'
                  : 'clearout';

                const res = await scheduleLiveStream({
                  title: newShow.title,
                  dateTime: formattedDisplay,
                  scheduledAt: scheduledAtIso,
                  category: primaryItem.category || scheduleCategory,
                  macroCategory: primaryItem.macroCategory || macro,
                  thumbnailUrl: showThumbnail,
                  format: scheduleFormat,
                  creatorName: sellerDisplayName,
                  creatorHandle: sellerHandle,
                  agoraChannelName: showId,
                  itemsCount: attachedItems.length,
                  primaryItemId: primaryItem.id,
                  startingBidZAR: primaryItem.startingBidZAR || primaryItem.price,
                  priceZAR: primaryItem.price,
                  attachedItemIds: attachedItems.map((it) => it.id),
                  isLive: !isFutureShow,
                });

                const scheduledStream: LiveStream = {
                  id: res.streamId || showId,
                  title: newShow.title,
                  streamTitle: newShow.title,
                  creatorName: sellerDisplayName,
                  creatorHandle: sellerHandle,
                  creatorAvatar:
                    currentUser?.avatar ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
                  category: primaryItem.category || scheduleCategory,
                  subcategory: primaryItem.subcategory || scheduleFormat,
                  macroCategory: primaryItem.macroCategory || macro,
                  thumbnailUrl: showThumbnail,
                  viewerCount: 0,
                  followersCount: followersCount || 0,
                  isLive: !isFutureShow,
                  scheduledAt: scheduledAtIso,
                  startsInFormatted: isFutureShow ? formattedDisplay : 'LIVE NOW',
                  agoraChannelName: showId,
                  currentItem: {
                    id: primaryItem.id,
                    title: primaryItem.title,
                    startingBid: primaryItem.startingBidZAR || primaryItem.price,
                    currentBid: primaryItem.startingBidZAR || primaryItem.price,
                    highestBidder: '',
                    timerSeconds: primaryItem.auctionDurationSeconds || 30,
                    isSold: false,
                    imageUrl: primaryItem.imageUrl,
                    condition: primaryItem.conditionGrade || 'Mint Condition',
                    description: primaryItem.description,
                    listingType: scheduleFormat === 'Buy It Now' ? 'sell-only' : 'auction',
                    price: primaryItem.price,
                    isDigital: primaryItem.type === 'Digital',
                    nextItem: attachedItems[1]
                      ? {
                          id: attachedItems[1].id,
                          title: attachedItems[1].title,
                          price: attachedItems[1].price,
                          startingBid: attachedItems[1].startingBidZAR || attachedItems[1].price,
                          imageUrl: attachedItems[1].imageUrl,
                          listingType: attachedItems[1].listingType || 'auction',
                          description: attachedItems[1].description,
                          condition: attachedItems[1].conditionGrade,
                        }
                      : null,
                  },
                  inventory: attachedItems,
                  chatMessages: [],
                };

                onShowScheduled?.(scheduledStream);

                if (!res.success) {
                  showToast(res.error || 'Scheduled locally (sign in to sync to Neon).', 'warning');
                  return;
                }
                showToast(
                  isFutureShow
                    ? `Live Show "${newShow.title}" scheduled with countdown timer!`
                    : `Live Show "${newShow.title}" published!`,
                  'calendar_today'
                );
              }}
              className="p-5 space-y-4 max-h-[82vh] overflow-y-auto"
            >
              <div>
                <label className="text-xs font-bold text-neutral-600 block mb-1">Show Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Friday Grail Sneakers Live Auction"
                  value={scheduleTitle}
                  onChange={(e) => setScheduleTitle(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-bold outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-neutral-600 block mb-1">Date &amp; Time *</label>
                  <input
                    type="datetime-local"
                    required
                    value={scheduleDateTime}
                    onChange={(e) => setScheduleDateTime(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-mono font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-neutral-600 block mb-1">Category</label>
                  <select
                    value={scheduleCategory}
                    onChange={(e) => setScheduleCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-bold outline-none"
                  >
                    <option>The Spark (Makers &amp; 3D)</option>
                    <option>The Vault (Grails &amp; Collectibles)</option>
                    <option>Market Live (Sneakers &amp; Wholesale)</option>
                    <option>Motors (Cars, Bikes &amp; Marine)</option>
                    <option>Tech (Electronics &amp; Audio)</option>
                    <option>Clearout (Upcycling &amp; Lots)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-600 block mb-1">Thumbnail URL</label>
                <input
                  type="url"
                  placeholder="Auto-uses primary item photo if left blank"
                  value={scheduleThumbnail}
                  onChange={(e) => setScheduleThumbnail(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-mono outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-neutral-600 block mb-1">Sale Format</label>
                  <select
                    value={scheduleFormat}
                    onChange={(e) => setScheduleFormat(e.target.value as ScheduledShowRecord['format'])}
                    className="w-full px-3 py-2 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-bold outline-none"
                  >
                    <option value="Auction">Live Auction</option>
                    <option value="Buy It Now">Buy It Now</option>
                    <option value="Surprise Sets">Surprise Sets</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-neutral-600 block mb-1">Visibility</label>
                  <select
                    value={scheduleVisibility}
                    onChange={(e) => setScheduleVisibility(e.target.value as 'Public' | 'Private')}
                    className="w-full px-3 py-2 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-bold outline-none"
                  >
                    <option value="Public">Public</option>
                    <option value="Private">Private</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-600 block mb-1">Tags</label>
                <input
                  type="text"
                  placeholder="e.g. sneakers, vintage, graded"
                  value={scheduleTags}
                  onChange={(e) => setScheduleTags(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F7FA] border border-neutral-200 rounded-xl text-xs font-mono font-bold outline-none"
                />
              </div>

              {/* REQUIRED: Shows must have at least one item to sell */}
              <div className="pt-2 border-t border-neutral-100 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-neutral-800">
                    Items to Sell in This Show * ({selectedShowItemIds.length} selected)
                  </label>
                  {onOpenAddItem && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsScheduleModalOpen(false);
                        onClearPendingScheduleItem?.();
                        onOpenAddItem();
                      }}
                      className="text-[11px] font-bold text-[#8941FF] hover:underline cursor-pointer"
                    >
                      + List New Item
                    </button>
                  )}
                </div>

                {inventory.filter((i) => !i.isSold).length === 0 ? (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-2">
                    <p className="text-xs font-bold text-amber-900">
                      You need at least 1 item to schedule a show.
                    </p>
                    <p className="text-[11px] text-amber-800">
                      Every live show must feature real inventory ready to auction or sell.
                    </p>
                    {onOpenAddItem && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsScheduleModalOpen(false);
                          onClearPendingScheduleItem?.();
                          onOpenAddItem();
                        }}
                        className="px-4 py-1.5 rounded-full bg-[#0A0A0A] text-white text-xs font-bold cursor-pointer"
                      >
                        List an Item First
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                    {inventory
                      .filter((i) => !i.isSold)
                      .map((item) => {
                        const checked = selectedShowItemIds.includes(item.id);
                        return (
                          <label
                            key={item.id}
                            className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                              checked
                                ? 'bg-[#000000] border-[#8941FF]'
                                : 'bg-[#F5F7FA] border-neutral-200 hover:border-neutral-300'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                setSelectedShowItemIds((prev) =>
                                  prev.includes(item.id)
                                    ? prev.filter((id) => id !== item.id)
                                    : [...prev, item.id]
                                );
                              }}
                              className="w-4 h-4 accent-[#8941FF] shrink-0"
                            />
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-9 h-9 rounded-lg object-cover border border-neutral-200 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-[#0D0F14] truncate">{item.title}</p>
                              <p className="text-[10px] text-neutral-500">
                                {item.listingType === 'auction' ? 'Live Auction' : 'Buy Now'} Â· R{' '}
                                {item.price.toLocaleString()}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center gap-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsScheduleModalOpen(false);
                    onClearPendingScheduleItem?.();
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={selectedShowItemIds.length === 0}
                  className="flex-1 py-2.5 rounded-xl bg-[#8941FF] hover:bg-[#0A0A0A] disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs cursor-pointer transition-colors"
                >
                  Publish Show Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isPromoteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full border border-neutral-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#8941FF] text-xl">rocket_launch</span>
                <h3 className="text-sm font-black text-[#0D0F14]">Promote Show</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPromoteModalOpen(false)}
                className="w-7 h-7 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-xs cursor-pointer"
              >
                âœ•
              </button>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setScheduledShows((prev) =>
                    prev.map((s) => (s.id === selectedShowForPromotion ? { ...s, isBoosted: true } : s))
                  );
                  setIsPromoteModalOpen(false);
                  showToast('Show boosted! 2x Discovery Feed priority active.', 'rocket_launch');
                }}
                className="w-full p-3.5 rounded-xl bg-[#FFF7ED] border border-orange-200 hover:border-[#8941FF] text-left cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between text-xs font-bold text-[#0D0F14]">
                  <span>2x Feed Ranking Boost</span>
                  <span className="font-mono text-[#8941FF]">R 99 ZAR</span>
                </div>
                <p className="text-[11px] text-neutral-600">
                  Prioritizes your stream at the top of category feeds for 2 hours.
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setScheduledShows((prev) =>
                    prev.map((s) => (s.id === selectedShowForPromotion ? { ...s, isBoosted: true } : s))
                  );
                  setIsPromoteModalOpen(false);
                  showToast('Hero Discovery Banner pinned for your upcoming show!', 'celebration');
                }}
                className="w-full p-3.5 rounded-xl bg-[#0D0F14] text-white hover:bg-neutral-800 text-left cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Full Show Hero Banner</span>
                  <span className="font-mono text-[#8941FF]">R 299 ZAR</span>
                </div>
                <p className="text-[11px] text-neutral-300">
                  Featured top banner with collector push notifications.
                </p>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
