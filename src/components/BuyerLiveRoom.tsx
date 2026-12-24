import React, { useState, useEffect, useRef } from 'react';
import AgoraRTC, {
  IAgoraRTCClient,
  ICameraVideoTrack,
  IMicrophoneAudioTrack,
  ILocalVideoTrack,
  ILocalAudioTrack,
} from 'agora-rtc-sdk-ng';
import { LiveStream, ChatMessage } from '../types';
import { useAgoraStream } from '../hooks/useAgoraStream';
import AgoraSettingsModal from './AgoraSettingsModal';
import { liveSync } from '../services/liveSyncBus';
import {
  DEFAULT_AGORA_CHANNEL,
  fetchAgoraRtcToken,
  getActiveAgoraCredentials,
  isConfiguredAgoraAppId,
} from '../services/agoraService';
import {
  placeBid,
  sendStreamChat,
  fetchStreamChats,
  subscribeToStreamUpdates,
} from '../services/apiClient';
import { useAppUser, deriveHandleFromClerkUser } from '../services/clerkAuth';
import {
  MARKETING_SHOWCASE_ENABLED,
  MARKETING_INVENTORY,
  getMarketingChatsForStream,
} from '../services/marketingShowcaseData';

interface BuyerLiveRoomProps {
  stream: LiveStream | null | undefined;
  allStreams?: LiveStream[];
  currentUser?: {
    id: string;
    name: string;
    handle: string;
  };
  isJoined?: boolean;
  hasRegisteredCard?: boolean;
  canParticipate?: boolean;
  onRequireVerificationOrAuth?: () => void;
  onRequestJoinAuction?: (
    auction: { id: string; title: string; sellerHandle?: string; imageUrl?: string },
    onReady?: () => void
  ) => boolean;
  onSelectStream?: (stream: LiveStream) => void;
  onBackToHome: () => void;
  onRouteToCheckout: (item: {
    itemId?: string;
    streamId?: string;
    title: string;
    price: number;
    sellerName: string;
    sellerHandle?: string;
    imageUrl: string;
    isDigital?: boolean;
  }) => void;
  onOpenWinnerSellerChat?: (info: { lotTitle: string; sellerName: string; winnerName: string; priceZAR: number; imageUrl?: string }) => void;
  showToast: (msg: string, icon?: string) => void;
}

export interface ShopItem {
  id: string;
  title: string;
  priceZAR: number;
  bidsCount?: number;
  qty: number;
  type: 'Buy Now' | 'Auction' | 'Giveaway' | 'Sold';
  imageUrl: string;
  isBookmarked?: boolean;
  description?: string;
  condition?: string;
}

const BROADCAST_VIDEOS = [
  'https://pub-f9b4281225b243478dd20017894c3cab.r2.dev/showcase/Seller_showing_vintage_jacket_e011b7c3_1080p_c632b291.mp4',
  'https://pub-f9b4281225b243478dd20017894c3cab.r2.dev/showcase/Streetwear_seller_showing_sneake__aad30381_1080p_20e19582.mp4',
  'https://pub-f9b4281225b243478dd20017894c3cab.r2.dev/showcase/Man_auctioning_smartphone_in_stream_461bed24_1080p_1__cfc4707a.mp4',
  'https://pub-f9b4281225b243478dd20017894c3cab.r2.dev/showcase/Artist_displaying_beaded_artwork_845621c6_1080p_267a32f7.mp4',
];

interface FloatingHeart {
  id: number;
  rightOffset: number;
  scale: number;
}

export default function BuyerLiveRoom({
  stream,
  allStreams,
  currentUser,
  isJoined = false,
  hasRegisteredCard = false,
  canParticipate = true,
  onRequireVerificationOrAuth,
  onRequestJoinAuction,
  onSelectStream,
  onBackToHome,
  onRouteToCheckout,
  onOpenWinnerSellerChat,
  showToast,
}: BuyerLiveRoomProps) {
  // Mobile/Tablet mode: 'preview' vs 'interactive'
  const [mobileViewMode, setMobileViewMode] = useState<'preview' | 'interactive'>('preview');

  // Live Stream WebRTC State
  const agora = useAgoraStream();
  const [isAgoraModalOpen, setIsAgoraModalOpen] = useState(false);

  const buildShowcaseShopFallback = (targetStream?: LiveStream | null): ShopItem[] => {
    if (!MARKETING_SHOWCASE_ENABLED) return [];
    const matching = targetStream?.macroCategory
      ? MARKETING_INVENTORY.filter((inv) => inv.macroCategory === targetStream.macroCategory)
      : [];
    const others = MARKETING_INVENTORY.filter((inv) => !matching.some((m) => m.id === inv.id));
    return [...matching, ...others].slice(0, 4).map((inv) => ({
      id: inv.id,
      title: inv.title,
      priceZAR: inv.price,
      qty: inv.stockCount || 1,
      type: inv.listingType === 'sell-only' ? 'Buy Now' : 'Auction',
      imageUrl: inv.imageUrl,
      description: inv.description,
    }));
  };

  // Shop Items & Active Featured Lot
  const [shopItems, setShopItems] = useState<ShopItem[]>(() => {
    if (stream?.inventory && stream.inventory.length > 0) {
      return stream.inventory.map((inv) => ({
        id: inv.id,
        title: inv.title,
        priceZAR: inv.price,
        qty: inv.stockCount || 1,
        type: inv.listingType === 'sell-only' ? 'Buy Now' : 'Auction',
        imageUrl: inv.imageUrl,
        description: inv.description,
      }));
    }
    return buildShowcaseShopFallback(stream);
  });

  const [featuredItem, setFeaturedItem] = useState<ShopItem>(() => {
    if (stream?.currentItem) {
      const isSellOnly = stream.currentItem.listingType === 'sell-only';
      return {
        id: stream.currentItem.id || 'feat-active',
        title: stream.currentItem.title,
        priceZAR: stream.currentItem.currentBid || stream.currentItem.startingBid || stream.currentItem.price || 0,
        qty: 1,
        type: isSellOnly ? 'Buy Now' : 'Auction',
        imageUrl: stream.currentItem.imageUrl || stream.thumbnailUrl || '',
        description: stream.currentItem.description,
        condition: stream.currentItem.condition || 'Verified',
      };
    }
    return {
      id: '',
      title: 'Awaiting Featured Lot',
      priceZAR: 0,
      qty: 1,
      type: 'Auction',
      imageUrl: stream?.thumbnailUrl || '',
      description: '',
      condition: '',
    };
  });

  const toNextShopItem = (raw: any): ShopItem | null => {
    if (!raw || !raw.title) return null;
    return {
      id: raw.id || 'next-lot',
      title: raw.title,
      priceZAR: Number(raw.price || raw.startingBid || raw.currentBid || 0),
      qty: Number(raw.stockCount || raw.qty || 1),
      type: raw.listingType === 'sell-only' ? 'Buy Now' : 'Auction',
      imageUrl: raw.imageUrl || stream?.thumbnailUrl || '',
      description: raw.description,
      condition: raw.condition,
    };
  };

  // Single explicitly queued "Up Next" item chosen by seller (undefined = auto-pick next from multi-item shop)
  const [explicitNextItem, setExplicitNextItem] = useState<ShopItem | null | undefined>(() =>
    stream?.currentItem?.nextItem !== undefined
      ? toNextShopItem(stream.currentItem.nextItem)
      : undefined
  );

  // Bidding & Live Countdown
  const [currentBid, setCurrentBid] = useState<number>(featuredItem.priceZAR);
  const [highestBidder, setHighestBidder] = useState<string>(
    stream?.currentItem?.highestBidder || 'No bids yet'
  );
  const [timerSeconds, setTimerSeconds] = useState<number>(15);
  const [selectedIncrement, setSelectedIncrement] = useState<number>(50);
  const [customBidAmount, setCustomBidAmount] = useState<string>('');
  const [isCustomBidOpen, setIsCustomBidOpen] = useState(false);
  const [isMaxBidAutoToggle, setIsMaxBidAutoToggle] = useState(false);
  const [activeAutoBidLimit, setActiveAutoBidLimit] = useState<number | null>(null);
  const [activePreBidItem, setActivePreBidItem] = useState<ShopItem | null>(null);
  const [preBidAmount, setPreBidAmount] = useState<string>('');
  const [isSuddenDeath, setIsSuddenDeath] = useState(false);
  const [showWinnerPopover, setShowWinnerPopover] = useState(false);

  // Auction Concluded & Bidding Open status
  const [isAuctionConcluded, setIsAuctionConcluded] = useState<boolean>(
    Boolean((stream?.currentItem as any)?.isSold)
  );
  const [isBiddingOpen, setIsBiddingOpen] = useState<boolean>(
    (stream?.currentItem as any)?.isSold
      ? false
      : (stream?.currentItem as any)?.biddingOpen !== undefined
      ? Boolean((stream?.currentItem as any)?.biddingOpen)
      : true
  );
  const [streamCloseCountdown, setStreamCloseCountdown] = useState<number | null>(null);
  const [pendingWonLot, setPendingWonLot] = useState<{
    itemId?: string;
    streamId?: string;
    title: string;
    price: number;
    sellerName: string;
    sellerHandle?: string;
    imageUrl: string;
  } | null>(null);
  const formatAtHandle = (val: string) => {
    const clean = (val || '').trim();
    if (!clean) return '@member';
    return clean.startsWith('@') ? clean : `@${clean}`;
  };

  // Refs to prevent stale closures in polling & BroadcastChannel listeners and deduplicate gavel drops
  const featuredItemRef = useRef<ShopItem>(featuredItem);
  featuredItemRef.current = featuredItem;
  const isAuctionConcludedRef = useRef<boolean>(isAuctionConcluded);
  isAuctionConcludedRef.current = isAuctionConcluded;
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;
  const onRouteToCheckoutRef = useRef(onRouteToCheckout);
  onRouteToCheckoutRef.current = onRouteToCheckout;
  const concludedLotIdRef = useRef<string | null>(
    (stream?.currentItem as any)?.isSold ? (stream?.currentItem?.id || 'feat-active') : null
  );
  const lastBidWasLocalRef = useRef<boolean>(false);

  // In-Auction Continuous Scrolling between broadcasts (Swipe & Scroll Navigation)
  const handleNextStream = () => {
    if (!allStreams || allStreams.length <= 1 || !onSelectStream || !stream) return;
    const curIdx = allStreams.findIndex((s) => s.id === stream.id);
    const nextIdx = (curIdx + 1) % allStreams.length;
    onSelectStream(allStreams[nextIdx]);
    const targetTitle = allStreams[nextIdx].currentItem?.title || allStreams[nextIdx].creatorName;
    showToast(`Swiped to: ${targetTitle}`, 'swipe_up');
  };

  const handlePrevStream = () => {
    if (!allStreams || allStreams.length <= 1 || !onSelectStream || !stream) return;
    const curIdx = allStreams.findIndex((s) => s.id === stream.id);
    const prevIdx = (curIdx - 1 + allStreams.length) % allStreams.length;
    onSelectStream(allStreams[prevIdx]);
    const targetTitle = allStreams[prevIdx].currentItem?.title || allStreams[prevIdx].creatorName;
    showToast(`Swiped to: ${targetTitle}`, 'swipe_down');
  };

  const touchStartYRef = useRef<number>(0);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0].clientY;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = touchStartYRef.current - e.changedTouches[0].clientY;
    if (diff > 65) {
      handleNextStream();
    } else if (diff < -65) {
      handlePrevStream();
    }
  };

  const lastWheelTimeRef = useRef<number>(0);
  const handleWheelScroll = (e: React.WheelEvent) => {
    const now = Date.now();
    if (now - lastWheelTimeRef.current < 700) return;
    if (Math.abs(e.deltaY) > 50) {
      lastWheelTimeRef.current = now;
      if (e.deltaY > 0) {
        handleNextStream();
      } else {
        handlePrevStream();
      }
    }
  };

  // Sync state when active stream switches
  useEffect(() => {
    if (stream?.inventory && stream.inventory.length > 0) {
      const converted: ShopItem[] = stream.inventory.map((inv) => ({
        id: inv.id,
        title: inv.title,
        priceZAR: inv.price,
        qty: inv.stockCount || 1,
        type: inv.listingType === 'sell-only' ? 'Buy Now' : 'Auction',
        imageUrl: inv.imageUrl,
        description: inv.description,
      }));
      setShopItems(converted);
    } else {
      setShopItems(buildShowcaseShopFallback(stream));
    }
    if (stream?.currentItem) {
      const isSellOnly = stream.currentItem.listingType === 'sell-only';
      const itemIsSold = Boolean((stream.currentItem as any).isSold);
      const itemBiddingOpen =
        itemIsSold
          ? false
          : (stream.currentItem as any).biddingOpen !== undefined
          ? Boolean((stream.currentItem as any).biddingOpen)
          : true;

      setFeaturedItem({
        id: stream.currentItem.id || 'feat-active',
        title: stream.currentItem.title,
        priceZAR: stream.currentItem.currentBid || stream.currentItem.startingBid || stream.currentItem.price || 0,
        qty: 1,
        type: isSellOnly ? 'Buy Now' : 'Auction',
        imageUrl: stream.currentItem.imageUrl || stream.thumbnailUrl || '',
        description: stream.currentItem.description,
        condition: stream.currentItem.condition || 'Verified',
      });
      setCurrentBid(
        (stream.currentItem as any).finalPrice ||
          stream.currentItem.currentBid ||
          stream.currentItem.startingBid ||
          stream.currentItem.price ||
          0
      );
      setHighestBidder(
        (stream.currentItem as any).winner ||
          stream.currentItem.highestBidder ||
          'No bids yet'
      );
      setIsAuctionConcluded(itemIsSold);
      setIsBiddingOpen(itemBiddingOpen);
      setExplicitNextItem(
        (stream.currentItem as any).nextItem !== undefined
          ? toNextShopItem((stream.currentItem as any).nextItem)
          : undefined
      );
      concludedLotIdRef.current = itemIsSold ? (stream.currentItem.id || 'feat-active') : null;
    } else {
      setIsAuctionConcluded(false);
      setIsBiddingOpen(true);
      setExplicitNextItem(undefined);
      concludedLotIdRef.current = null;
    }
    lastBidWasLocalRef.current = false;
    setTimerSeconds(60);
    setStreamCloseCountdown(null);
    setShowWinnerPopover(false);
  }, [stream?.id]);

  // Compute the single "Up Next" coming item for this stream (only shown when seller has multiple items or queued one)
  const nextComingItem: ShopItem | null = React.useMemo(() => {
    if (explicitNextItem !== undefined) {
      if (!explicitNextItem) return null;
      if (explicitNextItem.id === featuredItem.id && !isAuctionConcluded) return null;
      return explicitNextItem;
    }
    if (shopItems.length <= 1) return null;
    const activeIdx = shopItems.findIndex((item) => item.id === featuredItem.id);
    if (activeIdx >= 0) {
      for (let offset = 1; offset < shopItems.length; offset += 1) {
        const candidate = shopItems[(activeIdx + offset) % shopItems.length];
        if (candidate && candidate.id !== featuredItem.id && candidate.type !== 'Sold') {
          return candidate;
        }
      }
      return null;
    }
    return shopItems.find((item) => item.id !== featuredItem.id && item.type !== 'Sold') || null;
  }, [explicitNextItem, shopItems, featuredItem.id, isAuctionConcluded]);

  // Auction Win Handler:
  // 1. Winner is automatically sent to Paystack Checkout.
  // 2. Watchers/bidders immediately see "Awaiting Next Item" in the auction card while stream stays live.
  const handleAuctionWin = (
    winner: string,
    finalPrice: number,
    soldItemOverride?: { id?: string; title?: string; imageUrl?: string }
  ) => {
    const activeLot = featuredItemRef.current;
    const lotKey = soldItemOverride?.id || activeLot.id || 'active-lot';
    if (concludedLotIdRef.current === lotKey && isAuctionConcludedRef.current) {
      return;
    }

    concludedLotIdRef.current = lotKey;
    const wonTitle = soldItemOverride?.title || activeLot.title;
    const wonImage = soldItemOverride?.imageUrl || activeLot.imageUrl;
    const sellerDisplayName = stream?.creatorName || 'Blaka Seller';

    setIsAuctionConcluded(true);
    setIsBiddingOpen(false);
    setShowWinnerPopover(false);
    setHighestBidder(winner);
    setCurrentBid(finalPrice);

    const cleanWinner = (winner || '').replace(/^@/, '').toLowerCase();
    const cleanHandle = (currentUserRef.current?.handle || '').replace(/^@/, '').toLowerCase();
    const cleanName = (currentUserRef.current?.name || '').toLowerCase();

    const isCurrentWinner =
      lastBidWasLocalRef.current ||
      cleanWinner === 'you' ||
      (cleanHandle !== '' && cleanWinner === cleanHandle) ||
      (cleanName !== '' && cleanWinner === cleanName);

    lastBidWasLocalRef.current = false;

    const winningHandleDisplay = formatAtHandle(winner);
    const streamCreatorHandle = stream?.creatorHandle
      ? formatAtHandle(stream.creatorHandle)
      : formatAtHandle(sellerDisplayName.toLowerCase().replace(/[\s_]+/g, '_'));

    setChatMessages((prev) => [
      ...prev,
      {
        id: `sold-${Date.now()}`,
        userId: 'system-gavel',
        username: 'AUCTIONEER',
        text: `🔨 SOLD TO ${winningHandleDisplay} FOR R ${finalPrice.toLocaleString()}! Awaiting next item from host.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSystem: true,
        userColor: 'bg-[#8941FF] text-white',
      },
    ]);

    if (isCurrentWinner) {
      const wonPayload = {
        itemId: soldItemOverride?.id || activeLot.id,
        streamId: stream?.id,
        title: wonTitle,
        price: finalPrice,
        sellerName: streamCreatorHandle,
        sellerHandle: streamCreatorHandle,
        imageUrl: wonImage,
      };
      setPendingWonLot(wonPayload);
      showToast(`🎉 You won "${wonTitle}"! Opening Paystack checkout...`, 'celebration');
      setTimeout(() => {
        onRouteToCheckoutRef.current(wonPayload);
      }, 450);
    } else {
      showToast(`🔨 Sold to ${winningHandleDisplay} for R ${finalPrice.toLocaleString()} — Awaiting next item`, 'gavel');
    }
  };

  // Likes & Floating Hearts
  const [likeCount, setLikeCount] = useState<number>(stream?.hypeBoosts || 0);
  const [hasLiked, setHasLiked] = useState<boolean>(false);
  const [floatingHearts, setFloatingHearts] = useState<FloatingHeart[]>([]);

  // Social & Audio
  const [isFollowing, setIsFollowing] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [videoIndex, setVideoIndex] = useState(0);
  const [isCatalogDrawerOpen, setIsCatalogDrawerOpen] = useState(false);
  const [shopFilter, setShopFilter] = useState<'All' | 'Auction' | 'Buy Now'>('All');
  const [shopSearch, setShopSearch] = useState('');

  // Chat stream (Real Neon stream_chats with showcase fallback when enabled)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    MARKETING_SHOWCASE_ENABLED && stream ? getMarketingChatsForStream(stream) : []
  );
  const [chatInput, setChatInput] = useState('');
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const chatWebBottomRef = useRef<HTMLDivElement>(null);

  // Load stream chats from Neon API on mount
  useEffect(() => {
    if (!stream?.id) {
      setChatMessages([]);
      return;
    }
    let isCancelled = false;
    const loadChats = async () => {
      const dbChats = await fetchStreamChats(stream.id);
      if (!isCancelled) {
        if (dbChats && dbChats.length > 0) {
          setChatMessages(
            dbChats.map((c: any) => ({
              id: c.id,
              userId: c.user_handle || c.username,
              username: c.username,
              text: c.text,
              timestamp: new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              isSystem: c.is_system,
              isBid: c.is_bid,
              isWin: c.is_winner_notification,
              userColor: c.is_winner_notification
                ? 'bg-[#8941FF] text-white'
                : c.is_bid
                ? 'bg-emerald-600 text-white'
                : undefined,
            }))
          );
        } else {
          setChatMessages(MARKETING_SHOWCASE_ENABLED ? getMarketingChatsForStream(stream) : []);
        }
      }
    };
    loadChats();
    return () => {
      isCancelled = true;
    };
  }, [stream?.id]);

  // Neon API Live Stream & Chat Sync
  const { user: clerkUser } = useAppUser();
  useEffect(() => {
    if (!stream?.id) return;
    const unsub = subscribeToStreamUpdates(stream.id, {
      onStreamUpdate: (updatedStream) => {
        const item: any = updatedStream.currentItem;
        if (item) {
          const isSellOnly = item.listingType === 'sell-only';
          const prevLotId = featuredItemRef.current?.id;
          const isNewLot = Boolean(item.id && item.id !== prevLotId);

          setFeaturedItem({
            id: item.id || 'feat-active',
            title: item.title,
            priceZAR: item.currentBid || item.price || item.startingBid || 100,
            qty: 1,
            type: isSellOnly ? 'Buy Now' : 'Auction',
            imageUrl: item.imageUrl || stream.thumbnailUrl || '',
            description: item.description,
            condition: item.condition || 'Verified',
          });
          setCurrentBid(item.finalPrice || item.currentBid || item.price || item.startingBid || 100);
          if (item.highestBidder) {
            const cleanBidder = String(item.highestBidder).replace(/^@/, '').toLowerCase();
            const cleanHandle = (
              currentUserRef.current?.handle ||
              deriveHandleFromClerkUser(clerkUser)
            )
              .replace(/^@/, '')
              .toLowerCase();
            if (cleanBidder !== 'you' && cleanHandle && cleanBidder !== cleanHandle) {
              lastBidWasLocalRef.current = false;
            }
            setHighestBidder(item.highestBidder);
          }

          if (item.nextItem !== undefined) {
            setExplicitNextItem(toNextShopItem(item.nextItem));
          }

          if (item.isSold) {
            handleAuctionWin(
              item.winner || item.highestBidder || 'buyer',
              item.finalPrice || item.currentBid || item.price,
              item
            );
          } else {
            if (isNewLot || isAuctionConcludedRef.current) {
              concludedLotIdRef.current = null;
              lastBidWasLocalRef.current = false;
              setIsAuctionConcluded(false);
              setShowWinnerPopover(false);
              setIsBiddingOpen(item.biddingOpen === true);
              setTimerSeconds(item.timerSeconds || 60);
              if (item.biddingOpen !== true) {
                showToast(`✨ Host is showcasing: ${item.title}`, 'campaign');
              }
            } else if (typeof item.biddingOpen === 'boolean') {
              setIsAuctionConcluded(false);
              setIsBiddingOpen(item.biddingOpen);
              if (item.biddingOpen) {
                setTimerSeconds(item.timerSeconds || 60);
              }
            }
          }
        }
      },
      onNewChat: (newChat) => {
        setChatMessages((prev) => {
          if (prev.some((m) => m.id === newChat.id)) return prev;
          return [
            ...prev,
            {
              id: newChat.id,
              userId: newChat.user_id || newChat.username,
              username: newChat.username,
              text: newChat.text,
              timestamp: new Date(newChat.created_at).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
              isSystem: newChat.is_system,
              isBid: newChat.is_bid,
              isWin: newChat.is_win,
              userColor: newChat.is_win
                ? 'bg-[#8941FF] text-white'
                : newChat.is_bid
                ? 'bg-emerald-600 text-white'
                : undefined,
            },
          ];
        });
      },
    });

    return () => {
      unsub();
    };
  }, [stream?.id]);

  // Real-time WebRTC Live Stream State
  const [isAgoraLiveActive, setIsAgoraLiveActive] = useState<boolean>(false);
  const [agoraStreamSource, setAgoraStreamSource] = useState<'remote' | 'local'>('remote');
  const [isLocalCameraTesting, setIsLocalCameraTesting] = useState<boolean>(false);
  const [remoteLiveFrame, setRemoteLiveFrame] = useState<string | null>(null);
  const [isRemoteBroadcasting, setIsRemoteBroadcasting] = useState<boolean>(false);
  const clientRef = useRef<IAgoraRTCClient | null>(null);
  const localTestAudioTrackRef = useRef<IMicrophoneAudioTrack | ILocalAudioTrack | null>(null);
  const localTestVideoTrackRef = useRef<ICameraVideoTrack | ILocalVideoTrack | null>(null);
  const localTestVideoRef = useRef<HTMLVideoElement | null>(null);
  const localTestVideoWebRef = useRef<HTMLVideoElement | null>(null);

  // =========================================================
  // AGORA WEBRTC SDK INTEGRATION (agora-rtc-sdk-ng)
  // Subscribes to live host broadcasts in real-time
  // =========================================================
  useEffect(() => {
    let isMounted = true;
    let client: IAgoraRTCClient | null = null;

    const initAgoraViewer = async () => {
      try {
        client = AgoraRTC.createClient({ mode: 'live', codec: 'vp8' });
        clientRef.current = client;
        await client.setClientRole('audience');

        // Real-time remote stream subscriber
        client.on('user-published', async (user, mediaType) => {
          try {
            await client?.subscribe(user, mediaType);
            if (!isMounted) return;

            if (mediaType === 'video') {
              setIsAgoraLiveActive(true);
              setAgoraStreamSource('remote');
              setIsRemoteBroadcasting(true);
              const targetEl =
                document.getElementById('local-video-mobile') ||
                document.getElementById('local-video-web') ||
                document.getElementById('local-video');
              if (targetEl && user.videoTrack) {
                user.videoTrack.play(targetEl);
              }
            }
            if (mediaType === 'audio') {
              user.audioTrack?.play();
            }
          } catch (subErr) {
            console.warn('[Agora] Subscription error:', subErr);
          }
        });

        client.on('user-unpublished', (user, mediaType) => {
          if (mediaType === 'video' && !isLocalCameraTesting && !remoteLiveFrame) {
            setIsAgoraLiveActive(false);
          }
        });

        client.on('user-left', () => {
          if (!isLocalCameraTesting && !remoteLiveFrame) {
            setIsAgoraLiveActive(false);
          }
        });

        // Join Agora channel using env App ID + short-lived server-generated RTC token
        const creds = getActiveAgoraCredentials();
        const channelToUse =
          (stream?.agoraChannelName || creds.channel || DEFAULT_AGORA_CHANNEL).trim();
        const tokenRes = await fetchAgoraRtcToken(channelToUse, 'audience');
        const appIdToUse = (tokenRes.ok && tokenRes.appId ? tokenRes.appId : creds.appId).trim();
        const tokenToUse = tokenRes.ok ? (tokenRes.token ?? null) : (creds.token || null);
        const uidToUse = tokenRes.ok && tokenRes.uid ? tokenRes.uid : null;

        if (isConfiguredAgoraAppId(appIdToUse)) {
          try {
            await client.join(appIdToUse, channelToUse, tokenToUse, uidToUse);
          } catch (tokenErr) {
            console.warn('Agora audience channel join warning:', tokenErr);
          }
        } else {
          console.warn(
            'Agora live playback skipped:',
            tokenRes.error || 'VITE_AGORA_APP_ID is not configured.'
          );
        }

        // Check if host is already broadcasting
        client.remoteUsers.forEach(async (user) => {
          if (user.hasVideo) {
            await client?.subscribe(user, 'video');
            if (isMounted) {
              setIsAgoraLiveActive(true);
              setAgoraStreamSource('remote');
              setIsRemoteBroadcasting(true);
              const targetEl =
                document.getElementById('local-video-mobile') ||
                document.getElementById('local-video-web');
              if (targetEl && user.videoTrack) {
                user.videoTrack.play(targetEl);
              }
            }
          }
          if (user.hasAudio) {
            await client?.subscribe(user, 'audio');
            user.audioTrack?.play();
          }
        });
      } catch (error) {
        console.warn('Agora live audience join handled gracefully:', error);
      }
    };

    initAgoraViewer();

    return () => {
      isMounted = false;
      localTestAudioTrackRef.current?.stop();
      localTestAudioTrackRef.current?.close();
      localTestVideoTrackRef.current?.stop();
      localTestVideoTrackRef.current?.close();
      if (localTestVideoRef.current && localTestVideoRef.current.srcObject) {
        const stream = localTestVideoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((t) => t.stop());
        localTestVideoRef.current.srcObject = null;
      }
      if (localTestVideoWebRef.current && localTestVideoWebRef.current.srcObject) {
        const stream = localTestVideoWebRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((t) => t.stop());
        localTestVideoWebRef.current.srcObject = null;
      }
      if (client) {
        client.leave().catch(() => {});
      }
    };
  }, []);

  // Handler to toggle local camera test inside the live room
  const handleToggleCameraTest = async () => {
    try {
      if (isLocalCameraTesting) {
        localTestVideoTrackRef.current?.stop();
        localTestVideoTrackRef.current?.close();
        localTestAudioTrackRef.current?.stop();
        localTestAudioTrackRef.current?.close();
        localTestVideoTrackRef.current = null;
        localTestAudioTrackRef.current = null;
        if (localTestVideoRef.current && localTestVideoRef.current.srcObject) {
          const stream = localTestVideoRef.current.srcObject as MediaStream;
          stream.getTracks().forEach((t) => t.stop());
          localTestVideoRef.current.srcObject = null;
        }
        if (localTestVideoWebRef.current && localTestVideoWebRef.current.srcObject) {
          const stream = localTestVideoWebRef.current.srcObject as MediaStream;
          stream.getTracks().forEach((t) => t.stop());
          localTestVideoWebRef.current.srcObject = null;
        }
        setIsLocalCameraTesting(false);
        if (!remoteLiveFrame) {
          setIsAgoraLiveActive(false);
        }
        showToast('Camera test stopped. Watching broadcast feed.', 'videocam_off');
        return;
      }

      let audioTrack: IMicrophoneAudioTrack | ILocalAudioTrack | null = null;
      let videoTrack: ICameraVideoTrack | ILocalVideoTrack | null = null;

      try {
        const tracks = await AgoraRTC.createMicrophoneAndCameraTracks(
          { AEC: true, ANS: true },
          { encoderConfig: '720p_1' }
        );
        audioTrack = tracks[0];
        videoTrack = tracks[1];
      } catch (agoraErr) {
        console.warn('Agora media tracks error, falling back to getUserMedia:', agoraErr);
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: true });
        const vTrack = stream.getVideoTracks()[0];
        const aTrack = stream.getAudioTracks()[0];
        if (vTrack) {
          videoTrack = AgoraRTC.createCustomVideoTrack({ mediaStreamTrack: vTrack });
        }
        if (aTrack) {
          audioTrack = AgoraRTC.createCustomAudioTrack({ mediaStreamTrack: aTrack });
        }
      }

      if (videoTrack) {
        localTestAudioTrackRef.current = audioTrack;
        localTestVideoTrackRef.current = videoTrack;
        setIsLocalCameraTesting(true);
        setIsAgoraLiveActive(true);
        setAgoraStreamSource('local');

        const mediaTrack = videoTrack.getMediaStreamTrack();
        if (mediaTrack) {
          if (localTestVideoRef.current) {
            localTestVideoRef.current.srcObject = new MediaStream([mediaTrack]);
            localTestVideoRef.current.play().catch(() => {});
          }
          if (localTestVideoWebRef.current) {
            localTestVideoWebRef.current.srcObject = new MediaStream([mediaTrack]);
            localTestVideoWebRef.current.play().catch(() => {});
          }
        }

        const targetEl =
          document.getElementById('local-video-mobile') ||
          document.getElementById('local-video-web') ||
          document.getElementById('local-video');
        if (targetEl) {
          try {
            videoTrack.play(targetEl);
          } catch (e) {}
        }
        showToast('Live WebRTC camera active in room! Real-time testing enabled.', 'videocam');
      }
    } catch (err: any) {
      showToast('Camera access denied or busy: ' + (err?.message || 'Check browser permissions'), 'error');
    }
  };

  // Real-Time Cross-Tab Synchronization (Phase 4 Roadmap)
  useEffect(() => {
    const unsubscribe = liveSync.subscribe((event) => {
      if (event.type === 'BID_PLACED') {
        if (event.payload.amount > currentBid) {
          const myHandleClean = (currentUserRef.current?.handle || '').replace(/^@/, '').toLowerCase();
          const payloadBidderClean = (event.payload.bidder || '').replace(/^@/, '').toLowerCase();
          if (payloadBidderClean !== 'you' && payloadBidderClean !== myHandleClean) {
            lastBidWasLocalRef.current = false;
          }
          setCurrentBid(event.payload.amount);
          setHighestBidder(event.payload.bidder);
          setChatMessages((prev) => [
            ...prev,
            {
              id: `bid-${Date.now()}`,
              userId: `user-${Date.now()}`,
              username: event.payload.bidder,
              text: `🔨 placed leading bid of R ${event.payload.amount.toLocaleString()}`,
              timestamp: event.payload.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              userColor: 'bg-emerald-600 text-white',
            },
          ]);
        }
      } else if (event.type === 'GAVEL_DROPPED') {
        const winningPrice = event.payload.price || currentBid;
        const winner = (event.payload as any).winnerName || (event.payload as any).winner || highestBidder || 'buyer';
        handleAuctionWin(winner, winningPrice, {
          title: event.payload.title,
          imageUrl: event.payload.imageUrl,
        });
      } else if (event.type === 'NEXT_ITEM_QUEUED') {
        const nextParsed = toNextShopItem(event.payload.nextItem);
        setExplicitNextItem(nextParsed);
        if (nextParsed) {
          showToast(`⏭️ Up Next in Stream: ${nextParsed.title}`, 'queue_play_next');
        }
      } else if (event.type === 'FEATURED_LOT_CHANGED') {
        if (event.payload.item && event.payload.item.title) {
          const isSellOnly = event.payload.item.listingType === 'sell-only';
          concludedLotIdRef.current = null;
          lastBidWasLocalRef.current = false;
          setFeaturedItem({
            id: event.payload.item.id,
            title: event.payload.item.title,
            priceZAR: event.payload.item.price,
            qty: 1,
            type: isSellOnly ? 'Buy Now' : 'Auction',
            imageUrl: event.payload.item.imageUrl,
            description: event.payload.item.description,
          });
          setCurrentBid(event.payload.item.price);
          setHighestBidder(isSellOnly ? 'Buy Now Direct' : 'Open for Bids');
          setIsAuctionConcluded(false);
          setIsBiddingOpen(event.payload.biddingOpen ?? false);
          if (event.payload.nextItem !== undefined) {
            setExplicitNextItem(toNextShopItem(event.payload.nextItem));
          }
          setTimerSeconds(60);
          setStreamCloseCountdown(null);
          setShowWinnerPopover(false);
          showToast(`✨ Host is showcasing: ${event.payload.item.title}`, 'campaign');
        }
      } else if (event.type === 'BIDDING_OPENED') {
        concludedLotIdRef.current = null;
        setIsAuctionConcluded(false);
        setIsBiddingOpen(true);
        setTimerSeconds(event.payload.timerSeconds || 60);
        const isSellOnly = event.payload.listingType === 'sell-only';
        showToast(
          isSellOnly
            ? `🛍️ Buy Now OPEN for ${event.payload.lotTitle}!`
            : `⚡ Auction started for ${event.payload.lotTitle}!`,
          isSellOnly ? 'shopping_bag' : 'gavel'
        );
        setChatMessages((prev) => [
          ...prev,
          {
            id: `bidopen-${Date.now()}`,
            userId: 'sys-gavel',
            username: 'AUCTIONEER',
            text: isSellOnly
              ? `🛍️ Buy Now is now OPEN for "${event.payload.lotTitle}" at R ${event.payload.startingBid.toLocaleString()}!`
              : `⚡ Auction STARTED for "${event.payload.lotTitle}"! Clock is ticking (${event.payload.timerSeconds || 60}s). Place your bids!`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isSystem: true,
            userColor: 'bg-emerald-600 text-white',
          },
        ]);
      } else if (event.type === 'AUCTION_TIMER_RESET') {
        setTimerSeconds(event.payload.seconds || 60);
        setIsAuctionConcluded(false);
        setIsBiddingOpen(true);
        showToast(`⏱️ Host reset timer to ${event.payload.seconds}s!`, 'timer');
        setChatMessages((prev) => [
          ...prev,
          {
            id: `reset-${Date.now()}`,
            userId: 'sys-host',
            username: 'HOST NOTICE',
            text: `⏱️ Auction timer reset to ${event.payload.seconds}s! "${event.payload.reason || 'Bidding extended'}". Keep bidding!`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isSystem: true,
            userColor: 'bg-amber-500 text-black',
          },
        ]);
      } else if (event.type === 'STREAM_VIDEO_FRAME') {
        setRemoteLiveFrame(event.payload.frameData);
        setIsAgoraLiveActive(true);
        setAgoraStreamSource('remote');
        setIsRemoteBroadcasting(true);
      } else if (event.type === 'STREAM_STARTED') {
        setIsRemoteBroadcasting(true);
        setIsAgoraLiveActive(true);
        showToast(`🔴 Host started live broadcast: ${event.payload.lotTitle}`, 'videocam');
      } else if (event.type === 'STREAM_ENDED') {
        setRemoteLiveFrame(null);
        setIsRemoteBroadcasting(false);
        if (!isLocalCameraTesting) {
          setIsAgoraLiveActive(false);
        }
        showToast('Host ended live broadcast', 'info');
      }
    });
    return unsubscribe;
  }, [currentBid, isLocalCameraTesting, remoteLiveFrame, highestBidder]);

  // Countdown timer for live auction
  useEffect(() => {
    if (featuredItem.type !== 'Auction' || isAuctionConcluded || !isBiddingOpen) return;

    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          return 0; // Seller host controls gavel drop or timer reset
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [featuredItem.type, isAuctionConcluded, isBiddingOpen]);

  // Heart Reaction Spawner
  const spawnHearts = (count = 3) => {
    const newHearts: FloatingHeart[] = [];
    for (let i = 0; i < count; i++) {
      newHearts.push({
        id: Date.now() + Math.random(),
        rightOffset: Math.floor(Math.random() * 24),
        scale: 0.8 + Math.random() * 0.5,
      });
    }
    setFloatingHearts((prev) => [...prev, ...newHearts]);
    setLikeCount((prev) => prev + count);

    setTimeout(() => {
      setFloatingHearts((prev) => prev.slice(newHearts.length));
    }, 1800);
  };

  const handleLikeClick = () => {
    setHasLiked(!hasLiked);
    spawnHearts(4);
    showToast('Sent hype reaction to host! ❤️', 'favorite');
  };

  // Helper to verify buyer joined this auction AND has a registered bank card
  const ensureJoinedAndCard = (onReady?: () => void): boolean => {
    if (!stream) return false;
    if (canParticipate === false || !currentUser?.id || currentUser.handle === '@guest') {
      if (onRequireVerificationOrAuth) {
        onRequireVerificationOrAuth();
      } else {
        showToast('Watch-only mode: verify your email or log in to participate in auctions.', 'lock');
      }
      return false;
    }
    if (onRequestJoinAuction) {
      return onRequestJoinAuction(
        {
          id: stream.id,
          title: featuredItem.title || stream.creatorName || 'Live Auction',
          sellerHandle: creatorHandle,
          imageUrl: featuredItem.imageUrl || stream.thumbnailUrl,
        },
        onReady
      );
    }
    if (!currentUser?.handle) {
      showToast('Please log in and join this auction with a registered bank card first.', 'login');
      return false;
    }
    return true;
  };

  // Bidding Action
  const handlePlaceBid = async (incrementVal: number) => {
    if (!stream) return;
    if (isAuctionConcluded) {
      showToast('This item is already sold. Waiting for host to introduce the next lot.', 'gavel');
      return;
    }
    if (!isBiddingOpen) {
      showToast('Bidding is paused while host showcases this item. Host will start bidding soon!', 'info');
      return;
    }
    if (featuredItem.type !== 'Auction') {
      showToast('This item is Sell Only (Fixed Buy Now price, no bidding).', 'info');
      return;
    }

    if (!ensureJoinedAndCard(() => { void handlePlaceBid(incrementVal); })) {
      return;
    }

    const nextBidAmount = currentBid + incrementVal;
    const bidderHandle = formatAtHandle(currentUser?.handle || 'member');
    const bidderDisplay = bidderHandle.replace(/^@/, '');

    // Place Live Bid via Neon API (/api/bids)
    const bidRes = await placeBid({
      streamId: stream.id,
      itemId: featuredItem.id,
      bidderHandle,
      amountZar: nextBidAmount,
      bidType: 'live',
    });

    if (!bidRes.success) {
      showToast(bidRes.error || 'Could not place bid. Please sign in and try again.', 'error');
      return;
    }

    const confirmedHandle = formatAtHandle(bidRes.highestBidder || bidderHandle);
    lastBidWasLocalRef.current = true;
    setCurrentBid(nextBidAmount);
    setHighestBidder(confirmedHandle);

    // Broadcast across tabs to seller and other viewers in real time!
    liveSync.broadcast({
      type: 'BID_PLACED',
      payload: {
        lotId: featuredItem.id,
        amount: nextBidAmount,
        bidder: confirmedHandle,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    });

    // Sudden Death Rule: if < 10 seconds, extend by +15s
    if (timerSeconds < 10) {
      setTimerSeconds(15);
      setIsSuddenDeath(true);
      showToast(`+15s Sudden Death Extension triggered! (R ${nextBidAmount.toLocaleString()})`, 'timer');
    } else {
      showToast(`Leading bid placed: R ${nextBidAmount.toLocaleString()}!`, 'gavel');
    }

    // Append gavel notice to chat
    setChatMessages((prev) => [
      ...prev,
      {
        id: `bid-${Date.now()}`,
        userId: currentUser?.id || 'current-user',
        username: confirmedHandle,
        text: `placed leading bid of R ${nextBidAmount.toLocaleString()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        userColor: 'bg-emerald-600 text-white',
      },
    ]);

    spawnHearts(2);
  };

  const handleCustomBidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAuctionConcluded) {
      showToast('Auction has ended. Bidding is closed.', 'gavel');
      return;
    }
    if (!ensureJoinedAndCard()) return;
    const parsed = parseInt(customBidAmount.replace(/\D/g, ''), 10);
    if (!parsed || parsed <= currentBid) {
      showToast(`Amount must exceed current bid of R ${currentBid.toLocaleString()}`, 'error');
      return;
    }

    if (isMaxBidAutoToggle) {
      setActiveAutoBidLimit(parsed);
      const nextMin = Math.min(parsed, currentBid + 50);
      await handlePlaceBid(nextMin - currentBid);
      showToast(`Max Bid (Auto-Bid) active up to R ${parsed.toLocaleString()}!`, 'smart_toy');
    } else {
      const diff = parsed - currentBid;
      await handlePlaceBid(diff);
    }

    setIsCustomBidOpen(false);
    setCustomBidAmount('');
  };

  const handlePreBidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePreBidItem) return;
    if (!ensureJoinedAndCard()) return;
    if (canParticipate === false || !currentUser?.id || currentUser.handle === '@guest') {
      if (onRequireVerificationOrAuth) {
        onRequireVerificationOrAuth();
      } else {
        showToast('Please sign in and verify your email to place a pre-bid.', 'login');
      }
      return;
    }
    const parsed = parseInt(preBidAmount.replace(/\D/g, ''), 10);
    if (!parsed || parsed <= activePreBidItem.priceZAR) {
      showToast(`Pre-bid must exceed starting price of R ${activePreBidItem.priceZAR.toLocaleString()}`, 'error');
      return;
    }

    if (!stream) return;
    const bidderHandle = formatAtHandle(currentUser.handle);
    // Place Pre-Bid via Neon API (/api/bids)
    const res = await placeBid({
      streamId: stream.id,
      itemId: activePreBidItem.id,
      bidderHandle,
      amountZar: parsed,
      bidType: 'pre-bid',
    });

    if (!res.success) {
      showToast(res.error || 'Could not place pre-bid.', 'error');
      return;
    }

    showToast(`Pre-Bid of R ${parsed.toLocaleString()} confirmed for "${activePreBidItem.title}"!`, 'verified');
    setActivePreBidItem(null);
    setPreBidAmount('');
  };

  const handleBuyNowInstant = (item: ShopItem) => {
    if (!stream) return;
    if (featuredItem.id && item.id !== featuredItem.id) {
      showToast(
        'Only the current item on display can be purchased. Queued items are view-only until the host showcases them.',
        'lock'
      );
      return;
    }
    const proceed = () => {
      onRouteToCheckout({
        itemId: item.id,
        streamId: stream.id,
        title: item.title,
        price: item.priceZAR,
        sellerName: creatorHandle,
        sellerHandle: creatorHandle,
        imageUrl: item.imageUrl,
      });
    };
    if (!ensureJoinedAndCard(proceed)) return;
    proceed();
  };

  const handleSelectFeaturedItem = (item: ShopItem) => {
    setFeaturedItem(item);
    setCurrentBid(item.priceZAR);
    setTimerSeconds(15);
    setIsSuddenDeath(false);
    setShowWinnerPopover(false);

    if (item.type === 'Buy Now') {
      showToast(`Featured: "${item.title}" — Sell Only (No Bidding)`, 'shopping_bag');
    } else {
      showToast(`Featured: "${item.title}" — Live Auction (Bidding Active)`, 'gavel');
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !stream) return;
    if (canParticipate === false || !currentUser?.id || currentUser.handle === '@guest') {
      if (onRequireVerificationOrAuth) {
        onRequireVerificationOrAuth();
      } else {
        showToast('Please sign in and verify your email to chat in live rooms.', 'login');
      }
      return;
    }
    const text = chatInput.trim();
    const cleanHandle = formatAtHandle(currentUser.handle);

    // Live Chat via Neon API
    const res = await sendStreamChat({
      streamId: stream.id,
      userId: clerkUser?.id || currentUser.id,
      username: cleanHandle,
      text,
    });

    if (!res.success) {
      showToast(res.error || 'Could not send chat message.', 'error');
      return;
    }

    setChatMessages((prev) => [
      ...prev,
      {
        id: res.chat?.id || `chat-${Date.now()}`,
        userId: currentUser.id || 'user-me',
        username: cleanHandle,
        text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setChatInput('');
  };

  // Format currency display (e.g. 2,65M or 2,650,000)
  const formatShortPrice = (val: number) => {
    if (val >= 1000000) {
      return `R ${(val / 1000000).toFixed(2)}M`;
    }
    return `R ${val.toLocaleString()}`;
  };

  const creatorDisplayName = stream?.creatorName || 'Blaka Host';
  const creatorHandle = stream?.creatorHandle
    ? formatAtHandle(stream.creatorHandle)
    : `@${creatorDisplayName.toLowerCase().replace(/[\s_]+/g, '_')}`;
  const viewerDisplay = stream?.viewerCount
    ? stream.viewerCount >= 1000
      ? (stream.viewerCount / 1000).toFixed(1) + 'K'
      : `${stream.viewerCount}`
    : '0';

  const filteredShopItems = shopItems.filter((item) => {
    const matchesFilter = shopFilter === 'All' ? true : item.type === shopFilter;
    const matchesSearch = item.title.toLowerCase().includes(shopSearch.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  if (!stream) {
    return (
      <div className="min-h-full w-full bg-[#F7F8FA] text-[#0D0F14] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-neutral-200 p-8 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center mx-auto">
            <span className="material-symbols-outlined text-[24px]">sensors_off</span>
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-black text-[#0D0F14]">No Live Broadcasts Active Right Now</h2>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Verified creators haven’t started a live auction stream yet. Browse scheduled drops or check back soon.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToHome}
            className="w-full py-3 rounded-xl bg-[#0D0F14] hover:bg-black text-white text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
          >
            Back to Browse Drops
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="h-full w-full bg-[#050608] text-white flex items-center justify-center font-sans select-none overflow-hidden relative"
      onWheel={handleWheelScroll}
    >

      {/* Floating In-Auction Next / Prev Stream Quick Switcher (Both Mobile & Desktop) */}
      {allStreams && allStreams.length > 1 && (
        <div className="absolute right-3 top-20 z-40 hidden sm:flex flex-col items-center gap-1.5 pointer-events-auto">
          <button
            onClick={handlePrevStream}
            className="w-9 h-9 rounded-full bg-black/75 hover:bg-black/95 active:scale-90 border border-white/20 text-white flex items-center justify-center cursor-pointer transition-all shadow-xl"
            title="Previous Live Auction (or scroll up)"
          >
            <span className="material-symbols-outlined text-[20px]">keyboard_arrow_up</span>
          </button>
          <span className="text-[9px] font-black uppercase tracking-wider text-neutral-300 bg-black/85 px-2 py-0.5 rounded-full border border-white/10 font-mono shadow-md">
            {allStreams.findIndex((s) => s.id === stream?.id) + 1}/{allStreams.length}
          </span>
          <button
            onClick={handleNextStream}
            className="w-9 h-9 rounded-full bg-black/75 hover:bg-black/95 active:scale-90 border border-white/20 text-white flex items-center justify-center cursor-pointer transition-all shadow-xl"
            title="Next Live Auction (or scroll down)"
          >
            <span className="material-symbols-outlined text-[20px]">keyboard_arrow_down</span>
          </button>
        </div>
      )}

      {/* Floating Pending Won Lot Banner for Winner (stays visible while watching stream) */}
      {pendingWonLot && (
        <div className="absolute top-4 left-3 right-3 sm:left-1/2 sm:-translate-x-1/2 sm:max-w-md z-50 bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-500 text-black px-4 py-2.5 rounded-2xl shadow-2xl border border-yellow-200/50 flex items-center justify-between gap-3 animate-fadeIn pointer-events-auto">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xl shrink-0">🏆</span>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-wider text-black/85">You Won This Lot!</p>
              <p className="text-xs font-black text-black truncate">{pendingWonLot.title} • R {pendingWonLot.price.toLocaleString()}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                onRouteToCheckout({
                  title: pendingWonLot.title,
                  price: pendingWonLot.price,
                  sellerName: pendingWonLot.sellerName,
                  imageUrl: pendingWonLot.imageUrl,
                });
              }}
              className="px-3 py-1.5 bg-black hover:bg-neutral-900 active:scale-95 text-white text-[11px] font-black rounded-xl uppercase tracking-wider transition-all shadow-md cursor-pointer"
            >
              Pay Escrow
            </button>
            <button
              onClick={() => setPendingWonLot(null)}
              className="text-black/70 hover:text-black p-1 text-sm font-bold cursor-pointer"
              title="Dismiss banner"
              aria-label="Dismiss banner"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. MOBILE & TABLET VIEW (< lg)                                            */}
      {/* Exact 2-screen user journey from attached screenshot (Preview -> Live)    */}
      {/* ========================================================================= */}
      <div
        className="lg:hidden w-full h-full sm:max-w-[480px] sm:h-[94vh] sm:max-h-[920px] sm:rounded-[36px] bg-black overflow-hidden relative shadow-2xl border border-white/10 flex flex-col justify-between"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        
        {/* Video stream background for mobile/tablet */}
        <div className="absolute inset-0 z-0 bg-[#080a0f] overflow-hidden">
          {/* Direct HTML5 local camera test video element */}
          <video
            ref={localTestVideoRef}
            autoPlay
            playsInline
            muted
            className={`absolute inset-0 w-full h-full object-cover z-10 transition-opacity duration-300 ${
              isLocalCameraTesting ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          />

          {/* Real-time remote host video frame via WebRTC / liveSyncBus fallback */}
          {remoteLiveFrame && !isAgoraLiveActive && (
            <img
              src={remoteLiveFrame}
              alt="Live Broadcaster"
              className="absolute inset-0 w-full h-full object-cover z-[8]"
            />
          )}

          {/* Agora RTC video mount */}
          <div
            id="local-video-mobile"
            className={`absolute inset-0 w-full h-full object-cover z-10 transition-opacity duration-500 ${
              isAgoraLiveActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          />

          {/* Fallback video ONLY when no live feed is active */}
          <video
            key={`mobile-${videoIndex}`}
            src={BROADCAST_VIDEOS[videoIndex]}
            autoPlay
            loop
            muted={isMuted}
            playsInline
            className={`w-full h-full object-cover filter contrast-105 brightness-95 relative z-0 transition-opacity duration-500 ${
              isAgoraLiveActive || remoteLiveFrame || isLocalCameraTesting ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-transparent to-black/75 pointer-events-none z-10" />
        </div>

        {/* Floating Hearts Reaction Canvas (z-20) */}
        <div className="absolute bottom-24 right-4 pointer-events-none z-20 flex flex-col items-center">
          {floatingHearts.map((h) => (
            <div
              key={h.id}
              style={{
                transform: `translateX(-${h.rightOffset}px) scale(${h.scale})`,
              }}
              className="animate-floatHeart text-red-500 drop-shadow-md text-2xl select-none"
            >
              ❤️
            </div>
          ))}
        </div>

        {/* ========================================================= */}
        {/* SCREEN 1: PREVIEW / IMMERSION VIEW (FIRST SCREEN IN IMAGE) */}
        {/* ========================================================= */}
        {mobileViewMode === 'preview' && (
          <div className="relative z-20 flex-1 flex flex-col justify-between p-4 sm:p-5 animate-fadeIn">
            {/* Top Bar: LWAZI_CPT ⌵ | LIVE | 👁 4.3K | ✕ */}
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-white/40 shrink-0 bg-neutral-800">
                  <img
                    src={stream?.creatorAvatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'}
                    alt={creatorDisplayName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center gap-1 cursor-pointer hover:opacity-90">
                  <span className="text-xs font-black tracking-wider uppercase text-white drop-shadow-md">
                    {creatorDisplayName}
                  </span>
                  <span className="material-symbols-outlined text-[16px] text-neutral-300">
                    expand_more
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="px-2.5 py-0.5 rounded-full bg-[#8941FF] text-white font-black text-[11px] uppercase tracking-wider shadow-md">
                  LIVE
                </span>

                <div className="px-2.5 py-0.5 rounded-full bg-neutral-900/80 backdrop-blur-md border border-white/10 text-neutral-200 font-bold text-[11px] flex items-center gap-1 shadow-md">
                  <span className="material-symbols-outlined text-[13px] text-neutral-400">visibility</span>
                  <span>{viewerDisplay}</span>
                </div>

                <button
                  onClick={onBackToHome}
                  className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 flex items-center justify-center text-white cursor-pointer transition-colors backdrop-blur-md border border-white/15"
                  title="Close Live Stream"
                  aria-label="Close"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
            </div>

            {/* Bottom Section: Real Stream Chat Comments + Enter Room Button */}
            <div className="mt-auto space-y-3 pb-2">
              <div className="space-y-2 max-w-[280px]">
                {chatMessages.length > 0 ? (
                  chatMessages.slice(-3).map((m) => (
                    <div key={m.id} className="flex items-start gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-2xl border border-white/10 shadow-md">
                      <div className="w-6 h-6 rounded-full bg-neutral-700 shrink-0 mt-0.5 flex items-center justify-center text-[10px] font-black text-white uppercase">
                        {m.username.replace(/^@/, '').slice(0, 1) || 'S'}
                      </div>
                      <div className="text-xs leading-tight">
                        <span className="font-bold text-neutral-300 block text-[11px]">{formatAtHandle(m.username)}</span>
                        <span className="text-white font-medium">{m.text}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="bg-black/45 backdrop-blur-md px-3 py-2 rounded-2xl border border-white/10 text-xs text-neutral-200">
                    Live chat ready — enter room to join auction &amp; place bids.
                  </div>
                )}
              </div>

              {/* Action Bar */}
              <div className="flex items-center gap-3 pt-1">
                <button
                  onClick={() => {
                    setMobileViewMode('interactive');
                  }}
                  className="flex-1 py-3.5 px-6 rounded-2xl bg-white/20 hover:bg-white/30 active:scale-[0.98] backdrop-blur-xl border border-white/30 text-white font-bold text-sm tracking-wide text-center transition-all cursor-pointer shadow-xl flex items-center justify-center gap-2 group"
                >
                  <span>Shop Now</span>
                  <span className="material-symbols-outlined text-[18px] group-hover:translate-x-0.5 transition-transform">
                    arrow_forward
                  </span>
                </button>

                <button
                  onClick={handleLikeClick}
                  className="w-12 h-12 rounded-2xl bg-white/15 hover:bg-white/25 active:scale-90 backdrop-blur-xl border border-white/25 text-white flex items-center justify-center cursor-pointer transition-all shadow-lg"
                  title="Like Live Stream"
                  aria-label="Like"
                >
                  <span className={`material-symbols-outlined text-[24px] ${hasLiked ? 'text-red-500 fill-current' : 'text-white'}`}>
                    {hasLiked ? 'favorite' : 'favorite_border'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SCREEN 2: INTERACTIVE LIVE AUCTION (SECOND SCREEN IN IMAGE) */}
        {/* ========================================================= */}
        {mobileViewMode === 'interactive' && (
          <div className="relative z-20 flex-1 flex flex-col justify-between p-3.5 sm:p-4 animate-fadeIn overflow-hidden">
            {/* Top Bar: Back | @jakestone Follow | LIVE | 1.2k | Bag | ✕ */}
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setMobileViewMode('preview')}
                  className="w-8 h-8 rounded-full bg-black/60 hover:bg-black/90 backdrop-blur-md border border-white/15 text-white flex items-center justify-center cursor-pointer transition-all mr-0.5"
                  title="Return to Stream Preview"
                >
                  <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                </button>

                <div className="flex items-center gap-2 bg-black/70 backdrop-blur-md pl-1.5 pr-2.5 py-1 rounded-full border border-white/15 shadow-md">
                  <div className="w-7 h-7 rounded-full overflow-hidden bg-neutral-800 shrink-0">
                    <img
                      src={stream?.creatorAvatar || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80'}
                      alt={creatorDisplayName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="text-xs font-bold text-white tracking-tight">
                    {creatorHandle}
                  </span>
                  <button
                    onClick={() => {
                      setIsFollowing(!isFollowing);
                      showToast(isFollowing ? 'Unfollowed' : `Following ${creatorHandle}`, 'favorite');
                    }}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase transition-all cursor-pointer ${
                      isFollowing ? 'bg-neutral-800 text-neutral-300' : 'bg-[#8941FF] text-white hover:bg-[#0A0A0A]'
                    }`}
                  >
                    {isFollowing ? 'Following' : 'Follow'}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-[#8941FF] text-white font-black text-[10px] uppercase tracking-wider shadow-md">
                  LIVE
                </span>

                <div className="px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-neutral-200 font-bold text-[10px] flex items-center gap-1 shadow-md">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{viewerDisplay}</span>
                </div>

                <button
                  onClick={() => setIsCatalogDrawerOpen(true)}
                  className="w-7 h-7 rounded-full bg-black/60 hover:bg-black/90 flex items-center justify-center text-white cursor-pointer backdrop-blur-md border border-white/15"
                  title="Open Catalog"
                >
                  <span className="material-symbols-outlined text-[15px]">shopping_bag</span>
                </button>

                <button
                  onClick={onBackToHome}
                  className="w-7 h-7 rounded-full bg-black/60 hover:bg-black/90 flex items-center justify-center text-white cursor-pointer backdrop-blur-md border border-white/15"
                  title="Close Live Stream"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              </div>
            </div>

            {/* Right Side Floating Toolbar */}
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-3">
              <button
                onClick={() => {
                  setIsMuted(!isMuted);
                  showToast(isMuted ? 'Stream unmuted' : 'Stream audio muted', isMuted ? 'volume_up' : 'volume_off');
                }}
                className="w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer shadow-lg active:scale-95 transition-all"
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                <span className="material-symbols-outlined text-[19px]">
                  {isMuted ? 'volume_off' : 'volume_up'}
                </span>
              </button>

              <button
                onClick={() => {
                  setVideoIndex((prev) => (prev + 1) % BROADCAST_VIDEOS.length);
                  showToast('Switched to live studio camera angle', 'photo_camera');
                }}
                className="w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer shadow-lg active:scale-95 transition-all"
                title="Switch Camera"
              >
                <span className="material-symbols-outlined text-[19px]">photo_camera</span>
              </button>

              <button
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href);
                  showToast('Stream link copied to clipboard!', 'share');
                }}
                className="w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer shadow-lg active:scale-95 transition-all"
                title="Share Stream"
              >
                <span className="material-symbols-outlined text-[19px]">ios_share</span>
              </button>

              <button
                onClick={handleLikeClick}
                className="flex flex-col items-center gap-0.5 group cursor-pointer"
                title="Send Hearts"
              >
                <div className="w-10 h-10 rounded-full bg-[#8941FF] hover:bg-[#0A0A0A] active:scale-90 text-white flex items-center justify-center shadow-lg transition-all">
                  <span className="material-symbols-outlined text-[20px] fill-current">favorite</span>
                </div>
                <span className="text-[10px] font-black text-white/90 drop-shadow-md">
                  {(likeCount / 1000).toFixed(1)}k
                </span>
              </button>
            </div>

            {/* Bottom-Left Chat & Leading Bid Highlight */}
            <div className="mt-auto space-y-2 mb-2 pr-12 max-w-[320px]">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-emerald-500/50 text-emerald-400 text-xs font-bold shadow-lg animate-pulse">
                <span className="material-symbols-outlined text-[14px]">gavel</span>
                <span>{formatAtHandle(highestBidder)} bid {formatShortPrice(currentBid)}</span>
              </div>

              <div className="space-y-1.5 max-h-36 overflow-y-auto scrollbar-none pr-1">
                {chatMessages.slice(-4).map((msg) => (
                  <div
                    key={msg.id}
                    className="bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-2xl border border-white/10 text-xs shadow-md leading-snug"
                  >
                    <span className="font-bold text-neutral-300 mr-1.5">
                      {msg.username.startsWith('@') ? msg.username : `@${msg.username}`}:
                    </span>
                    <span className="text-white">{msg.text}</span>
                  </div>
                ))}
                <div ref={chatBottomRef} />
              </div>
            </div>

            {/* Bottom Interactive Auction Card */}
            <div className="bg-[#12141c]/95 backdrop-blur-xl border border-white/15 rounded-3xl p-3.5 shadow-2xl relative z-30">
              {isAuctionConcluded ? (
                <div className="py-1.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                      <span>Awaiting Next Item</span>
                    </span>
                    <span className="text-[10px] font-bold text-neutral-400 truncate">
                      Last lot sold • R {currentBid.toLocaleString()}
                    </span>
                  </div>

                  {nextComingItem ? (
                    <div className="flex items-center gap-3 p-2 rounded-2xl bg-white/5 border border-amber-500/25">
                      <img
                        src={nextComingItem.imageUrl}
                        alt={nextComingItem.title}
                        className="w-12 h-12 rounded-xl object-cover bg-neutral-900 border border-white/10 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="text-[9px] font-black uppercase tracking-wider text-amber-300 block">
                          Up Next in This Stream
                        </span>
                        <p className="text-xs font-black text-white truncate leading-tight">
                          {nextComingItem.title}
                        </p>
                        <p className="text-[11px] text-emerald-400 font-mono font-bold mt-0.5">
                          R {nextComingItem.priceZAR.toLocaleString()} • {nextComingItem.type}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-neutral-900 border border-white/10 flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[24px] text-amber-400 animate-pulse">hourglass_top</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-black text-white leading-tight">
                          Awaiting Next Item
                        </p>
                        <p className="text-[11px] text-neutral-400 mt-0.5 leading-snug">
                          {creatorHandle} is bringing out the next piece to showcase. Bidding opens when ready.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex gap-3 items-center">
                    <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-neutral-900 border border-white/15 shrink-0 shadow-md">
                      <img
                        src={featuredItem.imageUrl}
                        alt={featuredItem.title}
                        className="w-full h-full object-cover"
                      />
                      {featuredItem.type === 'Auction' && (
                        <div className={`absolute bottom-1 inset-x-1 font-mono text-[9px] font-black text-center py-0.5 rounded-md shadow-xs ${
                          !isBiddingOpen
                            ? 'bg-sky-600/90 text-white'
                            : timerSeconds <= 5
                            ? 'bg-red-600 text-white animate-pulse'
                            : 'bg-black/80 text-amber-300'
                        }`}>
                          {!isBiddingOpen ? 'SHOWCASE' : timerSeconds === 0 ? '0s' : `⏱ ${timerSeconds < 10 ? `00:0${timerSeconds}` : `00:${timerSeconds}`}`}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        {featuredItem.type === 'Buy Now' ? (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[9px] font-black uppercase tracking-wider">
                            SELL ONLY
                          </span>
                        ) : !isBiddingOpen ? (
                          <span className="px-2 py-0.5 rounded-md bg-sky-500 text-white text-[9px] font-black uppercase tracking-wider flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> SHOWCASE
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-[#8941FF] text-white text-[9px] font-black uppercase tracking-wider">
                            ACTIVE LOT
                          </span>
                        )}

                        {featuredItem.type === 'Auction' && isBiddingOpen && (
                          <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            Anti-sniping ON
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-black text-white truncate leading-tight">
                        {featuredItem.title}
                      </p>

                      <div className="flex items-center gap-1.5 mt-0.5">
                        {!isBiddingOpen ? (
                          <span className="text-[10px] text-sky-400 font-bold flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
                            Host showcasing on camera
                          </span>
                        ) : (
                          <span className="text-[10px] text-neutral-300 font-bold flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-purple-500" />
                            Leader: {formatAtHandle(highestBidder)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[9px] text-neutral-400 font-extrabold uppercase block tracking-wider">
                        {!isBiddingOpen ? 'START PRICE' : 'CURRENT BID'}
                      </span>
                      <span className="text-sm font-black text-white font-mono block">
                        R {currentBid.toLocaleString()}
                      </span>
                      <span className="text-[9px] font-bold flex items-center justify-end gap-1 text-emerald-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        Reserve Met
                      </span>
                    </div>
                  </div>

                  {featuredItem.type === 'Auction' && (
                    !isBiddingOpen ? (
                      <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-xs text-sky-300">
                        <span className="text-[11px] font-bold flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px] animate-pulse">visibility</span>
                          Host is showcasing piece • Auction starts shortly
                        </span>
                        <span className="text-[10px] bg-sky-950/60 border border-sky-500/30 text-sky-300 font-bold px-2 py-0.5 rounded-md">
                          Showcase
                        </span>
                      </div>
                    ) : (
                      <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between gap-1.5">
                        <span className="text-[10px] font-black tracking-wider text-neutral-400 uppercase">
                          INCREMENT:
                        </span>
                        <div className="flex items-center gap-1.5 flex-1 justify-end">
                          {[20, 50, 100, 250].map((inc) => (
                            <button
                              key={inc}
                              disabled={!isBiddingOpen}
                              onClick={() => setSelectedIncrement(inc)}
                              className={`px-2.5 py-1 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                                selectedIncrement === inc
                                  ? 'bg-[#8941FF] text-white shadow-md'
                                  : 'bg-neutral-800/90 text-neutral-300 hover:bg-neutral-700'
                              }`}
                            >
                              +R{inc}
                            </button>
                          ))}
                          <button
                            disabled={!isBiddingOpen}
                            onClick={() => setIsCustomBidOpen(true)}
                            className="px-2.5 py-1 rounded-xl bg-neutral-800/90 text-neutral-300 hover:bg-neutral-700 text-[11px] font-black transition-all cursor-pointer"
                          >
                            Custom
                          </button>
                        </div>
                      </div>
                    )
                  )}

                  <div className="mt-2.5">
                    {!isBiddingOpen ? (
                      <div className="w-full py-3 px-4 rounded-2xl bg-neutral-900 border border-sky-500/30 text-sky-300 font-bold text-xs flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[18px] animate-pulse">visibility</span>
                          <span>AWAITING NEXT ITEM • HOST SHOWCASING</span>
                        </span>
                        <span className="text-[10px] bg-sky-500/20 px-2 py-0.5 rounded-md text-sky-200 shrink-0">
                          Stand By
                        </span>
                      </div>
                    ) : !(isJoined && hasRegisteredCard) ? (
                      <button
                        type="button"
                        onClick={() => ensureJoinedAndCard()}
                        className="w-full py-3.5 px-5 rounded-2xl bg-[#8941FF] hover:bg-[#0A0A0A] active:scale-[0.98] text-white font-black text-sm flex items-center justify-between shadow-xl cursor-pointer transition-all"
                      >
                        <span className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[20px]">credit_card</span>
                          <span>{hasRegisteredCard ? 'Join Auction to Bid / Buy' : 'Join & Register Card to Bid'}</span>
                        </span>
                        <span className="text-[11px] bg-black/25 px-2.5 py-1 rounded-xl uppercase tracking-wider">
                          Required
                        </span>
                      </button>
                    ) : featuredItem.type === 'Buy Now' ? (
                      <button
                        onClick={() => handleBuyNowInstant(featuredItem)}
                        className="w-full py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-black text-sm flex items-center justify-between shadow-xl cursor-pointer transition-all"
                      >
                        <span className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[20px]">shopping_bag</span>
                          <span>BUY NOW (SELL ONLY)</span>
                        </span>
                        <span className="font-mono text-sm tracking-wide bg-black/20 px-3 py-1 rounded-xl">
                          R {featuredItem.priceZAR.toLocaleString()}
                        </span>
                      </button>
                    ) : (
                      <button
                        disabled={!isBiddingOpen}
                        onClick={() => handlePlaceBid(selectedIncrement)}
                        className="w-full py-3.5 px-5 rounded-2xl font-black text-sm flex items-center justify-between shadow-xl transition-all group bg-[#8941FF] hover:bg-[#0A0A0A] active:scale-[0.98] text-white cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[20px] group-hover:rotate-12 transition-transform">
                            gavel
                          </span>
                          <span>BID NOW</span>
                        </span>
                        <span className="font-mono text-sm tracking-wide bg-black/20 px-3 py-1 rounded-xl">
                          R {(currentBid + selectedIncrement).toLocaleString()}
                        </span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. WEB / DESKTOP VIEW (>= lg)                                             */}
      {/* 3-Column Studio Layout with Left Shop, Center Broadcast, Right Chat       */}
      {/* ========================================================================= */}
      <div className="hidden lg:flex h-full w-full bg-black text-white font-sans select-none overflow-hidden relative">
        <div className="flex-1 flex overflow-hidden relative">
          
          {/* COLUMN 1: STREAM SHOP CATALOG DRAWER */}
          <aside className="w-80 bg-[#0e1118] border-r border-neutral-800/80 flex flex-col shrink-0 relative z-20">
            <div className="p-3.5 border-b border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-neutral-300">storefront</span>
                <h3 className="font-black text-sm tracking-wide uppercase text-white">Stream Shop</h3>
                <span className="text-xs bg-neutral-800 text-neutral-300 font-bold px-2 py-0.5 rounded-full">
                  {shopItems.length}
                </span>
              </div>
            </div>

            {/* Filter tabs */}
            <div className="p-2 border-b border-neutral-800/60 flex items-center gap-1.5">
              {(['All', 'Auction', 'Buy Now'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setShopFilter(tab)}
                  className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    shopFilter === tab ? 'bg-white text-black' : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Single Next Coming Item in This Stream (only shown for multi-item streams / seller-selected next item) */}
            {nextComingItem && (
              <div className="p-2.5 border-b border-neutral-800/80 bg-neutral-950/70">
                <div className="flex items-center justify-between mb-1.5 px-0.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                    <span>Up Next in This Stream</span>
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400">
                    Next Lot
                  </span>
                </div>
                <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/35 flex gap-2.5 items-center">
                  <img
                    src={nextComingItem.imageUrl}
                    alt={nextComingItem.title}
                    className="w-12 h-12 rounded-xl object-cover bg-neutral-800 border border-white/10 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span
                        className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md ${
                          nextComingItem.type === 'Buy Now'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {nextComingItem.type === 'Buy Now' ? 'Buy Now' : 'Auction'}
                      </span>
                    </div>
                    <p className="text-xs font-black text-white line-clamp-1 leading-tight">
                      {nextComingItem.title}
                    </p>
                    <p className="text-xs font-black text-emerald-400 mt-0.5 font-mono">
                      R {nextComingItem.priceZAR.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto divide-y divide-neutral-800/60 p-2.5 space-y-2">
              {filteredShopItems.map((p) => {
                const isCurrent = featuredItem.id === p.id;
                const isUpNext = Boolean(nextComingItem && nextComingItem.id === p.id && !isCurrent);
                return (
                  <div
                    key={p.id}
                    className={`p-3 rounded-2xl transition-all border ${
                      isCurrent
                        ? 'bg-[#141A12] border-[#CCFF00] shadow-lg ring-1 ring-[#CCFF00]/40'
                        : isUpNext
                        ? 'bg-amber-500/5 border-amber-500/40'
                        : 'bg-neutral-950/80 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex gap-2.5">
                      <img src={p.imageUrl} alt={p.title} className="w-14 h-14 rounded-xl object-cover bg-neutral-800 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center flex-wrap gap-1.5 mb-1">
                          {isCurrent ? (
                            <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-[#CCFF00] text-[#0A0A0A]">
                              On Display
                            </span>
                          ) : isUpNext ? (
                            <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/35">
                              Up Next
                            </span>
                          ) : (
                            <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-white/10 text-neutral-300">
                              In Queue
                            </span>
                          )}
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md ${
                            p.type === 'Buy Now' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-white/10 text-white/80 border border-white/15'
                          }`}>
                            {p.type}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-neutral-100 line-clamp-2 leading-tight">{p.title}</p>
                        {p.description && (
                          <p className="text-[10px] text-neutral-400 line-clamp-1 mt-0.5">{p.description}</p>
                        )}
                        <p className="text-xs font-black text-[#CCFF00] mt-1 font-mono">R {p.priceZAR.toLocaleString()}</p>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center gap-2">
                      {isCurrent && p.type === 'Buy Now' && !isAuctionConcluded && isBiddingOpen ? (
                        <button
                          onClick={() => handleBuyNowInstant(p)}
                          className="flex-1 bg-[#CCFF00] hover:bg-[#D9FF40] text-[#0A0A0A] text-[11px] font-black py-1.5 px-3 rounded-xl cursor-pointer transition-all shadow-md"
                        >
                          Buy Current Item
                        </button>
                      ) : isCurrent && !isAuctionConcluded && isBiddingOpen ? (
                        <button
                          onClick={() => handlePlaceBid(50)}
                          className="flex-1 bg-[#CCFF00] hover:bg-[#D9FF40] text-[#0A0A0A] text-[11px] font-black py-1.5 px-3 rounded-xl cursor-pointer transition-all shadow-md"
                        >
                          Bid +R50 (Live)
                        </button>
                      ) : (
                        <div className={`flex-1 text-[11px] font-bold py-1.5 px-3 rounded-xl text-center border ${
                          isUpNext
                            ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                            : 'bg-neutral-900 text-neutral-400 border-white/10'
                        }`}>
                          {isCurrent
                            ? isAuctionConcluded
                              ? 'Sold • Awaiting Next'
                              : 'On Display • Awaiting Host Go'
                            : isUpNext
                            ? 'Up Next • View Only (Locked)'
                            : 'In Queue • View Only'}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* COLUMN 2: CENTER BROADCAST STAGE */}
          <main className="flex-1 bg-black relative flex flex-col justify-between overflow-hidden">
            {/* Agora RTC WebRTC Video Mount */}
            <div className="absolute inset-0 z-0 bg-[#090b10] overflow-hidden">
              {/* Direct HTML5 local camera test video element */}
              <video
                ref={localTestVideoWebRef}
                autoPlay
                playsInline
                muted
                className={`absolute inset-0 w-full h-full object-cover z-10 transition-opacity duration-300 ${
                  isLocalCameraTesting ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              />

              {/* Real-time remote host video frame fallback */}
              {remoteLiveFrame && !isAgoraLiveActive && (
                <img
                  src={remoteLiveFrame}
                  alt="Live Broadcaster"
                  className="absolute inset-0 w-full h-full object-cover z-[8]"
                />
              )}

              {/* Agora RTC video mount */}
              <div
                id="local-video-web"
                className={`absolute inset-0 w-full h-full object-cover z-10 transition-opacity duration-500 ${
                  isAgoraLiveActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              />

              {/* Fallback video ONLY when no live feed is active */}
              <video
                key={`web-${videoIndex}`}
                src={BROADCAST_VIDEOS[videoIndex]}
                autoPlay
                loop
                muted={isMuted}
                playsInline
                className={`w-full h-full object-cover filter contrast-105 brightness-90 relative z-0 transition-opacity duration-500 ${
                  isAgoraLiveActive || remoteLiveFrame || isLocalCameraTesting ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/70 pointer-events-none z-10" />
            </div>

            {/* TOP STREAM OVERLAY (z-20) */}
            <div className="relative z-20 p-3 sm:p-4 flex items-center justify-between">
              {/* Streamer Profile Pill: Compact avatar + creator name + follow icon button */}
              <div className="flex items-center gap-2 bg-black/75 backdrop-blur-md pl-1.5 pr-2.5 py-1 rounded-full border border-white/15 shadow-md">
                <button
                  onClick={onBackToHome}
                  className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer mr-0.5 transition-colors"
                  title="Back to Marketplace Home"
                >
                  <span className="material-symbols-outlined text-[15px]">arrow_back</span>
                </button>

                <div className="w-7 h-7 rounded-full overflow-hidden border border-white/30 shrink-0">
                  <img
                    src={stream?.creatorAvatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'}
                    alt={creatorDisplayName}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="leading-tight pr-1">
                  <span className="text-xs font-black text-white block">
                    {creatorDisplayName}
                  </span>
                </div>

                {/* Compact Follow Icon Button */}
                <button
                  onClick={() => {
                    setIsFollowing(!isFollowing);
                    showToast(isFollowing ? 'Unfollowed' : `Following ${creatorDisplayName}`, 'favorite');
                  }}
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    isFollowing
                      ? 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                      : 'bg-white text-black hover:bg-neutral-200'
                  }`}
                  title={isFollowing ? 'Following (Click to unfollow)' : 'Follow Creator'}
                >
                  <span className="material-symbols-outlined text-[14px]">
                    {isFollowing ? 'check' : 'person_add'}
                  </span>
                </button>
              </div>

              {/* Top Right: Viewer Count + Join Status */}
              <div className="flex items-center gap-2">
                {isJoined && hasRegisteredCard && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-600/90 text-white font-bold text-[11px]">
                    ✓ Auction Joined
                  </span>
                )}
                <div className="bg-[#8941FF] px-2.5 py-1 rounded-full text-white font-black text-xs flex items-center gap-1.5 shadow-md">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  <span>{stream?.viewerCount ?? 0} Viewers</span>
                </div>
              </div>
            </div>

            {/* FLOATING RIGHT TOOLBAR */}
            <div className="absolute right-4 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-3">
              <button
                onClick={() => {
                  setIsMuted(!isMuted);
                  showToast(isMuted ? 'Stream unmuted' : 'Stream muted', isMuted ? 'volume_up' : 'volume_off');
                }}
                className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white hover:bg-black/90 flex items-center justify-center cursor-pointer shadow-lg"
                title="Volume"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {isMuted ? 'volume_off' : 'volume_up'}
                </span>
              </button>

              <button
                onClick={() => {
                  setVideoIndex((prev) => (prev + 1) % BROADCAST_VIDEOS.length);
                  showToast('Switched to live studio camera angle', 'photo_camera');
                }}
                className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white hover:bg-black/90 flex items-center justify-center cursor-pointer shadow-lg"
                title="Switch Camera"
              >
                <span className="material-symbols-outlined text-[20px]">flip_camera_ios</span>
              </button>

              <button
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href);
                  showToast('Stream link copied to clipboard!', 'share');
                }}
                className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white hover:bg-black/90 flex items-center justify-center cursor-pointer shadow-lg"
                title="Share"
              >
                <span className="material-symbols-outlined text-[20px]">ios_share</span>
              </button>

              <button
                onClick={handleLikeClick}
                className="w-10 h-10 rounded-full bg-[#8941FF] hover:bg-[#0A0A0A] active:scale-95 text-white flex items-center justify-center cursor-pointer shadow-lg transition-all"
                title="Like Stream"
              >
                <span className="material-symbols-outlined text-[20px] fill-current">favorite</span>
              </button>
            </div>

            {/* BOTTOM INTERACTIVE STAGE (DESKTOP) */}
            <div className="relative z-20 mt-auto p-4 max-w-2xl mx-auto w-full">
              <div className="mb-2 flex items-center justify-between">
                {featuredItem.type === 'Buy Now' ? (
                  <div className="flex items-center gap-2 bg-emerald-500/90 text-white backdrop-blur-md px-3 py-1 rounded-full text-xs font-black shadow-lg">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    <span>⚡ SELL ONLY — FIXED PRICE (NO BIDDING)</span>
                  </div>
                ) : isAuctionConcluded ? (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-amber-500/25 border border-amber-500/50 text-amber-300 backdrop-blur-md px-3 py-1 rounded-full text-xs font-black shadow-lg">
                      <span className="material-symbols-outlined text-[15px] animate-spin">hourglass_top</span>
                      <span>AWAITING NEXT ITEM</span>
                    </div>
                    <div className="px-2.5 py-0.5 rounded-full bg-black/75 border border-white/15 text-neutral-300 text-[11px] font-bold shadow-md">
                      Sold to {formatAtHandle(highestBidder)} • R {currentBid.toLocaleString()}
                    </div>
                  </div>
                ) : !isBiddingOpen ? (
                  <div className="flex items-center gap-2 bg-sky-500/20 border border-sky-500/40 text-sky-300 backdrop-blur-md px-3 py-1 rounded-full text-xs font-black shadow-lg">
                    <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
                    <span>AWAITING NEXT ITEM • HOST SHOWCASING ON CAMERA</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-[#8941FF] text-white backdrop-blur-md px-3 py-1 rounded-full text-xs font-black shadow-lg">
                      <span className="material-symbols-outlined text-[15px]">gavel</span>
                      <span>LIVE AUCTION — BIDDING ACTIVE</span>
                    </div>
                    <div className={`px-2.5 py-0.5 rounded-full text-[11px] font-black font-mono shadow-md ${
                      timerSeconds <= 5 ? 'bg-red-600 text-white animate-bounce' : 'bg-black/70 text-amber-400 border border-white/20'
                    }`}>
                      {timerSeconds === 0 ? '⏱ 0s • Host Deciding' : `⏱ ${timerSeconds}s`}
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-black/85 backdrop-blur-xl border border-white/20 rounded-2xl p-4 shadow-2xl">
                {isAuctionConcluded ? (
                  <div className="flex items-center justify-between gap-4 py-1">
                    {nextComingItem ? (
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={nextComingItem.imageUrl}
                          alt={nextComingItem.title}
                          className="w-16 h-16 rounded-xl object-cover bg-neutral-900 border border-amber-500/40 shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 block">
                            Awaiting Next Item • Up Next
                          </span>
                          <p className="text-sm font-black text-white truncate">{nextComingItem.title}</p>
                          <p className="text-xs text-emerald-400 font-mono font-bold mt-0.5">
                            R {nextComingItem.priceZAR.toLocaleString()} • {creatorHandle} will showcase &amp; start when ready
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-16 h-16 rounded-xl bg-neutral-900 border border-white/10 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-[28px] text-amber-400 animate-pulse">hourglass_top</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-base font-black text-white tracking-tight">Awaiting Next Item</p>
                          <p className="text-xs text-neutral-400 font-medium mt-0.5">
                            {creatorHandle} is bringing out the next lot on camera. Bidding opens once the host starts the auction.
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="px-4 py-2.5 bg-neutral-900 text-amber-300 rounded-xl text-xs font-black border border-amber-500/30 flex items-center gap-2 shrink-0">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Stream Live • Standby</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-4 items-center">
                    <img src={featuredItem.imageUrl} alt={featuredItem.title} className="w-18 h-18 rounded-xl object-cover bg-neutral-900 border border-white/10 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-black text-white line-clamp-1">{featuredItem.title}</p>
                      <p className="text-emerald-400 font-black text-lg font-mono mt-0.5">
                        R {currentBid.toLocaleString()}
                      </p>
                      <p className="text-xs text-neutral-400 font-bold">
                        {!isBiddingOpen
                          ? 'Host showcasing on camera • Auction / sale starts when host is ready'
                          : featuredItem.type === 'Buy Now'
                          ? 'Fixed instant checkout price'
                          : `Leading bidder: ${formatAtHandle(highestBidder)}`}
                      </p>
                    </div>

                    {!isBiddingOpen ? (
                      <div className="px-5 py-2.5 bg-neutral-900 text-sky-300 rounded-xl text-xs font-black border border-sky-500/30 flex items-center gap-2 shrink-0">
                        <span className="material-symbols-outlined text-[16px] animate-pulse">visibility</span>
                        <span>SHOWCASING • AWAITING START</span>
                      </div>
                    ) : !(isJoined && hasRegisteredCard) ? (
                      <button
                        type="button"
                        onClick={() => ensureJoinedAndCard()}
                        className="px-5 py-3 rounded-xl bg-[#8941FF] hover:bg-[#0A0A0A] active:scale-95 text-white font-black text-xs cursor-pointer transition-all shadow-lg flex items-center gap-2 shrink-0"
                      >
                        <span className="material-symbols-outlined text-[16px]">credit_card</span>
                        <span>{hasRegisteredCard ? 'Join Auction to Bid' : 'Join & Add Card'}</span>
                      </button>
                    ) : featuredItem.type === 'Buy Now' ? (
                      <button
                        onClick={() => handleBuyNowInstant(featuredItem)}
                        className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-black text-xs cursor-pointer transition-all shadow-lg shrink-0"
                      >
                        Buy Now
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 shrink-0">
                        {[20, 50, 100].map((inc) => (
                          <button
                            key={inc}
                            disabled={!isBiddingOpen}
                            onClick={() => handlePlaceBid(inc)}
                            className="px-3.5 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-xs font-black border border-white/10 cursor-pointer"
                          >
                            +R{inc}
                          </button>
                        ))}
                        <button
                          disabled={!isBiddingOpen}
                          onClick={() => handlePlaceBid(250)}
                          className="px-5 py-2.5 bg-[#8941FF] hover:bg-[#0A0A0A] active:scale-95 text-white rounded-xl text-xs font-black shadow-lg cursor-pointer flex items-center gap-1.5"
                        >
                          <span className="material-symbols-outlined text-[16px]">gavel</span>
                          <span>Bid +R250</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </main>

          {/* COLUMN 3: LIVE STREAM CHAT (DESKTOP) */}
          <aside className="w-80 bg-[#0e1118] border-l border-neutral-800/80 flex flex-col shrink-0 relative z-20">
            <div className="p-3.5 border-b border-neutral-800 flex items-center justify-between">
              <h3 className="font-black text-sm tracking-wide uppercase text-white">Live Stream Chat</h3>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {chatMessages.map((m) => (
                <div key={m.id} className="text-xs">
                  <span className="font-bold text-neutral-400 mr-1.5">{m.username}:</span>
                  <span className="text-white">{m.text}</span>
                </div>
              ))}
              <div ref={chatWebBottomRef} />
            </div>

            <form
              onSubmit={handleSendChat}
              className="p-3 border-t border-neutral-800 flex gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 bg-neutral-800/80 text-white text-xs px-3 py-2 rounded-xl outline-none border border-neutral-700 focus:border-[#8941FF]"
              />
              <button type="submit" className="px-3 py-2 bg-[#8941FF] hover:bg-[#0A0A0A] text-white rounded-xl text-xs font-black cursor-pointer">
                Send
              </button>
            </form>
          </aside>
        </div>
      </div>

      {/* CUSTOM BID / MAX BID AUTO-BID MODAL (Phase B Bidding) */}
      {isCustomBidOpen && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-white/20 rounded-3xl p-5 w-full max-w-sm text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h4 className="text-sm font-black uppercase tracking-wider text-white">
                {isMaxBidAutoToggle ? 'Set Max Proxy Bid (Auto-Bid)' : 'Enter Custom Bid'}
              </h4>
              <button onClick={() => setIsCustomBidOpen(false)} className="text-neutral-400 hover:text-white">
                ✕
              </button>
            </div>

            {/* Toggle Max Bid ON/OFF */}
            <div className="p-3 bg-neutral-800 rounded-2xl border border-white/10 flex items-center justify-between">
              <div>
                <span className="text-xs font-black text-white block">Auto-Bid (Max Bid)</span>
                <span className="text-[10px] text-neutral-400">
                  System auto-bids in increments to keep you leading
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsMaxBidAutoToggle(!isMaxBidAutoToggle)}
                className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                  isMaxBidAutoToggle ? 'bg-[#8941FF]' : 'bg-neutral-700'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    isMaxBidAutoToggle ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <p className="text-xs text-neutral-400">
              {isMaxBidAutoToggle
                ? `Enter your limit. The system bids in increments to keep you in the lead without watching.`
                : `Enter specific bid amount higher than R ${currentBid.toLocaleString()}.`}
            </p>

            <form onSubmit={handleCustomBidSubmit} className="space-y-3">
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 font-bold text-sm">
                  R
                </span>
                <input
                  type="number"
                  autoFocus
                  placeholder={(currentBid + 100).toString()}
                  value={customBidAmount}
                  onChange={(e) => setCustomBidAmount(e.target.value)}
                  className="w-full pl-8 pr-4 py-2.5 bg-black border border-neutral-700 focus:border-[#8941FF] rounded-xl text-white font-mono text-base font-bold outline-none"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsCustomBidOpen(false)}
                  className="flex-1 py-2 rounded-xl bg-neutral-800 text-neutral-300 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-[#8941FF] text-white font-black text-xs shadow-md cursor-pointer"
                >
                  {isMaxBidAutoToggle ? 'Set Auto-Bid 🤖' : 'Place Bid'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRE-BID MODAL FOR UPCOMING ITEMS (Phase B Pre-Bid) */}
      {activePreBidItem && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-amber-500/40 rounded-3xl p-5 w-full max-w-sm text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-400 text-xl">smart_toy</span>
                <h4 className="text-sm font-black uppercase tracking-wider text-white">Pre-Bid on Upcoming Item</h4>
              </div>
              <button onClick={() => setActivePreBidItem(null)} className="text-neutral-400 hover:text-white">
                ✕
              </button>
            </div>

            <div className="flex items-center gap-3 p-2.5 bg-neutral-800 rounded-2xl">
              <img src={activePreBidItem.imageUrl} alt={activePreBidItem.title} className="w-12 h-12 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white truncate">{activePreBidItem.title}</p>
                <span className="text-[10px] text-neutral-400 font-mono">
                  Starting Price: R {activePreBidItem.priceZAR.toLocaleString()}
                </span>
              </div>
            </div>

            <p className="text-xs text-neutral-400">
              Set your maximum bid early. The system bids for you automatically when this item goes live on camera.
            </p>

            <form onSubmit={handlePreBidSubmit} className="space-y-3">
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 font-bold text-sm">
                  R
                </span>
                <input
                  type="number"
                  autoFocus
                  placeholder={(activePreBidItem.priceZAR + 150).toString()}
                  value={preBidAmount}
                  onChange={(e) => setPreBidAmount(e.target.value)}
                  className="w-full pl-8 pr-4 py-2.5 bg-black border border-neutral-700 focus:border-amber-400 rounded-xl text-white font-mono text-base font-bold outline-none"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActivePreBidItem(null)}
                  className="flex-1 py-2 rounded-xl bg-neutral-800 text-neutral-300 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-black text-xs shadow-md cursor-pointer"
                >
                  Confirm Pre-Bid 🤖
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IN-STREAM CATALOG DRAWER (MOBILE) */}
      {isCatalogDrawerOpen && (
        <div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-md flex flex-col justify-end">
          <div className="bg-neutral-900 border-t border-white/20 rounded-t-3xl max-h-[75%] flex flex-col p-4 shadow-2xl animate-slideUp">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-neutral-300">storefront</span>
                <h4 className="text-sm font-black uppercase text-white">Stream Shop Catalog</h4>
                <span className="text-xs bg-neutral-800 px-2 py-0.5 rounded-full text-neutral-400 font-bold">
                  {shopItems.length}
                </span>
              </div>
              <button
                onClick={() => setIsCatalogDrawerOpen(false)}
                className="w-7 h-7 rounded-full bg-neutral-800 text-white flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            {nextComingItem && (
              <div className="mt-3 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/35">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                    <span>Up Next in This Stream</span>
                  </span>
                  <span className="text-[10px] font-bold text-neutral-400">{nextComingItem.type}</span>
                </div>
                <div className="flex items-center gap-3">
                  <img
                    src={nextComingItem.imageUrl}
                    alt={nextComingItem.title}
                    className="w-12 h-12 rounded-xl object-cover bg-neutral-800 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-black text-white truncate">{nextComingItem.title}</p>
                    <p className="text-xs font-black text-emerald-400 font-mono">
                      R {nextComingItem.priceZAR.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto divide-y divide-neutral-800 py-2 space-y-2">
              {shopItems.map((item) => {
                const isCurrent = featuredItem.id === item.id;
                const isUpNext = Boolean(nextComingItem && nextComingItem.id === item.id && !isCurrent);
                return (
                  <div key={item.id} className="pt-2 flex gap-3 items-center">
                    <img src={item.imageUrl} alt={item.title} className="w-14 h-14 rounded-xl object-cover bg-neutral-800 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        {isCurrent ? (
                          <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-[#CCFF00] text-[#0A0A0A]">
                            On Display
                          </span>
                        ) : isUpNext ? (
                          <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            Up Next
                          </span>
                        ) : (
                          <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-white/10 text-neutral-300">
                            In Queue
                          </span>
                        )}
                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md ${
                          item.type === 'Buy Now' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 text-white/80'
                        }`}>
                          {item.type}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-white truncate mt-1">{item.title}</p>
                      <p className="text-xs font-black text-[#CCFF00] font-mono">R {item.priceZAR.toLocaleString()}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isCurrent && item.type === 'Buy Now' && !isAuctionConcluded && isBiddingOpen ? (
                        <button
                          onClick={() => {
                            setIsCatalogDrawerOpen(false);
                            handleBuyNowInstant(item);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-[#CCFF00] hover:bg-[#D9FF40] text-[#0A0A0A] text-xs font-black transition-all cursor-pointer"
                        >
                          Buy Now
                        </button>
                      ) : (
                        <span className={`px-3 py-1.5 rounded-xl text-[11px] font-black ${
                          isCurrent
                            ? isAuctionConcluded
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : isBiddingOpen
                              ? 'bg-[#CCFF00] text-[#0A0A0A]'
                              : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                            : isUpNext
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-neutral-800 text-neutral-400'
                        }`}>
                          {isCurrent
                            ? isAuctionConcluded
                              ? 'Sold • Awaiting Next'
                              : isBiddingOpen
                              ? 'Bidding Live'
                              : 'Showcasing'
                            : isUpNext
                            ? 'Up Next • Locked'
                            : 'Queue • View Only'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* AUCTION WINNER MODAL POPOVER */}
      {showWinnerPopover && (
        <div className="absolute inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn pointer-events-auto">
          <div className="bg-[#12141c] border border-amber-500/40 rounded-3xl p-6 w-full max-w-sm text-white shadow-2xl text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center mx-auto text-3xl shadow-lg animate-bounce">
              🏆
            </div>

            <div>
              <span className="text-[10px] font-black uppercase text-amber-400 tracking-widest block">
                🔨 GAVEL DROPPED — LOT SOLD
              </span>
              <h3 className="text-xl font-black text-white mt-1">
                {Boolean(
                  currentUser?.handle &&
                  highestBidder.replace(/^@/, '').toLowerCase() === currentUser.handle.replace(/^@/, '').toLowerCase()
                )
                  ? 'Congratulations, You Won!'
                  : `${formatAtHandle(highestBidder)} Won This Lot!`}
              </h3>
              <p className="text-xs text-neutral-400 mt-1">
                Gavel dropped at <strong className="text-emerald-400 font-mono">R {currentBid.toLocaleString()}</strong>.
              </p>
              <div className="mt-2 py-1 px-3 bg-emerald-500/10 border border-emerald-500/30 rounded-full inline-block">
                <p className="text-[11px] text-emerald-400 font-bold flex items-center gap-1.5 justify-center">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Host live stream is still rolling!</span>
                </p>
              </div>
            </div>

            <div className="p-3 bg-neutral-900/90 rounded-2xl border border-white/10 flex items-center gap-3 text-left">
              <img
                src={featuredItem.imageUrl}
                alt={featuredItem.title}
                className="w-14 h-14 rounded-xl object-cover border border-white/10 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider block">
                  Sold via Escrow
                </span>
                <h4 className="text-xs font-black text-white truncate">{featuredItem.title}</h4>
                <span className="text-xs font-black text-emerald-400 font-mono block mt-0.5">
                  R {currentBid.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {Boolean(
                currentUser?.handle &&
                highestBidder.replace(/^@/, '').toLowerCase() === currentUser.handle.replace(/^@/, '').toLowerCase()
              ) ? (
                <>
                  <button
                    onClick={() => {
                      setShowWinnerPopover(false);
                      onRouteToCheckout({
                        itemId: featuredItem.id,
                        streamId: stream.id,
                        title: featuredItem.title,
                        price: currentBid,
                        sellerName: creatorHandle,
                        sellerHandle: creatorHandle,
                        imageUrl: featuredItem.imageUrl,
                      });
                    }}
                    className="w-full py-3.5 px-6 rounded-full bg-[#8941FF] hover:bg-[#0A0A0A] active:scale-95 text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2"
                  >
                    <span>Proceed to Escrow Checkout Now</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </button>

                  <button
                    onClick={() => setShowWinnerPopover(false)}
                    className="w-full py-2.5 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">videocam</span>
                    <span>Keep Watching Stream (Pay Later via Banner)</span>
                  </button>

                  {onOpenWinnerSellerChat && (
                    <button
                      onClick={() => {
                        onOpenWinnerSellerChat({
                          lotTitle: featuredItem.title,
                          sellerName: creatorHandle,
                          winnerName: formatAtHandle(currentUser?.handle || highestBidder),
                          priceZAR: currentBid,
                          imageUrl: featuredItem.imageUrl,
                        });
                      }}
                      className="w-full py-2.5 rounded-full bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-md"
                    >
                      <span className="material-symbols-outlined text-[16px]">chat</span>
                      <span>Chat with Seller (PUDO / Delivery)</span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    onClick={() => setShowWinnerPopover(false)}
                    className="w-full py-3 px-6 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">videocam</span>
                    <span>Keep Watching Stream (Waiting for Next Item)</span>
                  </button>

                  {allStreams && allStreams.length > 1 && (
                    <button
                      onClick={() => {
                        setShowWinnerPopover(false);
                        handleNextStream();
                      }}
                      className="w-full py-2.5 px-6 rounded-full bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>Scroll to Next Live Auction</span>
                      <span className="material-symbols-outlined text-[16px]">arrow_downward</span>
                    </button>
                  )}

                  <button
                    onClick={onBackToHome}
                    className="w-full py-2 rounded-full text-neutral-400 hover:text-neutral-200 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Exit to Marketplace
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export { BuyerLiveRoom as LiveRoom };
