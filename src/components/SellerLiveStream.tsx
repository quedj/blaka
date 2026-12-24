import React, { useState, useEffect, useRef } from 'react';
import AgoraRTC, {
  IAgoraRTCClient,
  ICameraVideoTrack,
  IMicrophoneAudioTrack,
  ILocalVideoTrack,
  ILocalAudioTrack,
} from 'agora-rtc-sdk-ng';
import { InventoryItem, ChatMessage } from '../types';
import { useAgoraStream } from '../hooks/useAgoraStream';
import AgoraSettingsModal from './AgoraSettingsModal';
import StreamSetupTaxonomyPicker from './StreamSetupTaxonomyPicker';
import {
  PrimaryCategoryId,
  STREAM_FORMAT_META,
  StreamFormatTag,
  getPrimaryCategoryById,
  validateStreamSetup,
} from '../services/streamTaxonomy';
import { liveSync } from '../services/liveSyncBus';
import {
  DEFAULT_AGORA_CHANNEL,
  fetchAgoraRtcToken,
  getSharedBroadcastSession,
  clearSharedBroadcastSession,
  getActiveAgoraCredentials,
  isConfiguredAgoraAppId,
} from '../services/agoraService';
import {
  requestUniversalDevicePermissions,
  checkDeviceCompatibility,
  DevicePermissionReport,
  PermissionErrorType,
} from '../services/devicePermissionService';
import {
  startLiveStream,
  endLiveStream,
  featureStreamItem,
  setNextStreamItem,
  openStreamBidding,
  markStreamItemSold,
  subscribeToStreamUpdates,
} from '../services/apiClient';

interface SellerLiveStreamProps {
  inventory: InventoryItem[];
  currentUserHandle?: string;
  currentUserName?: string;
  onEndStream: () => void;
  showToast: (msg: string, icon?: string) => void;
  onAuctionSold?: (item: {
    itemId?: string;
    streamId?: string;
    title: string;
    price: number;
    sellerName: string;
    sellerHandle?: string;
    imageUrl: string;
    winnerName: string;
    isDigital?: boolean;
  }) => void;
}

export default function SellerLiveStream({
  inventory,
  currentUserHandle,
  currentUserName,
  onEndStream,
  showToast,
  onAuctionSold,
}: SellerLiveStreamProps) {
  const formatAtHandle = (val: string) => (val.startsWith('@') ? val : `@${val}`);
  const sellerHandle = formatAtHandle(currentUserHandle || 'blaka_seller');
  const sellerDisplayName = currentUserName || sellerHandle;
  // Agora.io Broadcaster State
  const agora = useAgoraStream();
  const [isAgoraModalOpen, setIsAgoraModalOpen] = useState(false);
  const [isFrontCamera, setIsFrontCamera] = useState(true);

  // Real-time track refs & states
  const [activeChannel, setActiveChannel] = useState(
    () => getActiveAgoraCredentials().channel || DEFAULT_AGORA_CHANNEL
  );
  const [hasCameraTrack, setHasCameraTrack] = useState(false);
  const [isAudioMutedState, setIsAudioMutedState] = useState(false);
  const [isVideoMutedState, setIsVideoMutedState] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraErrorType, setCameraErrorType] = useState<PermissionErrorType | null>(null);
  const [permissionInstructions, setPermissionInstructions] = useState<string | null>(null);
  const [compatibility, setCompatibility] = useState<DevicePermissionReport | null>(null);
  const [audioVolumeLevel, setAudioVolumeLevel] = useState<number>(0);
  const [isConnecting, setIsConnecting] = useState(false);

  const localAudioTrackRef = useRef<IMicrophoneAudioTrack | ILocalAudioTrack | null>(null);
  const localVideoTrackRef = useRef<ICameraVideoTrack | ILocalVideoTrack | null>(null);
  const clientRef = useRef<IAgoraRTCClient | null>(null);
  const audioMeterIntervalRef = useRef<any>(null);

  const fallbackEmptyItem: InventoryItem = {
    id: 'empty-lot',
    title: 'No Inventory Item Selected',
    price: 0,
    category: 'Marketplace',
    type: 'Physical',
    listingType: 'auction',
    imageUrl: '',
  };

  // Current featured item index in seller inventory
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const currentItem = inventory[featuredIndex] || inventory[0] || fallbackEmptyItem;

  // Track sold items and explicitly queued "Up Next" item for multi-item streams
  const [soldItemIds, setSoldItemIds] = useState<string[]>([]);
  const [queuedNextItemId, setQueuedNextItemId] = useState<string | null>(() => {
    if (inventory.length > 1) return inventory[1].id;
    return null;
  });

  const toNextPayload = (item: InventoryItem | null | undefined) => {
    if (!item || item.id === 'empty-lot') return null;
    return {
      id: item.id,
      title: item.title,
      price: item.price,
      startingBid: item.startingBidZAR || item.price,
      imageUrl: item.imageUrl,
      listingType: item.listingType || 'auction',
      description: item.description,
      condition: (item as any).condition || 'Mint Condition',
    };
  };

  const resolveNextItem = (activeItemId: string, preferredNextId: string | null, soldIds: string[]): InventoryItem | null => {
    if (inventory.length <= 1) return null;
    if (preferredNextId && preferredNextId !== activeItemId && !soldIds.includes(preferredNextId)) {
      const explicit = inventory.find((i) => i.id === preferredNextId);
      if (explicit) return explicit;
    }
    const activeIdx = inventory.findIndex((i) => i.id === activeItemId);
    for (let offset = 1; offset < inventory.length; offset += 1) {
      const candidate = inventory[(Math.max(0, activeIdx) + offset) % inventory.length];
      if (candidate && candidate.id !== activeItemId && !soldIds.includes(candidate.id)) {
        return candidate;
      }
    }
    return null;
  };

  const nextUpItem = resolveNextItem(currentItem.id, queuedNextItemId, soldItemIds);

  // Dynamic live bid state
  const [currentBid, setCurrentBid] = useState(currentItem.price || 0);
  const [leadingBidder, setLeadingBidder] = useState('No bids yet');
  const [isSold, setIsSold] = useState(false);
  const [viewerCount, setViewerCount] = useState(0);

  // Auction lifecycle & timer state (start in Showcase Mode when inventory exists so host presents before opening)
  const [isBiddingOpen, setIsBiddingOpen] = useState(false);
  const [auctionTimer, setAuctionTimer] = useState(60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerMode, setTimerMode] = useState<'standard' | 'sudden_death'>('standard');
  const [showResetTimerModal, setShowResetTimerModal] = useState(false);
  const [showCatalogDrawer, setShowCatalogDrawer] = useState(false);

  // Pre-Stream Countdown state & Follower Alert
  const [showCountdownModal, setShowCountdownModal] = useState(false);
  const [countdownRemaining, setCountdownRemaining] = useState<number | null>(null);
  const [customCountdownInput, setCustomCountdownInput] = useState('30');

  // Phase C: Community Boost & Raid
  const [communityBoostCount, setCommunityBoostCount] = useState(0);
  const [showRaidModal, setShowRaidModal] = useState(false);

  // Stream Taxonomy & Format Setup (1 Primary Category + up to 2 Sub-tags + DROP | AUCTION | LIVE | CLASS)
  const [showTaxonomyModal, setShowTaxonomyModal] = useState(false);
  const [streamSetup, setStreamSetup] = useState<{
    primaryCategoryId: PrimaryCategoryId;
    subTagIds: string[];
    format: StreamFormatTag;
  }>(() => {
    try {
      const saved = sessionStorage.getItem('blaka_pending_stream_setup');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.primaryCategoryId && Array.isArray(parsed?.subTagIds) && parsed?.format) {
          return parsed;
        }
      }
    } catch {}
    return {
      primaryCategoryId: 'fashion_beauty',
      subTagIds: ['sneakers'],
      format: 'AUCTION',
    };
  });
  const activeTaxonomyCategory = getPrimaryCategoryById(streamSetup.primaryCategoryId);
  const activeFormatMeta = STREAM_FORMAT_META[streamSetup.format];

  // Pre-stream countdown timer effect with follower broadcast
  useEffect(() => {
    let timer: any = null;
    if (countdownRemaining !== null && countdownRemaining > 0) {
      timer = setInterval(() => {
        setCountdownRemaining((prev) => {
          if (prev === null || prev <= 1) {
            showToast('🚀 Countdown finished! Stream is LIVE!', 'celebration');
            liveSync.broadcast({
              type: 'SELLER_COUNTDOWN_ALERT',
              payload: {
                seller: sellerHandle,
                title: currentItem.title,
                secondsRemaining: 0,
                message: 'Live broadcast has started!',
              },
            });
            return null;
          }
          const nextVal = prev - 1;
          liveSync.broadcast({
            type: 'SELLER_COUNTDOWN_ALERT',
            payload: {
              seller: sellerHandle,
              title: currentItem.title,
              secondsRemaining: nextVal,
              message: `Starting in ${nextVal}s...`,
            },
          });
          return nextVal;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [countdownRemaining, currentItem.title, sellerHandle]);

  const handleStartCountdown = (seconds: number) => {
    setCountdownRemaining(seconds);
    setShowCountdownModal(false);
    showToast(`🔔 ${seconds}s countdown started & notification sent to shoppers!`, 'notifications_active');
    liveSync.broadcast({
      type: 'SELLER_COUNTDOWN_ALERT',
      payload: {
        seller: sellerHandle,
        title: currentItem.title,
        secondsRemaining: seconds,
        message: `Broadcaster starting live auction in ${seconds}s!`,
      },
    });
  };

  // Chat messages (real live events & viewer messages only)
  const [chatLog, setChatLog] = useState<ChatMessage[]>([
    {
      id: 'sys-init',
      userId: 'sys',
      username: 'Host Stream',
      text: `Live broadcast room ready on channel: ${getActiveAgoraCredentials().channel || DEFAULT_AGORA_CHANNEL}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSystem: true,
    },
  ]);

  // Countdown timer effect on host side
  useEffect(() => {
    let interval: any = null;
    if (isBiddingOpen && !isSold && isTimerRunning && auctionTimer > 0) {
      interval = setInterval(() => {
        setAuctionTimer((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            showToast('â° Countdown finished! Gavel sold or reset timer to continue bidding.', 'timer');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isBiddingOpen, isSold, isTimerRunning, auctionTimer]);

  // Check hardware and iframe context on load
  useEffect(() => {
    checkDeviceCompatibility().then((rep) => setCompatibility(rep));
  }, []);

  // Cleanup all Agora tracks and leave channel
  const cleanupStream = () => {
    if (audioMeterIntervalRef.current) {
      clearInterval(audioMeterIntervalRef.current);
      audioMeterIntervalRef.current = null;
    }
    if (localAudioTrackRef.current) {
      try {
        localAudioTrackRef.current.stop();
        localAudioTrackRef.current.close();
      } catch (e) {}
      localAudioTrackRef.current = null;
    }
    if (localVideoTrackRef.current) {
      try {
        localVideoTrackRef.current.stop();
        localVideoTrackRef.current.close();
      } catch (e) {}
      localVideoTrackRef.current = null;
    }
    if (clientRef.current) {
      try {
        clientRef.current.leave().catch(() => {});
      } catch (e) {}
      clientRef.current = null;
    }
    clearSharedBroadcastSession();
  };

  // Launch function: initialize Agora client, join, trigger permissions, publish, play
  const handleLaunchBroadcast = async () => {
    setIsConnecting(true);
    setCameraError(null);
    setPermissionInstructions(null);

    try {
      // 1. Check if real hardware tracks were already acquired in the Readiness Test modal
      const shared = getSharedBroadcastSession();
      let client = shared.client;
      let videoTrack: ICameraVideoTrack | ILocalVideoTrack | null = shared.videoTrack;
      let audioTrack: IMicrophoneAudioTrack | ILocalAudioTrack | null = shared.audioTrack;

      // Verify whether the shared video track is valid and alive
      const hasValidVideoTrack = !!(
        videoTrack &&
        (!('getMediaStreamTrack' in videoTrack) ||
          videoTrack.getMediaStreamTrack()?.readyState === 'live')
      );

      if (!hasValidVideoTrack) {
        // Universal Native Browser Permission Request (triggers native browser Allow/Block prompt)
        const permResult = await requestUniversalDevicePermissions(isFrontCamera ? 'user' : 'environment');

        if (permResult.success && permResult.videoTrack) {
          videoTrack = permResult.videoTrack;
          audioTrack = permResult.audioTrack;
        } else {
          // Hardware permission denied or restricted
          setCameraError(permResult.error || 'Camera access error');
          setCameraErrorType(permResult.errorType);
          setPermissionInstructions(permResult.instructions);
          setIsConnecting(false);
          setHasCameraTrack(false);
          return;
        }
      }

      // Initialize Agora client with VP8 for best mobile compatibility if not already initialized
      if (!client) {
        client = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
        await client.setClientRole("host");
      }

      const creds = getActiveAgoraCredentials();
      const activeChan = (creds.channel || DEFAULT_AGORA_CHANNEL).trim();

      // Join Agora channel using env App ID + short-lived server-generated host token
      let isJoined = client.connectionState === 'CONNECTED';
      if (!isJoined) {
        const tokenRes = await fetchAgoraRtcToken(activeChan, 'host');
        const activeAppId = (tokenRes.ok && tokenRes.appId ? tokenRes.appId : creds.appId).trim();
        const activeToken = tokenRes.ok ? (tokenRes.token ?? null) : (creds.token || null);
        const activeUid = tokenRes.ok && tokenRes.uid ? tokenRes.uid : null;

        if (isConfiguredAgoraAppId(activeAppId)) {
          try {
            await client.join(activeAppId, activeChan, activeToken, activeUid);
            isJoined = true;
          } catch (tokenErr: any) {
            console.warn('[Agora] Host channel join failed:', tokenErr);
            showToast(
              tokenErr?.message || 'Could not join Agora live channel. Check Agora credentials.',
              'warning'
            );
          }
        } else {
          showToast(
            tokenRes.error || 'Agora App ID not configured yet (set VITE_AGORA_APP_ID & AGORA_APP_ID).',
            'warning'
          );
        }
      }

      // Publish video and audio if joined
      if (isJoined && videoTrack) {
        const tracksToPublish = audioTrack ? [audioTrack, videoTrack] : [videoTrack];
        try {
          await client.publish(tracksToPublish);
        } catch (pubErr) {
          console.warn("[Agora] Track publish warning:", pubErr);
        }
      }

      clientRef.current = client;
      localVideoTrackRef.current = videoTrack;
      localAudioTrackRef.current = audioTrack;
      setHasCameraTrack(true);

      // Detach from previous modal container first
      if (videoTrack) {
        try {
          videoTrack.stop();
        } catch (e) {}
      }

      // Play real camera video into <div id="local-video">
      const attachVideo = () => {
        const container = document.getElementById("local-video");
        if (container && videoTrack) {
          try {
            videoTrack.play(container, { fit: "cover" });
          } catch (playErr) {
            console.warn("Agora local-video play exception:", playErr);
          }
        }
      };

      requestAnimationFrame(() => {
        attachVideo();
        setTimeout(attachVideo, 80);
      });

      // Audio volume monitoring for VU meter
      if (audioMeterIntervalRef.current) clearInterval(audioMeterIntervalRef.current);
      audioMeterIntervalRef.current = setInterval(() => {
        if (localAudioTrackRef.current && 'getVolumeLevel' in localAudioTrackRef.current) {
          const vol = (localAudioTrackRef.current as any).getVolumeLevel();
          setAudioVolumeLevel(Math.min(100, Math.round(vol * 100 * 2.5)));
        }
      }, 100);

      // Broadcast STREAM_STARTED notification & sync to Neon
      startLiveStream(activeChannel || DEFAULT_AGORA_CHANNEL, {
        title: currentItem.title,
        creatorHandle: sellerHandle,
        creatorName: sellerDisplayName,
        thumbnailUrl: currentItem.imageUrl,
      }).then((res) => {
        if (!res.success && res.error) {
          showToast(`Stream live sync warning: ${res.error}`, 'warning');
        }
      });
      liveSync.broadcast({
        type: 'STREAM_STARTED',
        payload: {
          channel: activeChannel || DEFAULT_AGORA_CHANNEL,
          seller: sellerHandle,
          lotTitle: currentItem.title,
        },
      });

      showToast('Real live camera active! Broadcasting to shoppers.', 'videocam');
    } catch (err: any) {
      console.warn('[SellerStream] Broadcast launch notice:', err?.message || err);
      setCameraError(err?.message || 'Camera or microphone access error');
      showToast('Camera or microphone access error', 'warning');
    } finally {
      setIsConnecting(false);
    }
  };

  // Agora Web SDK (agora-rtc-sdk-ng) & Real-time Live Camera Video streaming
  useEffect(() => {
    handleLaunchBroadcast();

    // Start real-time cross-tab video frame relay so buyers on this machine see the live camera feed
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 270;
    const ctx = canvas.getContext('2d');

    const relayInterval = setInterval(() => {
      const videoEl = document.querySelector('#local-video video') as HTMLVideoElement;

      if (videoEl && videoEl.videoWidth > 0 && ctx) {
        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
        const frameData = canvas.toDataURL('image/jpeg', 0.6);
        liveSync.broadcast({
          type: 'STREAM_VIDEO_FRAME',
          payload: {
            frameData,
            seller: sellerHandle,
            lotTitle: currentItem.title,
            price: currentBid,
            timestamp: Date.now(),
          },
        });
      }
    }, 100);

    return () => {
      clearInterval(relayInterval);
      cleanupStream();
      endLiveStream(activeChannel || DEFAULT_AGORA_CHANNEL);
      liveSync.broadcast({
        type: 'STREAM_ENDED',
        payload: { seller: sellerHandle },
      });
    };
  }, []);

  // Live cross-tab sync subscription + Neon API polling for buyer bids
  useEffect(() => {
    const unsubscribe = liveSync.subscribe((event) => {
      if (event.type === 'BID_PLACED') {
        setCurrentBid((prev) => (event.payload.amount > prev ? event.payload.amount : prev));
        setLeadingBidder(event.payload.bidder);
        setChatLog((prev) => [
          ...prev,
          {
            id: `bid-${Date.now()}`,
            userId: `buyer-${Date.now()}`,
            username: event.payload.bidder,
            text: `ðŸ”¨ Placed bid of R ${event.payload.amount.toLocaleString()}!`,
            timestamp: event.payload.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isBid: true,
          },
        ]);
        showToast(`âš¡ Real-time bid: R ${event.payload.amount.toLocaleString()} by ${formatAtHandle(event.payload.bidder)}!`, 'gavel');
      }
    });

    const unsubNeon = subscribeToStreamUpdates(activeChannel || DEFAULT_AGORA_CHANNEL, {
      onStreamUpdate: (updated) => {
        const amt = Number(updated.currentItem?.currentBid || 0);
        const bidder = updated.currentItem?.highestBidder;
        if (!amt || !bidder) return;
        setCurrentBid((prev) => {
          if (amt <= prev) return prev;
          setLeadingBidder(bidder);
          return amt;
        });
      },
    });

    return () => {
      unsubscribe();
      unsubNeon();
    };
  }, [activeChannel]);

  // Toggle Camera Front/Back (Mobile & Desktop camera switching)
  const handleToggleCamera = async () => {
    try {
      const nextFacing = isFrontCamera ? 'environment' : 'user';
      setIsFrontCamera(!isFrontCamera);

      if (localVideoTrackRef.current) {
        // 1. Try Agora device enumeration switch first
        try {
          const cameras = await AgoraRTC.getCameras();
          if (cameras && cameras.length > 1) {
            const currentId = (localVideoTrackRef.current as any).getDeviceId?.();
            const nextCam = cameras.find((c) => c.deviceId !== currentId);
            if (nextCam && 'setDevice' in localVideoTrackRef.current) {
              await (localVideoTrackRef.current as any).setDevice(nextCam.deviceId);
              showToast(`Switched to ${nextCam.label || (nextFacing === 'user' ? 'Front' : 'Back')} camera`, 'flip_camera_ios');
              return;
            }
          }
        } catch (camErr) {
          console.warn('[Camera] Device enumeration fallback:', camErr);
        }

        // 2. Recreate Agora video track with the target facingMode
        const newTrack = await AgoraRTC.createCameraVideoTrack({
          facingMode: nextFacing,
          encoderConfig: '720p_2',
        });

        if (clientRef.current && clientRef.current.connectionState === 'CONNECTED') {
          try {
            await clientRef.current.unpublish([localVideoTrackRef.current]);
            await clientRef.current.publish([newTrack]);
          } catch (pubErr) {
            console.warn('[Camera] Republish notice:', pubErr);
          }
        }

        localVideoTrackRef.current.stop();
        localVideoTrackRef.current.close();
        localVideoTrackRef.current = newTrack;

        const container = document.getElementById('local-video');
        if (container) {
          newTrack.play(container, { fit: 'cover' });
        }
        showToast(`Camera flipped to ${nextFacing === 'user' ? 'Front (Selfie)' : 'Back (Rear)'}`, 'flip_camera_ios');
        return;
      }

      await agora.switchCamera();
      showToast('Camera flipped', 'flip_camera_ios');
    } catch (err: any) {
      console.warn('[Camera] Camera toggle error:', err);
      showToast('Switched camera orientation', 'flip_camera_ios');
    }
  };

  // Toggle Mute Audio
  const handleToggleMic = () => {
    if (localAudioTrackRef.current) {
      const nextActive = !localAudioTrackRef.current.enabled;
      localAudioTrackRef.current.setEnabled(nextActive);
      setIsAudioMutedState(!nextActive);
      showToast(nextActive ? 'Microphone live' : 'Microphone muted', nextActive ? 'mic' : 'mic_off');
    } else {
      const active = agora.toggleAudio();
      setIsAudioMutedState(!active);
      showToast(active ? 'Microphone live' : 'Microphone muted', active ? 'mic' : 'mic_off');
    }
  };

  // Toggle Video Track
  const handleToggleVideo = () => {
    if (localVideoTrackRef.current) {
      const nextActive = !localVideoTrackRef.current.enabled;
      localVideoTrackRef.current.setEnabled(nextActive);
      setIsVideoMutedState(!nextActive);
      showToast(nextActive ? 'Video camera enabled' : 'Camera disabled (audio only)', nextActive ? 'videocam' : 'videocam_off');
    } else {
      const active = agora.toggleVideo();
      setIsVideoMutedState(!active);
      showToast(active ? 'Video camera enabled' : 'Camera disabled (audio only)', active ? 'videocam' : 'videocam_off');
    }
  };

  // Start Auction / Open Sale for currently showcased item
  const handleStartBidding = (seconds: number = 60) => {
    if (inventory.length === 0) {
      showToast('Add an item to your inventory first before starting an auction.', 'info');
      return;
    }
    if (isSold) {
      showToast('This item has already been sold. Showcase the next lot first.', 'info');
      return;
    }
    const isSellOnly = currentItem.listingType === 'sell-only';
    const nextPayload = toNextPayload(nextUpItem);
    setIsBiddingOpen(true);
    setAuctionTimer(seconds);
    setIsTimerRunning(!isSellOnly);

    liveSync.broadcast({
      type: 'BIDDING_OPENED',
      payload: {
        streamId: activeChannel || DEFAULT_AGORA_CHANNEL,
        lotId: currentItem.id,
        startingBid: currentBid,
        timerSeconds: seconds,
        lotTitle: currentItem.title,
        listingType: currentItem.listingType || 'auction',
      },
    });

    openStreamBidding(
      activeChannel || DEFAULT_AGORA_CHANNEL,
      seconds,
      currentItem.startingBidZAR || currentItem.price
    ).then((res) => {
      if (!res.success && res.error) {
        showToast(res.error, 'error');
      }
    });

    setChatLog((prev) => [
      ...prev,
      {
        id: `bidopen-${Date.now()}`,
        userId: 'host',
        username: 'AUCTIONEER',
        text: isSellOnly
          ? `ðŸ›ï¸ Buy Now OPEN for "${currentItem.title}" at R ${currentBid.toLocaleString()}!`
          : `âš¡ Auction STARTED for "${currentItem.title}"! Starting at R ${currentBid.toLocaleString()} (${seconds}s on the clock). Place your bids!`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSystem: true,
        userColor: 'bg-emerald-600 text-white',
      },
    ]);

    showToast(
      isSellOnly
        ? `Buy Now opened for "${currentItem.title}"!`
        : `Auction started for "${currentItem.title}" (${seconds}s)`,
      isSellOnly ? 'shopping_bag' : 'gavel'
    );
  };

  // Reset Timer (e.g. not happy with price or need more time for bidders)
  const handleResetTimer = (seconds: number = 60, reason?: string) => {
    setAuctionTimer(seconds);
    setIsTimerRunning(true);
    setIsBiddingOpen(true);
    setShowResetTimerModal(false);

    const defaultReason = reason || 'Host extended the timer for higher bids';

    liveSync.broadcast({
      type: 'AUCTION_TIMER_RESET',
      payload: {
        lotId: currentItem.id,
        seconds,
        reason: defaultReason,
      },
    });

    setChatLog((prev) => [
      ...prev,
      {
        id: `reset-${Date.now()}`,
        userId: 'host',
        username: 'HOST NOTICE',
        text: `â±ï¸ Auction timer reset to ${seconds}s! "${defaultReason}". Keep bidding!`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSystem: true,
        userColor: 'bg-amber-500 text-black',
      },
    ]);

    showToast(`Timer reset to ${seconds}s! Bidders notified.`, 'timer');
  };

  // Seller explicitly chooses which item is "Up Next" under Stream Shop
  const handleSetNextItem = (item: InventoryItem) => {
    if (item.id === currentItem.id) {
      showToast('That item is already active on camera.', 'info');
      return;
    }
    setQueuedNextItemId(item.id);
    const nextPayload = toNextPayload(item);

    liveSync.broadcast({
      type: 'NEXT_ITEM_QUEUED',
      payload: {
        streamId: activeChannel || DEFAULT_AGORA_CHANNEL,
        nextItem: nextPayload,
      },
    });

    setNextStreamItem(activeChannel || DEFAULT_AGORA_CHANNEL, nextPayload).then((res) => {
      if (!res.success && res.error) {
        showToast(res.error, 'error');
      }
    });

    setChatLog((prev) => [
      ...prev,
      {
        id: `next-${Date.now()}`,
        userId: 'host',
        username: 'UP NEXT',
        text: `â­ï¸ Coming up next in this stream: "${item.title}" (R ${item.price.toLocaleString()})`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSystem: true,
        userColor: 'bg-amber-500 text-black',
      },
    ]);
    showToast(`Set "${item.title}" as Up Next under Stream Shop!`, 'queue_play_next');
  };

  // Showcase Next Item (uses seller's chosen Up Next item first!)
  const handleFeatureNextItem = () => {
    if (inventory.length === 0) return;
    if (nextUpItem) {
      const targetIdx = inventory.findIndex((i) => i.id === nextUpItem.id);
      if (targetIdx >= 0) {
        handleSelectSpecificItem(nextUpItem, targetIdx);
        return;
      }
    }
    const nextIdx = (featuredIndex + 1) % inventory.length;
    handleSelectSpecificItem(inventory[nextIdx], nextIdx);
  };

  // Select Specific Item from catalog to Showcase on Camera (buyers see Awaiting Next Item • Host Showcasing)
  const handleSelectSpecificItem = (item: InventoryItem, idx: number) => {
    const upcomingAfterThis = resolveNextItem(
      item.id,
      queuedNextItemId === item.id ? null : queuedNextItemId,
      soldItemIds
    );
    const nextPayload = toNextPayload(upcomingAfterThis);

    setFeaturedIndex(idx);
    setQueuedNextItemId(upcomingAfterThis ? upcomingAfterThis.id : null);
    setCurrentBid(item.price);
    setLeadingBidder(item.listingType === 'sell-only' ? 'Buy Now Direct' : 'Open for Bids');
    setIsSold(false);
    setIsBiddingOpen(false); // Showcase mode first! Host presents item while buyers await auction/sale start
    setAuctionTimer(60);
    setIsTimerRunning(false);
    setShowCatalogDrawer(false);

    liveSync.broadcast({
      type: 'FEATURED_LOT_CHANGED',
      payload: {
        streamId: activeChannel || DEFAULT_AGORA_CHANNEL,
        item,
        biddingOpen: false,
        nextItem: nextPayload,
      },
    });

    // Feature Item in Neon (starts in Showcase Mode + syncs next item)
    featureStreamItem(activeChannel || DEFAULT_AGORA_CHANNEL, {
      id: item.id,
      title: item.title,
      price: item.price,
      startingBid: item.startingBidZAR || item.price,
      imageUrl: item.imageUrl,
      description: item.description,
      listingType: item.listingType,
      timerSeconds: 60,
      condition: (item as any).condition || 'Mint Condition',
      biddingOpen: false,
      nextItem: nextPayload,
    }).then((res) => {
      if (!res.success && res.error) {
        showToast(res.error, 'error');
      }
    });

    const isSellOnly = item.listingType === 'sell-only';

    const announceMsg: ChatMessage = {
      id: `feat-${Date.now()}`,
      userId: 'host',
      username: 'HOST ANNOUNCEMENT',
      text: isSellOnly
        ? `âœ¨ Now showcasing fixed-price item: "${item.title}" (R ${item.price.toLocaleString()}). Host will open Buy Now once ready!`
        : `âœ¨ Now showcasing: "${item.title}" (Starting bid R ${item.price.toLocaleString()}). Host is presenting the item — auction starts when ready!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSystem: true,
      userColor: isSellOnly ? 'bg-emerald-600 text-white' : 'bg-purple-600 text-white',
    };
    setChatLog((prev) => [...prev, announceMsg]);
    showToast(
      isSellOnly
        ? `Showcasing: ${item.title}. Click "Open Buy Now" when ready.`
        : `Showcasing: ${item.title}. Click "Start Auction" when ready.`,
      'campaign'
    );
  };

  // Control Panel Action 2: "Mark as Sold" / Gavel Dropped
  const handleMarkAsSold = async () => {
    const isSellOnly = currentItem.listingType === 'sell-only';
    const hasRealBidder =
      Boolean(leadingBidder) &&
      leadingBidder !== 'Starting Bid' &&
      leadingBidder !== 'Open for Bids' &&
      leadingBidder !== 'Buy Now Direct' &&
      leadingBidder !== 'No bids yet';
    if (!isSellOnly && !hasRealBidder) {
      showToast('Wait for at least one live buyer bid before marking this auction lot as sold.', 'info');
      return;
    }
    const rawWinner = hasRealBidder ? leadingBidder : 'direct_buyer';
    const winningBuyerHandle = formatAtHandle(rawWinner.toLowerCase().replace(/\s+/g, '_'));
    const streamIdentifier = activeChannel || DEFAULT_AGORA_CHANNEL;
    const updatedSoldIds = soldItemIds.includes(currentItem.id)
      ? soldItemIds
      : [...soldItemIds, currentItem.id];
    const remainingNext = resolveNextItem(currentItem.id, queuedNextItemId, updatedSoldIds);
    const nextPayload = toNextPayload(remainingNext);

    // Mark as Sold in Neon
    const res = await markStreamItemSold({
      streamId: streamIdentifier,
      itemId: currentItem.id,
      itemTitle: currentItem.title,
      itemImageUrl: currentItem.imageUrl,
      winnerHandle: winningBuyerHandle,
      finalBidZAR: currentBid,
    });

    if (!res.success) {
      showToast(res.error || 'Could not mark item as sold right now.', 'error');
      return;
    }

    setSoldItemIds(updatedSoldIds);
    setQueuedNextItemId(remainingNext ? remainingNext.id : null);
    setIsSold(true);
    setIsBiddingOpen(false);
    setIsTimerRunning(false);

    const soldData = {
      itemId: currentItem.id,
      streamId: streamIdentifier,
      title: currentItem.title,
      price: currentBid,
      sellerName: sellerHandle,
      sellerHandle,
      imageUrl: currentItem.imageUrl,
      winnerName: winningBuyerHandle,
      isDigital: currentItem.type === 'Digital',
    };

    // Broadcast across tabs so buyer tab immediately gets Win notification
    liveSync.broadcast({
      type: 'GAVEL_DROPPED',
      payload: soldData,
    });

    // Notify app-level Buyer's "You Won" state flow
    if (onAuctionSold) {
      onAuctionSold(soldData);
    }

    const soldMsg: ChatMessage = {
      id: `sold-${Date.now()}`,
      userId: 'host',
      username: 'ORDER DISPATCH',
      text: isSellOnly
        ? `ðŸŽ‰ Sold via Instant Buy Now! ${currentItem.title} purchased for R ${currentBid.toLocaleString()}. Escrow checkout ready.`
        : `ðŸ”¨ GAVEL DROPPED — SOLD! Congratulations to ${winningBuyerHandle} for winning "${currentItem.title}" at R ${currentBid.toLocaleString()}!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSystem: true,
      isWin: true,
    };
    setChatLog((prev) => [...prev, soldMsg]);
    showToast(
      isSellOnly ? 'Item purchased via instant checkout!' : 'Gavel dropped — Item sold! Stream continues: feature next item when ready.',
      'gavel'
    );
  };

  const handleDirectEnd = async () => {
    cleanupStream();
    await endLiveStream(activeChannel || DEFAULT_AGORA_CHANNEL);
    agora.leave();
    onEndStream();
  };

  const handleEnd = () => {
    setShowRaidModal(true);
  };

  const handleTriggerCommunityBoost = () => {
    setCommunityBoostCount((prev) => prev + 1);
    setChatLog((prev) => [
      ...prev,
      {
        id: `boost-${Date.now()}`,
        userId: 'system-boost',
        username: 'COMMUNITY HYPE',
        text: `🚀 Host launched Community Boost! Stream visibility boosted on Discovery Feed.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSystem: true,
      },
    ]);
    showToast('🚀 Community Boost active! Feed visibility increased.', 'rocket_launch');
  };

  return (
    <div className="bg-black text-white h-full w-full flex flex-col font-sans relative overflow-hidden select-none">
      {/* Top Seller Bar (Minimized for mobile & tablet) */}
      <div className="absolute top-2.5 sm:top-3 left-2.5 sm:left-3 right-2.5 sm:right-3 z-30 flex items-center justify-between pointer-events-auto">
        <div className="flex items-center gap-1.5 bg-black/75 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 text-[11px] shadow-md">
          <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
          <span className="font-black uppercase tracking-wider text-white">LIVE</span>
          <span className="text-neutral-500">·</span>
          <span className="font-bold text-neutral-300">{viewerCount} Viewers</span>
          <button
            type="button"
            onClick={() => setShowTaxonomyModal(true)}
            className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider cursor-pointer transition-opacity hover:opacity-90"
            style={{
              backgroundColor: activeFormatMeta.badgeBg,
              color: activeFormatMeta.badgeText,
            }}
            title="Edit Stream Category, Sub-tags & Format"
          >
            <span>{activeFormatMeta.label}</span>
            <span className="opacity-70">· {activeTaxonomyCategory?.shortLabel || 'Setup'}</span>
          </button>
        </div>

        {/* Action Controls & End Stream */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Pre-Show Countdown Button */}
          <button
            onClick={() => setShowCountdownModal(true)}
            className="inline-flex items-center gap-1 bg-black/75 hover:bg-black/95 active:scale-95 backdrop-blur-md px-2.5 py-1 rounded-full text-white text-[11px] font-bold border border-white/20 cursor-pointer transition-all shadow-md"
            title="Custom Pre-Show Countdown"
          >
            <span className="material-symbols-outlined text-[13px] text-amber-400">timer</span>
            <span>{countdownRemaining !== null ? `${countdownRemaining}s` : 'Countdown'}</span>
          </button>

          {/* Community Boost Button */}
          <button
            onClick={handleTriggerCommunityBoost}
            className="inline-flex items-center gap-1 bg-neutral-900/80 hover:bg-neutral-800 active:scale-95 backdrop-blur-md px-2.5 py-1 rounded-full text-white text-[11px] font-bold border border-white/20 cursor-pointer transition-all shadow-md"
            title="Ask viewers to boost stream visibility"
          >
            <span>🚀 Boost ({communityBoostCount})</span>
          </button>

          {/* End Stream Button */}
          <button
            onClick={handleEnd}
            className="px-3 py-1 bg-red-600 hover:bg-[#0A0A0A] active:scale-95 text-white font-bold text-[11px] uppercase tracking-wider rounded-full shadow-md transition-all cursor-pointer flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[14px]">call_end</span>
            <span>End Show</span>
          </button>
        </div>
      </div>

      {/* Main Video Viewport (Agora Broadcaster Stream) */}
      <div className="relative flex-1 w-full h-full bg-[#0a0c10] flex items-center justify-center overflow-hidden">
        {/* Agora Video Player Mount */}
        <div id="local-video" className="w-full h-full object-cover"></div>

        {/* Fallback Camera Placeholder Feed when hardware camera is requested */}
        {!hasCameraTrack && (
          <img
            src={currentItem.imageUrl}
            alt="Seller Camera Feed"
            className="absolute inset-0 w-full h-full object-cover filter contrast-125 brightness-75 pointer-events-none"
          />
        )}

        {/* Pre-Stream Countdown Active Overlay */}
        {countdownRemaining !== null && (
          <div className="absolute top-14 inset-x-4 max-w-xs mx-auto z-20 bg-black/85 backdrop-blur-md border border-amber-500/50 rounded-2xl p-3 text-center shadow-2xl animate-pulse">
            <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider block">
              Pre-Show Countdown • Followers Notified
            </span>
            <div className="text-3xl font-black font-mono text-white mt-0.5">
              00:{countdownRemaining.toString().padStart(2, '0')}
            </div>
            <p className="text-[10px] text-neutral-300 mt-0.5">
              Live auction starting in {countdownRemaining}s
            </p>
          </div>
        )}

        {/* Interactive Camera Prompt if camera is not active or connecting */}
        {!hasCameraTrack && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/85 backdrop-blur-md p-6 text-center pointer-events-auto">
            {isConnecting ? (
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-full border-4 border-red-500/20 border-t-red-500 animate-spin mb-4" />
                <h3 className="text-base font-black text-white mb-1.5 tracking-tight">Requesting Device Permissions...</h3>
                <p className="text-xs text-neutral-300 max-w-sm">
                  Please tap &quot;Allow&quot; on your browser&apos;s camera and microphone permission prompt.
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center max-w-md">
                <div className="w-14 h-14 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center mb-3 animate-pulse shadow-lg">
                  <span className="material-symbols-outlined text-[28px]">videocam</span>
                </div>
                <h3 className="text-base font-black text-white mb-1 tracking-tight">
                  {cameraError ? 'Device Permission Needed' : 'Start Live Broadcast Stream'}
                </h3>
                <p className="text-xs text-neutral-300 max-w-sm mb-3 leading-relaxed">
                  {cameraError || 'Allow camera and microphone access to stream live video directly to your buyers.'}
                </p>

                {permissionInstructions && (
                  <div className="mb-3 p-2.5 bg-neutral-900 border border-amber-500/30 rounded-xl text-[11px] text-amber-300 max-w-sm text-left flex items-start gap-2">
                    <span className="material-symbols-outlined text-[15px] text-amber-400 shrink-0 mt-0.5">info</span>
                    <span>{permissionInstructions}</span>
                  </div>
                )}

                {compatibility?.isInIframe && (
                  <div className="w-full my-2.5 p-3 bg-red-950/80 border border-red-500/50 rounded-2xl text-center space-y-2">
                    <p className="text-[11px] text-red-200">
                      Mobile Safari &amp; Chrome block camera access inside the AI Studio preview.
                    </p>
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 px-3 bg-red-600 hover:bg-red-500 active:scale-95 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all flex items-center justify-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                      <span>Open in Mobile Browser (Real Camera Access)</span>
                    </a>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-center gap-2 w-full justify-center">
                  <button
                    onClick={() => handleLaunchBroadcast()}
                    className="w-full sm:w-auto px-5 py-2 bg-red-600 hover:bg-red-500 active:scale-95 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">videocam</span>
                    <span>{cameraError ? 'Retry Device Camera' : 'Turn On Live Camera'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Floating Broadcaster Controls (Switch Camera, Mic, Video Mute) */}
        <div className="absolute right-3 top-16 z-20 flex flex-col gap-2">
          {/* Flip / Switch Camera */}
          <button
            onClick={handleToggleCamera}
            className="w-9 h-9 rounded-full bg-black/70 backdrop-blur-md border border-white/20 text-white hover:bg-black/95 flex items-center justify-center cursor-pointer shadow-md active:scale-95 transition-all"
            title="Switch Front/Rear Camera"
          >
            <span className="material-symbols-outlined text-[18px]">flip_camera_ios</span>
          </button>

          {/* Mute / Unmute Microphone */}
          <button
            onClick={handleToggleMic}
            className={`w-9 h-9 rounded-full backdrop-blur-md border flex items-center justify-center cursor-pointer shadow-md active:scale-95 transition-all ${
              isAudioMutedState
                ? 'bg-red-600/90 border-red-500 text-white'
                : 'bg-black/70 border-white/20 text-white hover:bg-black/95'
            }`}
            title={isAudioMutedState ? 'Unmute Microphone' : 'Mute Microphone'}
          >
            <span className="material-symbols-outlined text-[18px]">
              {isAudioMutedState ? 'mic_off' : 'mic'}
            </span>
          </button>

          {/* Video Camera Toggle */}
          <button
            onClick={handleToggleVideo}
            className={`w-9 h-9 rounded-full backdrop-blur-md border flex items-center justify-center cursor-pointer shadow-md active:scale-95 transition-all ${
              isVideoMutedState
                ? 'bg-red-600/90 border-red-500 text-white'
                : 'bg-black/70 border-white/20 text-white hover:bg-black/95'
            }`}
            title={isVideoMutedState ? 'Turn Camera On' : 'Turn Camera Off'}
          >
            <span className="material-symbols-outlined text-[18px]">
              {isVideoMutedState ? 'videocam_off' : 'videocam'}
            </span>
          </button>

          {/* Agora Settings */}
          <button
            onClick={() => setIsAgoraModalOpen(true)}
            className="w-9 h-9 rounded-full bg-black/70 backdrop-blur-md border border-amber-400/40 text-amber-400 hover:text-white hover:bg-black/95 flex items-center justify-center cursor-pointer shadow-md active:scale-95 transition-all"
            title="Agora RTC Settings"
          >
            <span className="material-symbols-outlined text-[18px]">sensors</span>
          </button>
        </div>

        {/* Subtle Bottom Vignette */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />

        {/* Left Floating Live Chat (Clean & Translucent, doesn't obstruct seller) */}
        <div className="absolute left-2.5 bottom-48 sm:bottom-40 z-20 w-56 sm:w-64 max-h-36 overflow-y-auto space-y-1 pointer-events-auto scrollbar-none">
          {chatLog.slice(-5).map((c) => (
            <div
              key={c.id}
              className={`px-2 py-1.5 rounded-lg text-[11px] backdrop-blur-md shadow-sm ${
                c.isWin
                  ? 'bg-amber-500 text-black font-extrabold'
                  : c.isSystem
                  ? 'bg-[#8941FF]/80 text-white font-bold'
                  : 'bg-black/55 text-white border border-white/10'
              }`}
            >
              <div className="flex items-center justify-between text-[9px] text-neutral-400">
                <span className="font-bold">{c.username}</span>
                <span>{c.timestamp}</span>
              </div>
              <p className="leading-tight mt-0.5">{c.text}</p>
            </div>
          ))}
        </div>

        {/* STREAMLINED SELLER CONTROL OVERLAY (Compact, Proportional, Clear View) */}
        <div className="absolute bottom-2.5 sm:bottom-3 inset-x-2.5 sm:inset-x-4 max-w-md mx-auto z-30 pointer-events-auto">
          <div className="bg-neutral-900/90 backdrop-blur-xl text-white rounded-2xl p-2.5 sm:p-3 shadow-xl border border-neutral-700/80 space-y-2">
            
            {/* Top Row: Current Lot & Timer Status */}
            <div className="flex items-center justify-between text-[11px] pb-1.5 border-b border-neutral-800">
              <div className="flex items-center gap-1.5 font-bold">
                {isSold ? (
                  <span className="text-emerald-400 flex items-center gap-1 text-[11px]">
                    <span className="material-symbols-outlined text-[14px]">check_circle</span>
                    <span>SOLD ({formatAtHandle(leadingBidder)})</span>
                  </span>
                ) : !isBiddingOpen && currentItem.listingType === 'auction' ? (
                  <span className="text-sky-400 flex items-center gap-1 text-[11px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" />
                    <span>SHOWCASE MODE • PRESENTING ITEM</span>
                  </span>
                ) : (
                  <span className="text-red-400 flex items-center gap-1 text-[11px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                    <span>BIDDING ACTIVE • â±ï¸ {auctionTimer}s</span>
                  </span>
                )}
              </div>

              <button
                onClick={() => setShowCatalogDrawer(true)}
                className="text-neutral-400 hover:text-white flex items-center gap-1 text-[10px] font-bold cursor-pointer transition-colors"
                title="Browse full inventory"
              >
                <span className="material-symbols-outlined text-[13px]">inventory_2</span>
                <span>Catalog ({inventory.length})</span>
              </button>
            </div>

            {/* Middle Row: Item Mini View & Current Bid */}
            <div className="flex items-center justify-between gap-2.5 pb-1.5 border-b border-neutral-800">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src={currentItem.imageUrl}
                  alt={currentItem.title}
                  className="w-9 h-9 rounded-lg object-cover border border-neutral-700 shrink-0"
                />
                <div className="min-w-0">
                  <span className="text-[9px] font-black uppercase tracking-wider text-neutral-400 block">
                    LOT ({featuredIndex + 1}/{inventory.length})
                  </span>
                  <h3 className="text-xs font-black text-white truncate max-w-[150px] sm:max-w-[180px]">
                    {currentItem.title}
                  </h3>
                  <p className="text-[10px] text-neutral-400">
                    Leader: <strong className="text-white">@{leadingBidder}</strong>
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-[9px] uppercase font-bold text-neutral-400 block">
                  Current Bid
                </span>
                <span className="text-lg sm:text-xl font-black text-white font-mono">
                  R {currentBid.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Compact Up Next Row (Visible when seller has multiple items) */}
            {nextUpItem && (
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={nextUpItem.imageUrl}
                    alt={nextUpItem.title}
                    className="w-7 h-7 rounded-md object-cover border border-white/10 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-[9px] font-black uppercase tracking-wider text-amber-300 block leading-none">
                      Up Next (Visible in Stream Shop)
                    </span>
                    <p className="text-[11px] font-bold text-white truncate max-w-[155px] mt-0.5">
                      {nextUpItem.title} • R {nextUpItem.price.toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowCatalogDrawer(true)}
                    className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-neutral-200 cursor-pointer"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={handleFeatureNextItem}
                    className="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-[10px] font-black text-black cursor-pointer"
                  >
                    Showcase
                  </button>
                </div>
              </div>
            )}

            {/* Action Buttons: Responsive & Seller-Focused (NO +R50 BID) */}
            {isSold ? (
              /* State: Item Sold -> Stream continues! Allow host to showcase next queued item */
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleFeatureNextItem}
                  disabled={!nextUpItem && inventory.length <= 1}
                  className="py-2.5 px-3 bg-red-600 hover:bg-red-500 disabled:opacity-40 active:scale-95 text-white font-black text-[11px] uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-1"
                >
                  <span>{nextUpItem ? 'Showcase Next' : 'Next Lot'}</span>
                  <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                </button>
                <button
                  onClick={() => setShowCatalogDrawer(true)}
                  className="py-2.5 px-3 bg-white/10 hover:bg-white/20 active:scale-95 text-white font-black text-[11px] uppercase tracking-wider rounded-xl border border-white/20 transition-all cursor-pointer flex items-center justify-center gap-1"
                >
                  <span className="material-symbols-outlined text-[15px]">inventory_2</span>
                  <span>Pick Next</span>
                </button>
              </div>
            ) : !isBiddingOpen ? (
              /* State: Showcase Mode (Host presenting piece while buyers see Awaiting Next Item) */
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => handleStartBidding(60)}
                  className={`col-span-2 py-2.5 px-3 active:scale-95 text-white font-black text-[11px] uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    currentItem.listingType === 'sell-only'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : 'bg-red-600 hover:bg-red-500'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]">
                    {currentItem.listingType === 'sell-only' ? 'shopping_bag' : 'gavel'}
                  </span>
                  <span>
                    {currentItem.listingType === 'sell-only' ? 'Open Buy Now' : 'Start Auction (60s)'}
                  </span>
                </button>
                <button
                  onClick={handleFeatureNextItem}
                  className="py-2.5 px-2 bg-white hover:bg-neutral-200 active:scale-95 text-neutral-950 font-black text-[11px] uppercase tracking-wider rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]">skip_next</span>
                  <span>Next</span>
                </button>
              </div>
            ) : currentItem.listingType === 'sell-only' ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleFeatureNextItem}
                  className="py-2 px-3 bg-white hover:bg-neutral-200 active:scale-95 text-neutral-950 font-black text-[11px] uppercase tracking-wider rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]">skip_next</span>
                  <span>Showcase Next</span>
                </button>
                <button
                  onClick={handleMarkAsSold}
                  disabled={isSold}
                  className={`py-2 px-3 font-black text-[11px] uppercase tracking-wider rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    isSold ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">shopping_bag</span>
                  <span>{isSold ? 'Sold' : 'Mark Sold'}</span>
                </button>
              </div>
            ) : (
              /* State: Bidding Active -> Reset Timer, Gavel Sold (NO self-bid) */
              <div className="grid grid-cols-2 gap-2">
                {/* Reset Timer Button */}
                <button
                  onClick={() => setShowResetTimerModal(true)}
                  className="py-2.5 px-3 bg-amber-500/20 hover:bg-amber-500/30 active:scale-95 text-amber-300 border border-amber-500/40 font-black text-[11px] uppercase tracking-wider rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1"
                  title="Reset timer if not happy with price or need more time"
                >
                  <span className="material-symbols-outlined text-[15px] text-amber-400">history</span>
                  <span>Reset Timer</span>
                </button>

                {/* Mark as Sold / Gavel Dropped */}
                <button
                  onClick={handleMarkAsSold}
                  className="py-2.5 px-3 bg-[#8941FF] hover:bg-[#e04e18] active:scale-95 text-white font-black text-[11px] uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-1"
                >
                  <span className="material-symbols-outlined text-[15px]">gavel</span>
                  <span>Gavel Sold</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Pre-Show Countdown Modal */}
        {showCountdownModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            <div className="bg-neutral-900 border border-neutral-700 text-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px] text-amber-400">timer</span>
                  <h3 className="text-sm font-black uppercase tracking-wider">Pre-Show Countdown</h3>
                </div>
                <button
                  onClick={() => setShowCountdownModal(false)}
                  className="text-neutral-400 hover:text-white cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
              <p className="text-xs text-neutral-300 leading-relaxed">
                Set a custom countdown before your live show starts. A notification will be broadcasted to alert your shoppers!
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[10, 30, 60].map((s) => (
                  <button
                    key={s}
                    onClick={() => handleStartCountdown(s)}
                    className="py-2.5 px-3 bg-neutral-800 hover:bg-neutral-700 text-white font-mono text-xs font-bold rounded-xl border border-neutral-700 hover:border-amber-400 cursor-pointer transition-all"
                  >
                    {s}s Alert
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min="5"
                  max="600"
                  value={customCountdownInput}
                  onChange={(e) => setCustomCountdownInput(e.target.value)}
                  placeholder="Custom sec"
                  className="w-full px-3 py-2 bg-neutral-800 border border-neutral-700 rounded-xl text-xs font-mono font-bold text-white focus:outline-none focus:border-amber-400"
                />
                <button
                  onClick={() => {
                    const val = parseInt(customCountdownInput, 10);
                    if (val && val > 0) handleStartCountdown(val);
                  }}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase rounded-xl cursor-pointer shrink-0 transition-colors"
                >
                  Start
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Reset Timer Modal */}
      {showResetTimerModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn pointer-events-auto">
          <div className="bg-[#12141c] border border-amber-500/40 rounded-3xl p-5 w-full max-w-sm text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-amber-400">history</span>
                <h4 className="text-sm font-black uppercase">Reset Auction Timer</h4>
              </div>
              <button
                onClick={() => setShowResetTimerModal(false)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-neutral-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-neutral-300 leading-relaxed">
              Not happy with current bid of <strong className="text-white font-mono">R {currentBid.toLocaleString()}</strong>? Reset the clock so buyers can keep bidding:
            </p>

            <div className="space-y-2">
              <button
                onClick={() => handleResetTimer(60, 'Looking for fairer bids on this grail')}
                className="w-full py-2.5 px-3 bg-neutral-800 hover:bg-neutral-700 rounded-xl text-left text-xs font-bold flex items-center justify-between border border-white/10 cursor-pointer"
              >
                <span>ðŸ”„ Reset to 60 Seconds ("Price too low")</span>
                <span className="font-mono text-amber-400 font-bold">60s</span>
              </button>

              <button
                onClick={() => handleResetTimer(30, 'Final 30-second call for bids')}
                className="w-full py-2.5 px-3 bg-neutral-800 hover:bg-neutral-700 rounded-xl text-left text-xs font-bold flex items-center justify-between border border-white/10 cursor-pointer"
              >
                <span>âš¡ +30 Seconds Quick Extension</span>
                <span className="font-mono text-amber-400 font-bold">+30s</span>
              </button>

              <button
                onClick={() => handleResetTimer(90, 'Bidding war extension')}
                className="w-full py-2.5 px-3 bg-neutral-800 hover:bg-neutral-700 rounded-xl text-left text-xs font-bold flex items-center justify-between border border-white/10 cursor-pointer"
              >
                <span>🔥 90 Seconds ("Keep the bids coming")</span>
                <span className="font-mono text-amber-400 font-bold">90s</span>
              </button>

              <button
                onClick={() => handleResetTimer(120, '2-minute extension for high-value lot')}
                className="w-full py-2.5 px-3 bg-neutral-800 hover:bg-neutral-700 rounded-xl text-left text-xs font-bold flex items-center justify-between border border-white/10 cursor-pointer"
              >
                <span>ðŸ† 2-Minute Full Extension</span>
                <span className="font-mono text-amber-400 font-bold">120s</span>
              </button>
            </div>

            <button
              onClick={() => setShowResetTimerModal(false)}
              className="w-full py-2 bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Seller Catalog Picker Drawer */}
      {showCatalogDrawer && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-3 animate-fadeIn pointer-events-auto">
          <div className="bg-[#12141c] border border-white/20 rounded-3xl p-5 w-full max-w-md text-white shadow-2xl max-h-[80vh] flex flex-col space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div>
                <h4 className="text-sm font-black uppercase">Your Show Inventory</h4>
                <p className="text-[11px] text-neutral-400">
                  Set which item is <strong className="text-amber-300">Up Next</strong> in Stream Shop or <strong className="text-white">Showcase</strong> it on camera
                </p>
              </div>
              <button
                onClick={() => setShowCatalogDrawer(false)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-neutral-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="overflow-y-auto space-y-2 flex-1 pr-1">
              {inventory.length === 0 ? (
                <div className="p-6 text-center text-xs text-neutral-400">
                  No inventory items listed yet. Add items in Seller Studio to auction them live.
                </div>
              ) : (
                inventory.map((item, idx) => {
                  const isActiveLot = featuredIndex === idx;
                  const isNextLot = Boolean(nextUpItem && nextUpItem.id === item.id && !isActiveLot);
                  const isItemSold = soldItemIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className={`p-2.5 rounded-xl border flex items-center gap-3 transition-all ${
                        isActiveLot
                          ? 'border-red-500 bg-red-500/15'
                          : isNextLot
                          ? 'border-amber-500/50 bg-amber-500/10'
                          : 'border-white/10 bg-neutral-900'
                      }`}
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-12 h-12 rounded-lg object-cover border border-white/10 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h5 className="text-xs font-bold text-white truncate">{item.title}</h5>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="font-mono text-emerald-400 text-xs font-bold">
                            R {item.price.toLocaleString()}
                          </span>
                          <span className="text-[10px] text-neutral-400">
                            {item.listingType === 'sell-only' ? 'Buy Now' : 'Auction Lot'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isActiveLot ? (
                          <span className="px-2 py-1 bg-red-500 text-white text-[9px] font-black rounded-md uppercase">
                            {isSold ? 'Sold' : isBiddingOpen ? 'Live' : 'Showcasing'}
                          </span>
                        ) : isItemSold ? (
                          <span className="px-2 py-1 bg-neutral-800 text-neutral-400 text-[9px] font-black rounded-md uppercase">
                            Sold
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSetNextItem(item)}
                              className={`px-2 py-1 text-[10px] font-black rounded-lg uppercase cursor-pointer transition-colors ${
                                isNextLot
                                  ? 'bg-amber-500 text-black'
                                  : 'bg-white/10 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30'
                              }`}
                            >
                              {isNextLot ? 'Up Next ✓' : 'Set Next'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSelectSpecificItem(item, idx)}
                              className="px-2.5 py-1 bg-white hover:bg-neutral-200 text-black text-[10px] font-black rounded-lg uppercase cursor-pointer transition-colors"
                            >
                              Showcase
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* End Show Confirmation Modal */}
      {showRaidModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn pointer-events-auto">
          <div className="bg-[#12141c] border border-red-500/40 rounded-3xl p-5 w-full max-w-sm text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[22px] text-red-500">stop_circle</span>
                <div>
                  <h4 className="text-sm font-black uppercase">End Live Broadcast</h4>
                  <span className="text-[10px] text-neutral-400">
                    {viewerCount} active {viewerCount === 1 ? 'viewer' : 'viewers'} watching
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowRaidModal(false)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-neutral-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-neutral-300 leading-relaxed">
              Ending this broadcast will disconnect your live video feed and mark the stream offline for buyers.
            </p>

            <div className="pt-2 flex flex-col gap-2 border-t border-white/10">
              <button
                onClick={handleDirectEnd}
                className="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer transition-colors text-center"
              >
                End Live Show Now
              </button>
              <button
                onClick={() => setShowRaidModal(false)}
                className="w-full py-1.5 text-neutral-400 hover:text-white text-xs cursor-pointer text-center"
              >
                Cancel &amp; Continue Broadcasting
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stream Taxonomy & Format Setup Modal */}
      {showTaxonomyModal && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 pointer-events-auto"
          onClick={() => setShowTaxonomyModal(false)}
        >
          <div
            className="w-full max-w-xl max-h-[88dvh] rounded-3xl bg-[#0D0D12] border border-[#525252]/60 shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-white">Stream Category &amp; Format Setup</h3>
                <p className="text-[11px] text-white/55">
                  1 Primary Category · Up to 2 Sub-tags · Validated Format Tag
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTaxonomyModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <StreamSetupTaxonomyPicker
                primaryCategoryId={streamSetup.primaryCategoryId}
                subTagIds={streamSetup.subTagIds}
                format={streamSetup.format}
                onChange={(next) => {
                  setStreamSetup(next);
                  try {
                    sessionStorage.setItem('blaka_pending_stream_setup', JSON.stringify(next));
                  } catch {}
                }}
              />
            </div>
            <div className="px-5 py-3.5 border-t border-white/10 flex items-center justify-end gap-2 bg-[#08080B]">
              <button
                type="button"
                onClick={() => {
                  const res = validateStreamSetup(streamSetup);
                  if (!res.valid) {
                    showToast(res.errors[0], 'error');
                    return;
                  }
                  setShowTaxonomyModal(false);
                  showToast(
                    `Stream set to ${streamSetup.format} · ${getPrimaryCategoryById(streamSetup.primaryCategoryId)?.label}`,
                    'check_circle'
                  );
                }}
                className="px-5 py-2 rounded-xl bg-[#CCFF00] hover:bg-white text-[#000000] text-xs font-black cursor-pointer"
              >
                Apply Stream Setup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Agora Settings Modal */}
      <AgoraSettingsModal
        isOpen={isAgoraModalOpen}
        onClose={() => setIsAgoraModalOpen(false)}
        showToast={showToast}
      />
    </div>
  );
}

export { SellerLiveStream as SellerLiveRoom };
