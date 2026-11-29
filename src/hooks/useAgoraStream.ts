import { useState, useEffect } from 'react';
import { agoraManager, AgoraState } from '../services/agoraService';

export function useAgoraStream() {
  const [agoraState, setAgoraState] = useState<AgoraState>(agoraManager.getState());

  useEffect(() => {
    const unsubscribe = agoraManager.subscribe((state) => {
      setAgoraState(state);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  return {
    ...agoraState,
    startBroadcasting: (containerId: string, appId?: string, channel?: string, token?: string) =>
      agoraManager.startBroadcasting(containerId, appId, channel, token),
    joinAudience: (containerId: string, appId?: string, channel?: string, token?: string) =>
      agoraManager.joinAudience(containerId, appId, channel, token),
    toggleAudio: () => agoraManager.toggleAudio(),
    toggleVideo: () => agoraManager.toggleVideo(),
    switchCamera: (deviceId?: string) => agoraManager.switchCamera(deviceId),
    leave: () => agoraManager.leave(),
    saveConfig: (appId: string, channel: string, token?: string) =>
      agoraManager.saveConfig(appId, channel, token),
  };
}
