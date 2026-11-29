/**
 * Shop4X Real-Time Cross-Tab / Multi-Client Synchronization Bus
 * Uses the Web BroadcastChannel API to synchronize live bids, gavel drops,
 * lot changes, and escrow releases across multiple open browser windows or tabs.
 */

export type LiveSyncEvent =
  | {
      type: 'BID_PLACED';
      payload: {
        lotId?: string;
        amount: number;
        bidder: string;
        timestamp: string;
      };
    }
  | {
      type: 'GAVEL_DROPPED';
      payload: {
        title: string;
        price: number;
        sellerName: string;
        imageUrl: string;
        winnerName: string;
      };
    }
  | {
      type: 'FEATURED_LOT_CHANGED';
      payload: {
        streamId?: string;
        item: any;
        biddingOpen?: boolean;
        nextItem?: any | null;
      };
    }
  | {
      type: 'NEXT_ITEM_QUEUED';
      payload: {
        streamId?: string;
        nextItem: any | null;
      };
    }
  | {
      type: 'BIDDING_OPENED';
      payload: {
        streamId?: string;
        lotId?: string;
        startingBid: number;
        timerSeconds: number;
        lotTitle: string;
        listingType?: 'sell-only' | 'auction';
      };
    }
  | {
      type: 'AUCTION_TIMER_RESET';
      payload: {
        lotId?: string;
        seconds: number;
        reason?: string;
      };
    }
  | {
      type: 'NEW_ITEM_LISTED';
      payload: {
        item: any;
      };
    }
  | {
      type: 'ESCROW_RELEASED';
      payload: {
        orderId: string;
        amount: number;
        sellerHandle: string;
      };
    }
  | {
      type: 'STREAM_STARTED';
      payload: {
        channel: string;
        seller: string;
        lotTitle: string;
      };
    }
  | {
      type: 'STREAM_VIDEO_FRAME';
      payload: {
        frameData: string;
        seller: string;
        lotTitle: string;
        price: number;
        timestamp: number;
      };
    }
  | {
      type: 'STREAM_ENDED';
      payload: {
        seller: string;
      };
    }
  | {
      type: 'SELLER_COUNTDOWN_ALERT';
      payload: {
        seller: string;
        title: string;
        secondsRemaining: number;
        message: string;
      };
    }
  | {
      type: 'DIRECT_MESSAGE_SENT';
      payload: {
        threadKey: string;
        senderHandle: string;
        recipientHandle: string;
        body: string;
        createdAt: string;
      };
    };

type SyncListener = (event: LiveSyncEvent) => void;

class LiveSyncBus {
  private channel: BroadcastChannel | null = null;
  private listeners: Set<SyncListener> = new Set();

  constructor() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        this.channel = new BroadcastChannel('shop4x_live_sync_v1');
        this.channel.onmessage = (msgEvent) => {
          if (msgEvent.data && msgEvent.data.type) {
            this.notifyListeners(msgEvent.data as LiveSyncEvent);
          }
        };
      } catch (err) {
        console.warn('BroadcastChannel not initialized:', err);
      }
    }
  }

  public broadcast(event: LiveSyncEvent) {
    // Notify local listeners in current tab
    this.notifyListeners(event);

    // Broadcast to other open tabs
    if (this.channel) {
      try {
        this.channel.postMessage(event);
      } catch (err) {
        console.warn('Broadcast error:', err);
      }
    }
  }

  public subscribe(listener: SyncListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(event: LiveSyncEvent) {
    this.listeners.forEach((listener) => {
      try {
        listener(event);
      } catch (err) {
        console.error('Error in live sync listener:', err);
      }
    });
  }
}

export const liveSync = new LiveSyncBus();
