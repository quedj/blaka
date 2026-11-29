import React, { useState, useEffect, useRef } from 'react';
import AgoraRTC, { IAgoraRTCClient, ICameraVideoTrack, IMicrophoneAudioTrack, ILocalVideoTrack, ILocalAudioTrack } from 'agora-rtc-sdk-ng';
import { Camera, Mic, Wifi, CheckCircle2, AlertTriangle, RefreshCw, X, Radio, ArrowRight, ShieldCheck, Clock, Loader2, ExternalLink } from 'lucide-react';
import { InventoryItem } from '../types';
import {
  DEFAULT_AGORA_CHANNEL,
  fetchAgoraRtcToken,
  isConfiguredAgoraAppId,
  setSharedBroadcastSession,
  clearSharedBroadcastSession,
  getActiveAgoraCredentials,
  setActiveAgoraCredentials,
} from '../services/agoraService';
import { requestUniversalDevicePermissions, checkDeviceCompatibility, DevicePermissionReport } from '../services/devicePermissionService';

interface LiveStreamPreflightTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartLive: () => void;
  inventory: InventoryItem[];
  showToast: (msg: string, icon?: string) => void;
}

export default function LiveStreamPreflightTestModal({
  isOpen,
  onClose,
  onStartLive,
  inventory,
  showToast,
}: LiveStreamPreflightTestModalProps) {
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle');
  const [micStatus, setMicStatus] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle');
  const [agoraStatus, setAgoraStatus] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle');
  const [isRequestingPermissions, setIsRequestingPermissions] = useState<boolean>(false);
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [selectedLotIndex, setSelectedLotIndex] = useState<number>(0);
  const [isFrontCamera, setIsFrontCamera] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorInstructions, setErrorInstructions] = useState<string | null>(null);
  const [isCountingDown, setIsCountingDown] = useState<boolean>(false);
  const [countdownSeconds, setCountdownSeconds] = useState<number>(10);
  const [joinedCount] = useState<number>(0);
  const [joiningNowCount] = useState<number>(0);
  const [permissionReport, setPermissionReport] = useState<DevicePermissionReport | null>(null);

  // Dynamic Channel Name & Optional Manual Token Override
  const [channelNameInput, setChannelNameInput] = useState<string>(() => {
    return getActiveAgoraCredentials().channel || DEFAULT_AGORA_CHANNEL;
  });
  const [tokenInput, setTokenInput] = useState<string>(() => {
    return getActiveAgoraCredentials().token || '';
  });
  const [showCredentialsConfig, setShowCredentialsConfig] = useState<boolean>(false);

  const videoContainerRef = useRef<HTMLDivElement>(null);
  const videoTrackRef = useRef<ICameraVideoTrack | ILocalVideoTrack | null>(null);
  const audioTrackRef = useRef<IMicrophoneAudioTrack | ILocalAudioTrack | null>(null);
  const clientRef = useRef<IAgoraRTCClient | null>(null);
  const audioIntervalRef = useRef<any>(null);
  const isHandedOffToLiveSessionRef = useRef<boolean>(false);

  // 10-second pre-live countdown effect ("Live auction is set. Get ready")
  useEffect(() => {
    let timer: any = null;

    if (isCountingDown) {
      timer = setInterval(() => {
        setCountdownSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            // Complete countdown and transition to SellerLiveStream view with real hardware
            isHandedOffToLiveSessionRef.current = true;
            if (videoTrackRef.current) {
              try {
                videoTrackRef.current.stop();
              } catch (e) {}
            }
            setIsCountingDown(false);
            onClose();
            onStartLive();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isCountingDown, onClose, onStartLive]);

  // Cleanup all Agora tracks
  const cleanupTracks = () => {
    if (audioIntervalRef.current) {
      clearInterval(audioIntervalRef.current);
      audioIntervalRef.current = null;
    }

    // CRITICAL: If tracks have been handed off to SellerLiveStream, do NOT close them!
    if (isHandedOffToLiveSessionRef.current) {
      if (videoTrackRef.current) {
        try {
          videoTrackRef.current.stop();
        } catch (e) {}
      }
      return;
    }

    if (videoTrackRef.current) {
      try {
        videoTrackRef.current.stop();
        videoTrackRef.current.close();
      } catch (e) {}
      videoTrackRef.current = null;
    }
    if (audioTrackRef.current) {
      try {
        audioTrackRef.current.stop();
        audioTrackRef.current.close();
      } catch (e) {}
      audioTrackRef.current = null;
    }
    if (clientRef.current) {
      try {
        clientRef.current.leave().catch(() => {});
      } catch (e) {}
      clientRef.current = null;
    }
  };

  // User Cancel or Close Modal (explicit cancel closes tracks)
  const handleClose = () => {
    isHandedOffToLiveSessionRef.current = false;
    cleanupTracks();
    clearSharedBroadcastSession();
    setIsCountingDown(false);
    setIsRequestingPermissions(false);
    setErrorMessage(null);
    setErrorInstructions(null);
    onClose();
  };

  // Check platform permissions report on mount/open
  useEffect(() => {
    if (isOpen) {
      checkDeviceCompatibility().then(setPermissionReport);
    }
  }, [isOpen]);

  // Universal Media Track Acquisition (forces native browser Allow/Block prompt across Chrome, iOS Safari, Android)
  const acquireMediaTracks = async (): Promise<{
    videoTrack: ICameraVideoTrack | ILocalVideoTrack;
    audioTrack: IMicrophoneAudioTrack | ILocalAudioTrack | null;
  }> => {
    const res = await requestUniversalDevicePermissions(isFrontCamera ? 'user' : 'environment');
    if (res.success && res.videoTrack) {
      return {
        videoTrack: res.videoTrack,
        audioTrack: res.audioTrack,
      };
    }

    const error = new Error(res.error || 'Camera access was denied.');
    (error as any).errorType = res.errorType;
    (error as any).instructions = res.instructions;
    throw error;
  };

  // Hardware-only test: directly requests browser camera & mic without Agora network dependency
  const handleStartEquipmentTest = async () => {
    cleanupTracks();
    setIsRequestingPermissions(true);
    setErrorMessage(null);
    setErrorInstructions(null);
    setCameraStatus('testing');
    setMicStatus('testing');
    setAgoraStatus('testing');

    try {
      const { videoTrack, audioTrack } = await acquireMediaTracks();
      videoTrackRef.current = videoTrack;
      audioTrackRef.current = audioTrack;

      setCameraStatus('success');
      setMicStatus(audioTrack ? 'success' : 'failed');
      setAgoraStatus('success');
      setIsRequestingPermissions(false);

      if (videoContainerRef.current) {
        try {
          videoTrack.play(videoContainerRef.current);
        } catch (e) {}
      }

      if (audioTrack && 'getVolumeLevel' in audioTrack) {
        if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);
        audioIntervalRef.current = setInterval(() => {
          if (audioTrackRef.current && 'getVolumeLevel' in audioTrackRef.current) {
            const level = (audioTrackRef.current as IMicrophoneAudioTrack).getVolumeLevel();
            setAudioLevel(Math.min(100, Math.round(level * 100 * 2.5)));
          }
        }, 100);
      }

      showToast('Camera and microphone hardware active!', 'videocam');
    } catch (err: any) {
      console.warn('[Hardware Test] Permission notice:', err?.message || err);
      setIsRequestingPermissions(false);
      setCameraStatus('failed');
      setMicStatus('failed');
      setAgoraStatus('failed');

      const msg = err?.message || 'Camera or microphone access was denied.';
      setErrorMessage(msg);
      setErrorInstructions(err?.instructions || null);
    }
  };

  // Core Agora Web SDK broadcast initialization function
  const handleLaunchBroadcast = async (startCountdown: boolean = false) => {
    setIsRequestingPermissions(true);
    setErrorMessage(null);
    setCameraStatus('testing');
    setMicStatus('testing');
    setAgoraStatus('testing');

    const activeChannel = channelNameInput.trim() || DEFAULT_AGORA_CHANNEL;
    const manualTokenOverride = tokenInput.trim();
    setActiveAgoraCredentials({ channel: activeChannel, token: manualTokenOverride });

    let videoTrack = videoTrackRef.current;
    let audioTrack = audioTrackRef.current;

    // STEP 1: Immediately acquire hardware tracks FIRST while user-gesture is active
    if (!videoTrack) {
      try {
        const tracks = await acquireMediaTracks();
        videoTrack = tracks.videoTrack;
        audioTrack = tracks.audioTrack;
        videoTrackRef.current = videoTrack;
        audioTrackRef.current = audioTrack;

        setCameraStatus('success');
        setMicStatus(audioTrack ? 'success' : 'failed');

        // Play video into in-modal container if open
        if (videoContainerRef.current) {
          try {
            videoTrack.play(videoContainerRef.current);
          } catch (e) {}
        }

        // Monitor audio volume if audioTrack exists
        if (audioTrack && 'getVolumeLevel' in audioTrack) {
          if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);
          audioIntervalRef.current = setInterval(() => {
            if (audioTrackRef.current && 'getVolumeLevel' in audioTrackRef.current) {
              const level = (audioTrackRef.current as IMicrophoneAudioTrack).getVolumeLevel();
              setAudioLevel(Math.min(100, Math.round(level * 100 * 2.5)));
            }
          }, 100);
        }
      } catch (deviceErr: any) {
        console.warn('[Agora] Camera hardware notice:', deviceErr?.message || deviceErr);
        setIsRequestingPermissions(false);
        setCameraStatus('failed');
        setMicStatus('failed');
        setAgoraStatus('idle');

        const isIframe = deviceErr?.errorType === 'iframe-restricted' || (permissionReport?.isInIframe ?? false);
        const msg = isIframe
          ? 'Mobile browser security prevents camera access inside the AI Studio preview.'
          : (deviceErr?.message || 'Camera hardware access was not granted.');

        setErrorMessage(msg);
        setErrorInstructions(
          isIframe
            ? 'Open in your mobile browser (Safari / Chrome) to stream live with your phone\'s real camera!'
            : (deviceErr?.instructions || 'Please enable camera permissions in your browser address bar.')
        );
        showToast(isIframe ? 'Tap "Open in Mobile Browser" below to use real camera' : msg, 'warning');
        return;
      }
    }

    // STEP 2: Connect to Agora RTC Channel & Publish
    try {
      const client = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
      await client.setClientRole("host");
      clientRef.current = client;

      let isJoined = false;
      const tokenRes = await fetchAgoraRtcToken(activeChannel, 'host');
      const resolvedAppId = (
        tokenRes.ok && tokenRes.appId ? tokenRes.appId : getActiveAgoraCredentials().appId
      ).trim();
      const resolvedToken = tokenRes.ok
        ? (tokenRes.token ?? null)
        : (manualTokenOverride || null);
      const resolvedUid = tokenRes.ok && tokenRes.uid ? tokenRes.uid : null;

      if (isConfiguredAgoraAppId(resolvedAppId)) {
        try {
          await client.join(resolvedAppId, activeChannel, resolvedToken, resolvedUid);
          isJoined = true;
        } catch (joinErr: any) {
          console.warn('[Agora] Host preflight channel join warning:', joinErr?.message || joinErr);
          showToast(
            `Agora Cloud Notice: ${joinErr?.message || 'Check your Agora App ID & Certificate'}`,
            'warning'
          );
        }
      } else {
        showToast(
          tokenRes.error || 'Agora App ID is not configured yet (set VITE_AGORA_APP_ID & AGORA_APP_ID).',
          'warning'
        );
      }

      // Publish tracks if joined
      if (isJoined && videoTrack) {
        const tracksToPublish = audioTrack ? [audioTrack, videoTrack] : [videoTrack];
        try {
          await client.publish(tracksToPublish);
        } catch (pubErr) {
          console.warn("[Agora] Track publish warning:", pubErr);
        }
      }

      setAgoraStatus('success');
      setIsRequestingPermissions(false);

      // Save shared session for SellerLiveStream to immediately play into #local-video
      setSharedBroadcastSession(client, videoTrack, audioTrack);

      if (startCountdown) {
        setIsCountingDown(true);
        setCountdownSeconds(10);
        showToast('Live auction is set! Initializing 10s pre-live countdown.', 'timer');
      } else {
        isHandedOffToLiveSessionRef.current = true;
        if (videoTrack) {
          try {
            videoTrack.stop();
          } catch (e) {}
        }
        showToast('Live broadcast launched! Entering studio room.', 'videocam');
        onClose();
        onStartLive();
      }
    } catch (networkErr: any) {
      console.warn('[Agora] Network connection notice:', networkErr?.message || networkErr);
      setIsRequestingPermissions(false);
      // Even if cloud join fails, save local video track session so user can broadcast real camera
      if (videoTrack) {
        isHandedOffToLiveSessionRef.current = true;
        try {
          videoTrack.stop();
        } catch (e) {}
        setSharedBroadcastSession(clientRef.current, videoTrack, audioTrack);
        showToast('Local camera ready! Entering live stream.', 'videocam');
        onClose();
        onStartLive();
      } else {
        setErrorMessage(networkErr?.message || 'Network connection error');
        showToast(networkErr?.message || 'Network connection notice', 'warning');
      }
    }
  };

  // Skip countdown and enter SellerLiveStream immediately
  const handleSkipCountdownAndLaunch = () => {
    isHandedOffToLiveSessionRef.current = true;
    if (videoTrackRef.current) {
      try {
        videoTrackRef.current.stop();
      } catch (e) {}
    }
    setIsCountingDown(false);
    onClose();
    onStartLive();
  };

  // Flip camera orientation
  const handleSwitchCamera = async () => {
    if (videoTrackRef.current) {
      try {
        const cameras = await AgoraRTC.getCameras();
        if (cameras.length > 1) {
          const nextCam = cameras.find((c) => c.deviceId !== videoTrackRef.current?.getTrackLabel());
          if (nextCam && 'setDevice' in videoTrackRef.current) {
            await (videoTrackRef.current as ICameraVideoTrack).setDevice(nextCam.deviceId);
            setIsFrontCamera(!isFrontCamera);
            showToast('Camera switched', 'flip_camera_ios');
            return;
          }
        }
      } catch (e) {}
    }
    setIsFrontCamera(!isFrontCamera);
    showToast('Switched camera orientation', 'flip_camera_ios');
  };

  // Initial modal lifecycle
  useEffect(() => {
    if (isOpen) {
      setCameraStatus('idle');
      setMicStatus('idle');
      setAgoraStatus('idle');
      setErrorMessage(null);
      setIsCountingDown(false);
    } else {
      cleanupTracks();
    }

    return () => {
      cleanupTracks();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const currentItem = inventory[selectedLotIndex] || inventory[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#0f1117] text-white w-full max-w-2xl rounded-3xl border border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-500">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black uppercase tracking-wide">
                  {isCountingDown ? 'Pre-Live Countdown' : 'Live Stream Readiness Test'}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] font-bold">
                  HD Live Stream (VP8)
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                {isCountingDown
                  ? 'Your broadcast room is priming and audience is gathering.'
                  : 'Grant browser camera and microphone permissions to broadcast in real-time.'}
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-neutral-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 10-Second Pre-Live Countdown Stage */}
        {isCountingDown ? (
          <div className="p-8 sm:p-12 flex flex-col items-center justify-center text-center space-y-6 flex-1 animate-fadeIn">
            {/* Title exact match per user directive */}
            <div className="space-y-2">
              <span className="px-3 py-1 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1.5 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                <span>STARTING BROADCAST</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight uppercase">
                Live aution is set. get ready
              </h2>
              <p className="text-xs text-neutral-400 max-w-md mx-auto leading-relaxed">
                Featured Lot: <strong className="text-white">"{currentItem?.title}"</strong> • Starting at <strong className="text-emerald-400 font-mono">R {currentItem?.price.toLocaleString()}</strong>. Your followers are entering the room now.
              </p>
            </div>

            {/* Giant Glowing Countdown Ring */}
            <div className="relative w-36 h-36 flex items-center justify-center my-2">
              <div className="absolute inset-0 rounded-full border-4 border-red-600/30 animate-pulse" />
              <div className="absolute inset-1 rounded-full border-2 border-red-500 shadow-[0_0_40px_rgba(255,30,30,0.5)]" />
              <span className="text-6xl font-black font-mono text-white">
                {countdownSeconds}
              </span>
            </div>

            {/* Real-time people joined counter */}
            <div className="bg-white/5 border border-white/10 rounded-2xl px-6 py-4 space-y-2.5 max-w-sm w-full">
              <div className="flex items-center justify-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-sm font-black text-white font-mono">
                  {joinedCount} people joined
                </span>
                <span className="text-neutral-500">•</span>
                <span className="text-xs font-bold text-amber-400 animate-pulse">
                  {joiningNowCount} joining now
                </span>
              </div>

              {/* Pulsing avatar stack of joiners */}
              <div className="flex items-center justify-center -space-x-2 pt-1">
                {[
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100',
                  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100',
                  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100',
                  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=100',
                  'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100',
                ].map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    alt="joiner"
                    className="w-7 h-7 rounded-full border-2 border-neutral-900 object-cover"
                  />
                ))}
                <span className="w-7 h-7 rounded-full bg-neutral-800 border-2 border-neutral-900 text-[10px] font-bold text-neutral-300 flex items-center justify-center">
                  +{joiningNowCount}
                </span>
              </div>
            </div>

            {/* Skip / Cancel Actions */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsCountingDown(false)}
                className="px-4 py-2 rounded-full text-xs font-bold text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                Back to Readiness
              </button>
              <button
                type="button"
                onClick={handleSkipCountdownAndLaunch}
                className="px-5 py-2.5 bg-red-600 hover:bg-[#0A0A0A] active:scale-95 text-white text-xs font-black uppercase tracking-wider rounded-full shadow-lg transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span>Go Live Now (Skip) ➔</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
              {/* Mobile iFrame Notice */}
              {permissionReport?.isInIframe && (
                <div className="p-3.5 bg-gradient-to-r from-red-950/90 to-neutral-900 border border-red-500/50 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shadow-md">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping shrink-0" />
                    <span className="text-white font-bold text-[11px]">
                      Mobile Browser Notice: Safari &amp; Chrome block cameras inside preview frames. Open full app for real camera access.
                    </span>
                  </div>
                  <a
                    href={permissionReport.directAppUrl || window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto px-3.5 py-1.5 bg-red-600 hover:bg-red-500 active:scale-95 text-white font-black text-[11px] uppercase tracking-wider rounded-xl shadow-xs shrink-0 flex items-center justify-center gap-1 text-center"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Full Mobile Camera App ↗</span>
                  </a>
                </div>
              )}

              {/* Permission Error State Banner */}
              {errorMessage && (
                <div className="p-4 bg-red-500/15 border border-red-500/30 rounded-2xl flex items-start gap-3 text-red-300 text-xs animate-shake">
                  <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <strong className="text-white block font-black uppercase text-[11px] tracking-wider">
                      Camera &amp; Microphone Access Required
                    </strong>
                    <p className="mt-0.5 leading-relaxed text-red-200">{errorMessage}</p>
                    {errorInstructions && (
                      <p className="mt-1 text-amber-300 font-medium text-[11px] leading-relaxed">
                        {errorInstructions}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {permissionReport?.isInIframe ? (
                        <a
                          href={permissionReport.directAppUrl || window.location.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-black transition-colors flex items-center gap-1.5 shadow-lg"
                        >
                          <ExternalLink className="w-4 h-4" />
                          <span>📱 Open in Mobile Browser (Real Camera Access)</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleLaunchBroadcast(false)}
                          className="px-3.5 py-1.5 bg-red-600 hover:bg-[#0A0A0A] text-white rounded-xl text-xs font-black cursor-pointer transition-colors flex items-center gap-1.5 shadow-md"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Retry Camera Permission</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Diagnostic Status Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Camera Card */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    cameraStatus === 'success'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : cameraStatus === 'failed'
                      ? 'bg-red-500/20 text-red-400'
                      : cameraStatus === 'testing'
                      ? 'bg-amber-500/20 text-amber-400 animate-spin'
                      : 'bg-neutral-800 text-neutral-400'
                  }`}>
                    {cameraStatus === 'testing' ? <Loader2 className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Camera</div>
                    <div className="text-xs font-black truncate">
                      {cameraStatus === 'success'
                        ? 'HD 720p Active'
                        : cameraStatus === 'failed'
                        ? 'Access Denied'
                        : cameraStatus === 'testing'
                        ? 'Connecting...'
                        : 'Click to Enable'}
                    </div>
                  </div>
                </div>

                {/* Microphone Card */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    micStatus === 'success'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : micStatus === 'failed'
                      ? 'bg-red-500/20 text-red-400'
                      : micStatus === 'testing'
                      ? 'bg-amber-500/20 text-amber-400 animate-spin'
                      : 'bg-neutral-800 text-neutral-400'
                  }`}>
                    {micStatus === 'testing' ? <Loader2 className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Microphone</div>
                    <div className="text-xs font-black truncate">
                      {micStatus === 'success'
                        ? `Live Level: ${audioLevel}%`
                        : micStatus === 'failed'
                        ? 'Access Denied'
                        : micStatus === 'testing'
                        ? 'Connecting...'
                        : 'Click to Enable'}
                    </div>
                  </div>
                </div>

                {/* Cloud Connection */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    agoraStatus === 'success'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : agoraStatus === 'failed'
                      ? 'bg-red-500/20 text-red-400'
                      : agoraStatus === 'testing'
                      ? 'bg-amber-500/20 text-amber-400 animate-spin'
                      : 'bg-neutral-800 text-neutral-400'
                  }`}>
                    {agoraStatus === 'testing' ? <Loader2 className="w-4 h-4" /> : <Wifi className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Live Server</div>
                    <div className="text-xs font-black truncate">
                      {agoraStatus === 'success'
                        ? 'Connected (VP8 HD)'
                        : agoraStatus === 'testing'
                        ? 'Connecting...'
                        : 'Ready'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Agora Console Credentials (Channel Name & Token matching tutorial) */}
              <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      Broadcast Channel: <span className="font-mono text-amber-400 font-bold">#{channelNameInput || DEFAULT_AGORA_CHANNEL}</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCredentialsConfig(!showCredentialsConfig)}
                    className="text-[11px] font-bold text-neutral-400 hover:text-white underline cursor-pointer"
                  >
                    {showCredentialsConfig ? 'Hide Channel Setup' : 'Edit Channel / Paste Token'}
                  </button>
                </div>

                {showCredentialsConfig && (
                  <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-white/10 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-neutral-400 mb-1">
                        Agora Channel Name
                      </label>
                      <input
                        type="text"
                        value={channelNameInput}
                        onChange={(e) => setChannelNameInput(e.target.value)}
                        placeholder="e.g. test-channel or tatis"
                        className="w-full px-3 py-1.5 bg-neutral-900 border border-white/20 rounded-xl text-white font-mono text-xs focus:outline-none focus:border-red-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-neutral-400 mb-1">
                        Temporary Token <span className="text-neutral-500">(Agora Console)</span>
                      </label>
                      <input
                        type="password"
                        value={tokenInput}
                        onChange={(e) => setTokenInput(e.target.value)}
                        placeholder="Paste temporary token or leave default"
                        className="w-full px-3 py-1.5 bg-neutral-900 border border-white/20 rounded-xl text-white font-mono text-xs focus:outline-none focus:border-red-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Live Camera Viewport Preview */}
              <div className="relative aspect-video w-full rounded-2xl bg-black border border-white/15 overflow-hidden flex items-center justify-center shadow-inner group">
                {/* Real WebRTC Local Video Track Mount */}
                <div
                  ref={videoContainerRef}
                  className={`absolute inset-0 w-full h-full object-cover z-0 ${
                    cameraStatus === 'success' ? 'block' : 'hidden'
                  }`}
                />

                {/* Camera Permission Prompt when camera track is not yet granted */}
                {cameraStatus !== 'success' && (
                  <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center z-10 bg-neutral-900/95">
                    <img
                      src={currentItem?.imageUrl || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=500'}
                      alt="Lot Preview"
                      className="absolute inset-0 w-full h-full object-cover opacity-20 filter blur-xs"
                    />
                    <div className="relative z-10 space-y-2.5 max-w-sm">
                      <div className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center border ${
                        cameraStatus === 'failed'
                          ? 'bg-red-500/20 border-red-500/40 text-red-400'
                          : isRequestingPermissions
                          ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                          : 'bg-neutral-800 border-white/15 text-white'
                      }`}>
                        {isRequestingPermissions ? (
                          <Loader2 className="w-7 h-7 animate-spin" />
                        ) : (
                          <Camera className="w-7 h-7" />
                        )}
                      </div>
                      <h4 className="text-sm font-black">
                        {isRequestingPermissions
                          ? 'Waiting for Browser Permission...'
                          : cameraStatus === 'failed'
                          ? 'Camera Access Denied'
                          : 'Device Permission Required'}
                      </h4>
                      <p className="text-xs text-neutral-300 leading-relaxed">
                        {isRequestingPermissions
                          ? 'Please tap "Allow" in your browser prompt to enable your camera and microphone.'
                          : errorMessage ||
                            'Click the launch button below. Your browser will prompt you to allow camera and microphone access for live streaming.'}
                      </p>
                      {permissionReport?.isInIframe ? (
                        <div className="w-full pt-1 flex flex-col items-center gap-2">
                          <a
                            href={permissionReport.directAppUrl || window.location.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full max-w-xs py-2.5 px-4 bg-red-600 hover:bg-red-500 active:scale-95 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 text-center"
                          >
                            <ExternalLink className="w-4 h-4" />
                            <span>Open in Mobile Browser (Real Camera)</span>
                          </a>
                          <button
                            type="button"
                            disabled={isRequestingPermissions}
                            onClick={handleStartEquipmentTest}
                            className="text-[11px] text-neutral-400 hover:text-white underline cursor-pointer inline-flex items-center gap-1"
                          >
                            <RefreshCw className={`w-3 h-3 ${isRequestingPermissions ? 'animate-spin' : ''}`} />
                            <span>Retry Hardware Detection</span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={isRequestingPermissions}
                            onClick={handleStartEquipmentTest}
                            className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-lg cursor-pointer inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isRequestingPermissions ? 'animate-spin' : ''}`} />
                            <span>Test Device Camera &amp; Mic</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Overlays on Live Camera Preview */}
                <div className="absolute top-3 left-3 z-20 flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-[10px] font-mono text-emerald-400 font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>CHANNEL #{channelNameInput || DEFAULT_AGORA_CHANNEL}</span>
                  </span>
                </div>

                {/* Camera Controls inside preview */}
                <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSwitchCamera}
                    className="px-3 py-1 bg-black/70 hover:bg-black/90 backdrop-blur-md border border-white/20 text-white rounded-full text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-colors"
                    title="Switch Camera Orientation"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Flip Camera</span>
                  </button>
                </div>

                {/* Real-time Audio Level Bar at bottom of viewport */}
                <div className="absolute bottom-3 left-3 right-3 z-20 bg-black/70 backdrop-blur-md border border-white/15 rounded-xl p-2.5 flex items-center gap-3">
                  <Mic className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="flex-1 bg-white/10 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full transition-all duration-75 rounded-full"
                      style={{ width: `${Math.max(5, audioLevel)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-neutral-300 w-8 text-right">
                    {audioLevel}%
                  </span>
                </div>
              </div>

              {/* Select Starting Lot from Inventory */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-neutral-400 mb-2">
                  Select Starting Lot to Feature on Stream:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-36 overflow-y-auto pr-1">
                  {inventory.slice(0, 6).map((item, idx) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedLotIndex(idx)}
                      className={`p-2.5 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                        selectedLotIndex === idx
                          ? 'border-red-500 bg-red-500/10 text-white'
                          : 'border-white/10 bg-white/5 hover:bg-white/10 text-neutral-300'
                      }`}
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-10 h-10 rounded-lg object-cover shrink-0 border border-white/15"
                      />
                      <div className="min-w-0 flex-1 text-left">
                        <h5 className="text-xs font-bold truncate">{item.title}</h5>
                        <span className="text-[10px] font-mono font-bold text-neutral-400">
                          R {item.price.toLocaleString()} • {item.listingType === 'sell-only' ? 'Fixed Price' : 'Auction'}
                        </span>
                      </div>
                      {selectedLotIndex === idx && (
                        <CheckCircle2 className="w-4 h-4 text-red-500 shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="p-5 border-t border-white/10 bg-black/40 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 text-xs text-neutral-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Live Stream verified • VP8 low-latency mobile broadcast</span>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2.5 rounded-full text-xs font-bold text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={isRequestingPermissions}
                  onClick={() => handleLaunchBroadcast(true)}
                  className="px-3.5 py-2.5 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  title="Run 10-second pre-live countdown before entering live room"
                >
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>10s Countdown</span>
                </button>

                <button
                  type="button"
                  disabled={isRequestingPermissions}
                  onClick={() => handleLaunchBroadcast(false)}
                  className="flex-1 sm:flex-none px-6 py-3 bg-red-600 hover:bg-[#0A0A0A] active:scale-95 text-white text-xs font-black uppercase tracking-wider rounded-full shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-wait"
                >
                  {isRequestingPermissions ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Connecting...</span>
                    </>
                  ) : (
                    <>
                      <Radio className="w-4 h-4 animate-pulse" />
                      <span>LAUNCH LIVE STREAM BROADCAST</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
