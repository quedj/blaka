import AgoraRTC, { ICameraVideoTrack, IMicrophoneAudioTrack, ILocalVideoTrack, ILocalAudioTrack } from 'agora-rtc-sdk-ng';

export interface DevicePermissionReport {
  isSecureContext: boolean;
  hasMediaDevices: boolean;
  isInIframe: boolean;
  cameraState: 'granted' | 'prompt' | 'denied' | 'unknown';
  micState: 'granted' | 'prompt' | 'denied' | 'unknown';
  directAppUrl: string;
}

export type PermissionErrorType =
  | 'denied'
  | 'not-found'
  | 'busy'
  | 'iframe-restricted'
  | 'insecure'
  | 'unknown';

export interface RequestMediaResult {
  success: boolean;
  stream: MediaStream | null;
  videoTrack: ICameraVideoTrack | ILocalVideoTrack | null;
  audioTrack: IMicrophoneAudioTrack | ILocalAudioTrack | null;
  nativeMediaStream: MediaStream | null;
  error: string | null;
  errorType: PermissionErrorType | null;
  instructions: string | null;
}

/**
 * Checks platform compatibility and permission status across browsers (Chrome, iOS Safari, Android Webview, iFrames)
 */
export async function checkDeviceCompatibility(): Promise<DevicePermissionReport> {
  const isSecureContext = window.isSecureContext || window.location.protocol === 'https:' || window.location.hostname === 'localhost';
  const hasMediaDevices = !!(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
  const isInIframe = (() => {
    try {
      return window.self !== window.top;
    } catch (e) {
      return true;
    }
  })();

  let cameraState: 'granted' | 'prompt' | 'denied' | 'unknown' = 'unknown';
  let micState: 'granted' | 'prompt' | 'denied' | 'unknown' = 'unknown';

  if (navigator.permissions && typeof navigator.permissions.query === 'function') {
    try {
      const camStatus = await navigator.permissions.query({ name: 'camera' as any });
      cameraState = (camStatus.state as any) || 'unknown';
    } catch (e) {}

    try {
      const micStatus = await navigator.permissions.query({ name: 'microphone' as any });
      micState = (micStatus.state as any) || 'unknown';
    } catch (e) {}
  }

  const directAppUrl = window.location.href;

  return {
    isSecureContext,
    hasMediaDevices,
    isInIframe,
    cameraState,
    micState,
    directAppUrl,
  };
}

/**
 * Universal Native Device Permission Prompt
 * Requests camera and microphone with progressive multi-stage fallbacks
 */
export async function requestUniversalDevicePermissions(
  facingMode: 'user' | 'environment' = 'user'
): Promise<RequestMediaResult> {
  // Check Secure Context
  if (!window.isSecureContext && window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
    return {
      success: false,
      stream: null,
      videoTrack: null,
      audioTrack: null,
      nativeMediaStream: null,
      error: 'Camera and microphone require a secure HTTPS connection.',
      errorType: 'insecure',
      instructions: 'Please load the application over HTTPS.',
    };
  }

  const isInIframe = (() => {
    try {
      return window.self !== window.top;
    } catch (e) {
      return true;
    }
  })();

  let lastError: any = null;

  // PRIORITY 1: Direct Agora Web SDK Camera Track Creation with mobile facingMode
  try {
    const videoTrack = await AgoraRTC.createCameraVideoTrack({
      facingMode,
      encoderConfig: '720p_1',
    });

    let audioTrack: IMicrophoneAudioTrack | null = null;
    try {
      audioTrack = await AgoraRTC.createMicrophoneAudioTrack({
        AEC: true,
        ANS: true,
      });
    } catch (micErr) {
      try {
        audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
      } catch (micErr2) {
        console.warn('[Permissions] Audio track unavailable, proceeding video-only:', micErr2);
      }
    }

    return {
      success: true,
      stream: null,
      videoTrack,
      audioTrack,
      nativeMediaStream: null,
      error: null,
      errorType: null,
      instructions: null,
    };
  } catch (agoraErr1: any) {
    lastError = agoraErr1;
    console.warn('[Permissions] Priority 1 Agora 720p track failed, trying relaxed config:', agoraErr1?.message || agoraErr1);
  }

  // PRIORITY 2: Relaxed Agora Camera Track (no rigid resolution constraints, handles mobile portrait sensors)
  try {
    const videoTrack = await AgoraRTC.createCameraVideoTrack({
      facingMode,
    });

    let audioTrack: IMicrophoneAudioTrack | null = null;
    try {
      audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
    } catch (e) {}

    return {
      success: true,
      stream: null,
      videoTrack,
      audioTrack,
      nativeMediaStream: null,
      error: null,
      errorType: null,
      instructions: null,
    };
  } catch (agoraErr2: any) {
    lastError = agoraErr2;
    console.warn('[Permissions] Priority 2 Relaxed Agora track failed, trying default camera:', agoraErr2?.message || agoraErr2);
  }

  // PRIORITY 3: Default Camera (in case facingMode string is unsupported on this mobile hardware)
  try {
    const videoTrack = await AgoraRTC.createCameraVideoTrack();
    let audioTrack: IMicrophoneAudioTrack | null = null;
    try {
      audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
    } catch (e) {}

    return {
      success: true,
      stream: null,
      videoTrack,
      audioTrack,
      nativeMediaStream: null,
      error: null,
      errorType: null,
      instructions: null,
    };
  } catch (agoraErr3: any) {
    lastError = agoraErr3;
    console.warn('[Permissions] Priority 3 Default Agora track failed:', agoraErr3?.message || agoraErr3);
  }

  // PRIORITY 4: Standard Browser getUserMedia -> Custom Track
  if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
    let nativeStream: MediaStream | null = null;
    try {
      nativeStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facingMode } },
        audio: true,
      });
    } catch (e1) {
      try {
        nativeStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      } catch (e2: any) {
        lastError = e2;
      }
    }

    if (nativeStream) {
      try {
        const vTrack = nativeStream.getVideoTracks()[0];
        const aTrack = nativeStream.getAudioTracks()[0];
        const agoraVideoTrack = vTrack ? AgoraRTC.createCustomVideoTrack({ mediaStreamTrack: vTrack }) : null;
        const agoraAudioTrack = aTrack ? AgoraRTC.createCustomAudioTrack({ mediaStreamTrack: aTrack }) : null;

        if (agoraVideoTrack) {
          return {
            success: true,
            stream: nativeStream,
            videoTrack: agoraVideoTrack,
            audioTrack: agoraAudioTrack,
            nativeMediaStream: nativeStream,
            error: null,
            errorType: null,
            instructions: null,
          };
        }
      } catch (customErr) {
        console.warn('[Permissions] Custom track wrapping exception:', customErr);
      }
    }
  }

  // DIAGNOSTIC EVALUATION
  const err = lastError;
  const errorName = err?.name || '';
  const errorMessage = (err?.message || String(err || '')).toLowerCase();

  let errorType: PermissionErrorType = 'unknown';
  let userFriendlyMsg = 'Camera and microphone access could not be established.';
  let instructions = 'Please check your device camera permissions.';

  if (
    isInIframe ||
    errorMessage.includes('permissions policy') ||
    errorMessage.includes('disallowed') ||
    (errorName === 'NotAllowedError' && isInIframe)
  ) {
    errorType = 'iframe-restricted';
    userFriendlyMsg = 'Mobile browser security prevents camera access inside the AI Studio preview.';
    instructions = 'Open in your mobile browser (Safari / Chrome) to stream live with your phone\'s real camera.';
  } else if (
    errorName === 'NotAllowedError' ||
    errorName === 'PermissionDeniedError' ||
    errorMessage.includes('denied') ||
    errorMessage.includes('permission')
  ) {
    errorType = 'denied';
    userFriendlyMsg = 'Camera and microphone access was denied by your mobile browser.';
    instructions = 'Tap the camera icon or site settings icon in your browser address bar to allow permissions, then retry.';
  } else if (
    errorName === 'NotFoundError' ||
    errorName === 'DevicesNotFoundError' ||
    errorMessage.includes('not found')
  ) {
    errorType = 'not-found';
    userFriendlyMsg = 'No camera or microphone hardware was detected on this device.';
    instructions = 'Ensure your device camera is enabled in system settings.';
  } else if (
    errorName === 'NotReadableError' ||
    errorName === 'TrackStartError' ||
    errorMessage.includes('in use')
  ) {
    errorType = 'busy';
    userFriendlyMsg = 'Camera is currently in use by another mobile app or browser tab.';
    instructions = 'Close other apps using the camera and reload this tab.';
  }

  return {
    success: false,
    stream: null,
    videoTrack: null,
    audioTrack: null,
    nativeMediaStream: null,
    error: userFriendlyMsg,
    errorType,
    instructions,
  };
}

/**
 * Creates a high-fidelity animated Canvas video stream for testing environments
 * (e.g. emulators, CI/headless, or devices with disabled physical cameras)
 */
export function createSyntheticTestStream(
  label: string = 'Shop4X Live Studio Camera (Test Mode)'
): {
  stream: MediaStream;
  videoTrack: ILocalVideoTrack;
  stop: () => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d')!;

  let frame = 0;
  let intervalId: any = null;

  const draw = () => {
    frame++;
    // Gradient background
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#0a0d14');
    grad.addColorStop(0.5, '#1e2433');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Glowing circle simulating subject
    const x = canvas.width / 2 + Math.sin(frame * 0.05) * 60;
    const y = canvas.height / 2 + Math.cos(frame * 0.05) * 40;
    const radGrad = ctx.createRadialGradient(x, y, 10, x, y, 180);
    radGrad.addColorStop(0, 'rgba(255, 30, 30, 0.85)');
    radGrad.addColorStop(0.5, 'rgba(255, 90, 31, 0.4)');
    radGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = radGrad;
    ctx.beginPath();
    ctx.arc(x, y, 180, 0, Math.PI * 2);
    ctx.fill();

    // Studio Overlays
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TEST CAMERA STREAM • LIVE 720p', canvas.width / 2, 120);

    ctx.font = '22px sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(label, canvas.width / 2, 170);

    // Live frame timestamp
    ctx.font = 'bold 24px monospace';
    ctx.fillStyle = '#10b981';
    ctx.fillText(`FRAME #${frame} • ${new Date().toLocaleTimeString()}`, canvas.width / 2, canvas.height - 100);

    // Bounding target
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.strokeRect(canvas.width / 2 - 200, canvas.height / 2 - 140, 400, 280);
  };

  intervalId = setInterval(draw, 1000 / 30);
  draw();

  const stream = canvas.captureStream(30);
  const mediaTrack = stream.getVideoTracks()[0];
  const videoTrack = AgoraRTC.createCustomVideoTrack({ mediaStreamTrack: mediaTrack });

  return {
    stream,
    videoTrack,
    stop: () => {
      clearInterval(intervalId);
      mediaTrack.stop();
      videoTrack.stop();
      videoTrack.close();
    },
  };
}
