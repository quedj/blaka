import {
  CurrentUser,
  InventoryItem,
  ItemAnalyticsRecord,
  LiveStream,
  NextStreamItem,
  PlatformReview,
  PlatformUser,
  StorefrontConfig,
  TimedAuctionListing,
} from '../types';

export interface TableHealth {
  table: string;
  exists: boolean;
  rowCount: number;
  error?: string;
}

export interface StorageObjectInfo {
  name: string;
  url: string;
  size: number;
  updatedAt: string;
}

export interface CareerRoleRecord {
  id: string;
  title: string;
  department: string;
  location: string;
  employment_type: string;
  description?: string;
  summary?: string;
  apply_email?: string;
  apply_url?: string;
  is_active: boolean;
  sort_order?: number;
  created_at?: string;
}

export interface HelpFaqRecord {
  id: string;
  category?: string;
  category_id?: string;
  question: string;
  answer: string;
  sort_order: number;
  is_published?: boolean;
  is_active?: boolean;
  is_trending?: boolean;
  created_at?: string;
}

export interface PressArticleRecord {
  id: string;
  title: string;
  publication: string;
  published_date?: string;
  published_label?: string;
  summary?: string;
  excerpt?: string;
  article_url?: string;
  cover_image_url?: string;
  is_published?: boolean;
  is_active?: boolean;
  sort_order?: number;
  created_at?: string;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  subject?: string;
  topic?: string;
  category?: string;
  message: string;
  status: string;
  admin_notes?: string;
  created_at?: string;
}

let adminServerTokenMemory = '';

type TokenGetter = () => Promise<string | null>;
let clerkTokenGetter: TokenGetter | null = null;

export function setAuthTokenGetter(getter: TokenGetter | null) {
  clerkTokenGetter = getter;
}

export function setAdminServerToken(token: string) {
  adminServerTokenMemory = String(token || '').trim();
}

export function getAdminServerToken(): string {
  return adminServerTokenMemory;
}

export function hasAdminServerToken(): boolean {
  return Boolean(adminServerTokenMemory);
}

export function clearAdminServerToken() {
  adminServerTokenMemory = '';
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  const adminToken = getAdminServerToken();
  if (adminToken) {
    headers.Authorization = `Bearer ${adminToken}`;
    return headers;
  }
  if (clerkTokenGetter) {
    try {
      const token = await clerkTokenGetter();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // unauthenticated request
    }
  }
  return headers;
}

const RAW_API_BASE = String((import.meta as any).env?.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');

const API_BASE_URL = RAW_API_BASE
  ? /^https?:\/\//i.test(RAW_API_BASE)
    ? RAW_API_BASE
    : `https://${RAW_API_BASE}`
  : '';

export function resolveApiUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  const isCapacitorNative = Boolean(
    typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform?.()
  );
  // When running in a local desktop browser against Express + Vite, prefer same-origin /api.
  // Inside Capacitor Android (https://localhost), always call the configured remote API_BASE_URL.
  if (
    !isCapacitorNative &&
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    return url.startsWith('/') ? url : `/${url}`;
  }
  if (!API_BASE_URL) return url;
  return `${API_BASE_URL}${url.startsWith('/') ? url : `/${url}`}`;
}

async function apiFetch<T = any>(
  url: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: T & { ok?: boolean; error?: string } }> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 15000);
  try {
    const authHeaders = await getAuthHeaders();
    const res = await fetch(resolveApiUrl(url), {
      ...options,
      signal: options.signal || controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
        ...(options.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    return {
      ok: Boolean(res.ok && data?.ok !== false),
      status: res.status,
      data,
    };
  } catch (err: any) {
    const isTimeout = err?.name === 'AbortError';
    return {
      ok: false,
      status: 0,
      data: {
        ok: false,
        error: isTimeout
          ? 'Connection timed out — please check your internet and try again.'
          : err?.message || 'Unable to reach Blaka backend API.',
      } as T & { ok?: boolean; error?: string },
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

// =========================================================================
// HEALTH & STACK STATUS
// =========================================================================
export async function fetchApiHealth() {
  try {
    const { ok, data } = await apiFetch('/api/health', { method: 'GET' });
    return ok ? data : null;
  } catch {
    return null;
  }
}

// =========================================================================
// PROFILES & SELLER ONBOARDING
// =========================================================================
export async function fetchAuthoritativeProfile(): Promise<{
  ok: boolean;
  profile?: CurrentUser;
  error?: string;
}> {
  const { ok, data } = await apiFetch('/api/profile/me', { method: 'GET' });
  if (!ok) return { ok: false, error: data?.error || 'Could not load profile.' };
  return { ok: true, profile: data.profile as CurrentUser };
}

export async function fetchProfiles(): Promise<PlatformUser[]> {
  try {
    const { ok, data } = await apiFetch('/api/profiles', { method: 'GET' });
    return ok && Array.isArray(data.profiles) ? data.profiles : [];
  } catch {
    return [];
  }
}

export async function saveProfileUpdates(patch: Record<string, any>): Promise<{
  success: boolean;
  profile?: CurrentUser;
  error?: string;
}> {
  const { ok, data } = await apiFetch('/api/profile/update', {
    method: 'POST',
    body: JSON.stringify(patch),
  });
  if (!ok) return { success: false, error: data?.error || 'Profile update failed.' };
  return { success: true, profile: data.profile };
}

export async function completeBuyerOnboarding(
  payload:
    | string[]
    | {
        selectedCategories: string[];
        phone?: string;
        location?: string;
        preferredCourier?: string;
        acceptedRules?: boolean;
      }
): Promise<{
  success: boolean;
  profile?: CurrentUser;
  error?: string;
}> {
  const body = Array.isArray(payload) ? { selectedCategories: payload } : payload;
  const { ok, data } = await apiFetch('/api/profile/complete-buyer-onboarding', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  if (!ok) return { success: false, error: data?.error || 'Onboarding failed.' };
  return { success: true, profile: data.profile };
}

export async function submitSellerApplication(payload: Record<string, any>): Promise<{
  success: boolean;
  profile?: CurrentUser;
  error?: string;
}> {
  const { ok, data } = await apiFetch('/api/seller/apply', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!ok) return { success: false, error: data?.error || 'Application failed.' };
  return { success: true, profile: data.profile };
}

export async function completeSellerOnboarding(storefrontConfig?: StorefrontConfig | null): Promise<{
  success: boolean;
  profile?: CurrentUser;
  error?: string;
}> {
  const { ok, data } = await apiFetch('/api/seller/complete-onboarding', {
    method: 'POST',
    body: JSON.stringify({ storefrontConfig }),
  });
  if (!ok) return { success: false, error: data?.error || 'Activation failed.' };
  return { success: true, profile: data.profile };
}

export async function deleteOwnAccount(): Promise<{ success: boolean; error?: string }> {
  const { ok, data } = await apiFetch('/api/profile/me', { method: 'DELETE' });
  return ok ? { success: true } : { success: false, error: data?.error };
}

// =========================================================================
// INVENTORY CATALOG
// =========================================================================
export async function fetchInventory(sellerHandle?: string): Promise<InventoryItem[]> {
  try {
    const qs = sellerHandle ? `?sellerHandle=${encodeURIComponent(sellerHandle)}` : '';
    const { ok, data } = await apiFetch(`/api/inventory${qs}`, { method: 'GET' });
    return ok && Array.isArray(data.items) ? data.items : [];
  } catch {
    return [];
  }
}

export async function saveInventoryItem(
  item: Partial<InventoryItem> & { title: string }
): Promise<{ success: boolean; item?: InventoryItem; error?: string }> {
  const { ok, data } = await apiFetch('/api/inventory', {
    method: 'POST',
    body: JSON.stringify(item),
  });
  if (!ok) return { success: false, error: data?.error || 'Failed to save item.' };
  return { success: true, item: data.item };
}

export async function updateInventoryItem(
  id: string,
  patch: Partial<InventoryItem>
): Promise<{ success: boolean; item?: InventoryItem; error?: string }> {
  const { ok, data } = await apiFetch(`/api/inventory/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  if (!ok) return { success: false, error: data?.error || 'Failed to update item.' };
  return { success: true, item: data.item };
}

export async function deleteInventoryItem(id: string): Promise<{ success: boolean; error?: string }> {
  const { ok, data } = await apiFetch(`/api/inventory/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return ok ? { success: true } : { success: false, error: data?.error };
}

// =========================================================================
// LIVE STREAMS & ROOM CONTROLS
// =========================================================================
export async function fetchLiveStreams(): Promise<LiveStream[]> {
  try {
    const { ok, data } = await apiFetch('/api/streams', { method: 'GET' });
    return ok && Array.isArray(data.streams) ? data.streams : [];
  } catch {
    return [];
  }
}

export async function fetchLiveStreamById(streamId: string): Promise<LiveStream | null> {
  try {
    const { ok, data } = await apiFetch(`/api/streams/${encodeURIComponent(streamId)}`, {
      method: 'GET',
    });
    return ok ? (data.stream as LiveStream) : null;
  } catch {
    return null;
  }
}

export async function saveLiveStream(
  stream: Partial<LiveStream> & { title?: string }
): Promise<{ success: boolean; stream?: LiveStream; streamId?: string; error?: string }> {
  const { ok, data } = await apiFetch('/api/streams', {
    method: 'POST',
    body: JSON.stringify(stream),
  });
  if (!ok) return { success: false, error: data?.error || 'Failed to save stream.' };
  return { success: true, stream: data.stream, streamId: data.stream?.id };
}

export async function scheduleLiveStream(
  payload: Record<string, any>
): Promise<{ success: boolean; stream?: LiveStream; streamId?: string; error?: string }> {
  return saveLiveStream({
    ...payload,
    isLive: false,
  });
}

export async function startLiveStream(
  streamId: string,
  payload: Record<string, any> = {}
): Promise<{ success: boolean; stream?: LiveStream; error?: string }> {
  const { ok, data } = await apiFetch(
    `/api/streams/${encodeURIComponent(streamId)}/start`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return ok
    ? { success: true, stream: data.stream }
    : { success: false, error: data?.error };
}

export async function endLiveStream(streamId: string): Promise<{ success: boolean; error?: string }> {
  const { ok, data } = await apiFetch(`/api/streams/${encodeURIComponent(streamId)}/end`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return ok ? { success: true } : { success: false, error: data?.error };
}

export async function featureStreamItem(
  streamId: string,
  item: Record<string, any>
): Promise<{ success: boolean; stream?: LiveStream; error?: string }> {
  const { ok, data } = await apiFetch(
    `/api/streams/${encodeURIComponent(streamId)}/feature`,
    {
      method: 'POST',
      body: JSON.stringify({ item }),
    }
  );
  return ok
    ? { success: true, stream: data.stream }
    : { success: false, error: data?.error };
}

export async function setNextStreamItem(
  streamId: string,
  nextItem: NextStreamItem | null
): Promise<{ success: boolean; stream?: LiveStream; error?: string }> {
  const { ok, data } = await apiFetch(
    `/api/streams/${encodeURIComponent(streamId)}/next-item`,
    {
      method: 'POST',
      body: JSON.stringify({ nextItem }),
    }
  );
  return ok
    ? { success: true, stream: data.stream }
    : { success: false, error: data?.error };
}

export async function openStreamBidding(
  streamId: string,
  timerSeconds: number = 45,
  startingBid?: number
): Promise<{ success: boolean; stream?: LiveStream; error?: string }> {
  const { ok, data } = await apiFetch(
    `/api/streams/${encodeURIComponent(streamId)}/open-bidding`,
    {
      method: 'POST',
      body: JSON.stringify({ timerSeconds, startingBid }),
    }
  );
  return ok
    ? { success: true, stream: data.stream }
    : { success: false, error: data?.error };
}

export async function markStreamItemSold(params: {
  streamId: string;
  itemId?: string;
  itemTitle?: string;
  itemImageUrl?: string;
  winnerHandle?: string;
  finalBidZAR?: number;
}): Promise<{ success: boolean; error?: string }> {
  const { ok, data } = await apiFetch(
    `/api/streams/${encodeURIComponent(params.streamId)}/mark-sold`,
    {
      method: 'POST',
      body: JSON.stringify(params),
    }
  );
  return ok ? { success: true } : { success: false, error: data?.error };
}

// =========================================================================
// LIVE BIDS, TIMED AUCTIONS & STREAM CHATS
// =========================================================================
export async function fetchTimedAuctions(): Promise<TimedAuctionListing[]> {
  try {
    const { ok, data } = await apiFetch('/api/timed-auctions', { method: 'GET' });
    return ok && Array.isArray(data.auctions) ? data.auctions : [];
  } catch {
    return [];
  }
}

export async function placeBid(params: {
  streamId?: string;
  auctionId?: string;
  itemId?: string;
  bidderHandle: string;
  amountZar: number;
  bidType?: 'live' | 'pre-bid' | 'timed';
}): Promise<{
  success: boolean;
  currentBid?: number;
  highestBidder?: string;
  error?: string;
}> {
  const { ok, data } = await apiFetch('/api/bids', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  if (!ok) {
    return { success: false, error: data?.error || 'Could not place bid.' };
  }
  return {
    success: true,
    currentBid: data.currentBid,
    highestBidder: data.highestBidder,
  };
}

export async function fetchStreamChats(streamId: string): Promise<any[]> {
  try {
    const { ok, data } = await apiFetch(
      `/api/streams/${encodeURIComponent(streamId)}/chats`,
      { method: 'GET' }
    );
    return ok && Array.isArray(data.chats) ? data.chats : [];
  } catch {
    return [];
  }
}

export async function sendStreamChat(params: {
  streamId: string;
  userId?: string;
  username: string;
  text: string;
  isSystem?: boolean;
  isBid?: boolean;
  isWin?: boolean;
  bidAmount?: number;
}): Promise<{ success: boolean; chat?: any; error?: string }> {
  const { ok, data } = await apiFetch(
    `/api/streams/${encodeURIComponent(params.streamId)}/chats`,
    {
      method: 'POST',
      body: JSON.stringify(params),
    }
  );
  return ok ? { success: true, chat: data.chat } : { success: false, error: data?.error };
}

/**
 * Polls Neon-backed stream & chat state cleanly so BuyerLiveRoom and SellerLiveStream
 * stay synchronized in real time across devices via REST API polling.
 */
export function subscribeToStreamUpdates(
  streamId: string,
  callbacks: {
    onStreamUpdate?: (stream: LiveStream) => void;
    onNewChat?: (chat: any) => void;
  },
  intervalMs: number = 3500
): () => void {
  let active = true;
  const seenChatIds = new Set<string>();

  const poll = async () => {
    if (!active) return;
    try {
      const [stream, chats] = await Promise.all([
        callbacks.onStreamUpdate ? fetchLiveStreamById(streamId) : Promise.resolve(null),
        callbacks.onNewChat ? fetchStreamChats(streamId) : Promise.resolve([]),
      ]);
      if (!active) return;
      if (stream && callbacks.onStreamUpdate) {
        callbacks.onStreamUpdate(stream);
      }
      if (callbacks.onNewChat && Array.isArray(chats)) {
        for (const c of chats) {
          const cid = String(c.id || '');
          if (cid && !seenChatIds.has(cid)) {
            seenChatIds.add(cid);
            callbacks.onNewChat(c);
          }
        }
      }
    } catch {
      // silent retry on next tick
    }
  };

  const timer = setInterval(poll, intervalMs);
  return () => {
    active = false;
    clearInterval(timer);
  };
}

// =========================================================================
// ORDERS, ESCROW CHECKOUT & DIRECT MESSAGES
// =========================================================================
export async function completeEscrowCheckout(payload: Record<string, any>): Promise<{
  success: boolean;
  order?: any;
  orderNumber?: string;
  digitalDownloadUrl?: string;
  error?: string;
}> {
  const headers: Record<string, string> = {};
  if (payload?.idempotencyKey) {
    headers['Idempotency-Key'] = String(payload.idempotencyKey);
  }
  const { ok, data } = await apiFetch('/api/checkout/complete', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!ok) return { success: false, error: data?.error || 'Checkout failed.' };
  return {
    success: true,
    order: data.order,
    orderNumber: data.order?.order_number || data.orderNumber,
    digitalDownloadUrl: data.digitalDownloadUrl,
  };
}

// =========================================================================
// PAYSTACK ZAR PAYMENTS (DIRECT BLAKA ACCOUNT FOR DONATIONS & PAID STREAMS;
// ESCROW STRICTLY FOR ITEM PURCHASES) & MONDAY 00:00 AM SAST PAYOUTS
// =========================================================================
export interface PaystackRuntimeConfig {
  configured: boolean;
  mode: 'live' | 'test' | 'sandbox';
  currency: 'ZAR';
  publicKey: string;
  payoutSchedule: {
    dayOfWeek: 'Monday';
    timeSAST: string;
    cronUTC: string;
    nextPayoutISO: string;
    nextPayoutDisplay: string;
    countdownLabel: string;
  };
  paymentRules: {
    donation: 'DIRECT_WALLET';
    stream_ticket: 'DIRECT_WALLET';
    item_purchase: 'ESCROW';
  };
}

export interface BlakaWalletSummary {
  accountHandle: string;
  availableBalanceZAR: number;
  directEarningsZAR: number;
  directDonationsZAR: number;
  directTicketsZAR: number;
  releasedItemSalesZAR: number;
  escrowPendingZAR: number;
  paidOutTotalZAR: number;
  recentEntries: any[];
  payoutHistory: any[];
}

export async function fetchPaystackConfig(): Promise<PaystackRuntimeConfig | null> {
  try {
    const { ok, data } = await apiFetch('/api/paystack/config', { method: 'GET' });
    return ok ? (data as PaystackRuntimeConfig) : null;
  } catch {
    return null;
  }
}

export async function initializePaystackPayment(payload: {
  paymentType: 'donation' | 'stream_ticket' | 'item_purchase';
  amountZAR: number;
  recipientHandle: string;
  recipientName?: string;
  streamId?: string;
  itemId?: string;
  title?: string;
  note?: string;
  callbackUrl?: string;
  idempotencyKey?: string;
}): Promise<{
  ok: boolean;
  mode?: 'live' | 'test' | 'sandbox';
  reference?: string;
  authorizationUrl?: string;
  accessCode?: string;
  settlementMode?: 'DIRECT_WALLET' | 'ESCROW';
  amountZAR?: number;
  escrowFeeZAR?: number;
  netToRecipientZAR?: number;
  payoutSchedule?: string;
  error?: string;
}> {
  const headers: Record<string, string> = {};
  if (payload.idempotencyKey) headers['Idempotency-Key'] = payload.idempotencyKey;
  const { ok, data } = await apiFetch('/api/paystack/initialize', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!ok) return { ok: false, error: data?.error || 'Could not initialize Paystack payment.' };
  return { ok: true, ...data };
}

export async function verifyPaystackPayment(reference: string): Promise<{
  ok: boolean;
  mode?: 'live' | 'test' | 'sandbox';
  reference?: string;
  settlementMode?: 'DIRECT_WALLET' | 'ESCROW';
  paymentType?: 'donation' | 'stream_ticket' | 'item_purchase';
  amountZAR?: number;
  netToRecipientZAR?: number;
  directToBlakaAccount?: boolean;
  payoutSchedule?: string;
  walletCredit?: any;
  error?: string;
}> {
  const { ok, data } = await apiFetch('/api/paystack/verify', {
    method: 'POST',
    body: JSON.stringify({ reference }),
  });
  if (!ok) return { ok: false, error: data?.error || 'Could not verify Paystack payment.' };
  return { ok: true, ...data };
}

export async function fetchMyBlakaWallet(handle?: string): Promise<{
  wallet: BlakaWalletSummary | null;
  paystack: PaystackRuntimeConfig | null;
}> {
  try {
    const qs = handle ? `?handle=${encodeURIComponent(handle)}` : '';
    const { ok, data } = await apiFetch(`/api/wallet/me${qs}`, { method: 'GET' });
    if (!ok) return { wallet: null, paystack: null };
    return { wallet: data.wallet || null, paystack: data.paystack || null };
  } catch {
    return { wallet: null, paystack: null };
  }
}

export async function fetchAdminPayoutBatches(): Promise<{
  batches: any[];
  payoutSchedule?: PaystackRuntimeConfig['payoutSchedule'];
}> {
  try {
    const { ok, data } = await apiFetch('/api/payouts/batches', { method: 'GET' });
    if (!ok) return { batches: [] };
    return { batches: Array.isArray(data.batches) ? data.batches : [], payoutSchedule: data.payoutSchedule };
  } catch {
    return { batches: [] };
  }
}

export async function triggerAdminWeeklyPayouts(): Promise<{
  ok: boolean;
  processedCount?: number;
  totalPaidZAR?: number;
  batches?: any[];
  note?: string;
  error?: string;
}> {
  const { ok, data } = await apiFetch('/api/payouts/process-weekly', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  if (!ok) return { ok: false, error: data?.error || 'Failed to process Monday payout batch.' };
  return { ok: true, ...data };
}

export async function fetchOrders(filter?: {
  buyerHandle?: string;
  sellerHandle?: string;
}): Promise<any[]> {
  try {
    const qs = new URLSearchParams();
    if (filter?.buyerHandle) qs.set('buyerHandle', filter.buyerHandle);
    if (filter?.sellerHandle) qs.set('sellerHandle', filter.sellerHandle);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const { ok, data } = await apiFetch(`/api/orders${suffix}`, { method: 'GET' });
    return ok && Array.isArray(data.orders) ? data.orders : [];
  } catch {
    return [];
  }
}

export async function updateOrderStatus(
  orderNumber: string,
  status: string,
  trackingNumber?: string
): Promise<boolean> {
  const { ok } = await apiFetch('/api/orders/update-status', {
    method: 'POST',
    body: JSON.stringify({ orderNumber, status, trackingNumber }),
  });
  return ok;
}

export async function confirmOrderDelivery(orderNumber: string): Promise<boolean> {
  return updateOrderStatus(orderNumber, 'DELIVERED_RELEASED');
}

export async function requestDigitalDownload(orderNumber: string): Promise<{
  success: boolean;
  downloadUrl?: string;
  error?: string;
}> {
  const { ok, data } = await apiFetch('/api/orders/digital-download', {
    method: 'POST',
    body: JSON.stringify({ orderNumber }),
  });
  return ok
    ? { success: true, downloadUrl: data.downloadUrl }
    : { success: false, error: data?.error };
}

export async function fetchDirectMessages(params?: {
  threadKey?: string;
  handle?: string;
}): Promise<any[]> {
  try {
    const qs = new URLSearchParams();
    if (params?.threadKey) qs.set('threadKey', params.threadKey);
    if (params?.handle) qs.set('handle', params.handle);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const { ok, data } = await apiFetch(`/api/messages${suffix}`, { method: 'GET' });
    return ok && Array.isArray(data.messages) ? data.messages : [];
  } catch {
    return [];
  }
}

export async function sendDirectMessage(payload: {
  threadKey: string;
  senderHandle?: string;
  recipientHandle: string;
  lotTitle?: string;
  priceZar?: number;
  body: string;
}): Promise<{ ok: boolean; message?: any; error?: string }> {
  const { ok, data } = await apiFetch('/api/messages/send', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return ok ? { ok: true, message: data.message } : { ok: false, error: data?.error };
}

// =========================================================================
// STOREFRONTS, ITEM ANALYTICS & PLATFORM REVIEWS
// =========================================================================
export async function fetchPublicStorefrontConfig(identifier: string): Promise<{
  storefrontConfig: StorefrontConfig | null;
  seller?: {
    id: string;
    name: string;
    handle: string;
    bio?: string;
    avatarUrl?: string;
    bannerUrl?: string;
    verificationBadge?: string;
  } | null;
  profile?: {
    id: string;
    name: string;
    handle: string;
    bio?: string;
    avatarUrl?: string;
    bannerUrl?: string;
    verificationBadge?: string;
  } | null;
}> {
  try {
    const { ok, data } = await apiFetch(
      `/api/storefront/${encodeURIComponent(identifier)}`,
      { method: 'GET' }
    );
    if (!ok) return { storefrontConfig: null, seller: null, profile: null };
    const sellerObj = data.seller || null;
    return {
      storefrontConfig: data.storefrontConfig || null,
      seller: sellerObj,
      profile: sellerObj,
    };
  } catch {
    return { storefrontConfig: null, seller: null, profile: null };
  }
}

export async function fetchItemAnalytics(params?: {
  sellerHandle?: string;
  itemId?: string;
}): Promise<ItemAnalyticsRecord[]> {
  try {
    const qs = new URLSearchParams();
    if (params?.sellerHandle) qs.set('sellerHandle', params.sellerHandle);
    if (params?.itemId) qs.set('itemId', params.itemId);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const { ok, data } = await apiFetch(`/api/item-analytics${suffix}`, { method: 'GET' });
    return ok && Array.isArray(data.records) ? data.records : [];
  } catch {
    return [];
  }
}

export async function trackItemAnalyticsEvent(payload: {
  itemId: string;
  sellerHandle?: string;
  eventType:
    | 'view'
    | 'storefront_view'
    | 'live_view'
    | 'click'
    | 'save'
    | 'share'
    | 'bid'
    | 'sale'
    | 'purchase';
  amountZAR?: number;
}): Promise<boolean> {
  try {
    const { ok } = await apiFetch('/api/item-analytics/event', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        eventType: payload.eventType === 'purchase' ? 'sale' : payload.eventType,
      }),
    });
    return ok;
  } catch {
    return false;
  }
}

export async function fetchPlatformReviews(): Promise<PlatformReview[]> {
  try {
    const { ok, data } = await apiFetch('/api/platform-reviews', { method: 'GET' });
    return ok && Array.isArray(data.reviews) ? data.reviews : [];
  } catch {
    return [];
  }
}

export async function submitPlatformReview(payload: {
  authorName: string;
  authorHandle?: string;
  authorRole: 'Buyer' | 'Seller' | 'Collector';
  rating: number;
  headline?: string;
  comment: string;
}): Promise<{ ok: boolean; review?: PlatformReview; error?: string }> {
  const { ok, data } = await apiFetch('/api/platform-reviews', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!ok) return { ok: false, error: data?.error || 'Could not submit review.' };
  return { ok: true, review: data.review };
}

// =========================================================================
// FOOTER CMS & CONTACT US
// =========================================================================
export async function fetchCareers(): Promise<{
  items: CareerRoleRecord[];
  roles: CareerRoleRecord[];
  tableReady: boolean;
}> {
  try {
    const { ok, data } = await apiFetch('/api/footer/careers', { method: 'GET' });
    const raw: CareerRoleRecord[] = ok && Array.isArray(data.items) ? data.items : [];
    const mapped = raw.map((r) => ({
      ...r,
      summary: r.summary || r.description || '',
      description: r.description || r.summary || '',
    }));
    return { items: mapped, roles: mapped, tableReady: ok && mapped.length > 0 };
  } catch {
    return { items: [], roles: [], tableReady: false };
  }
}

export async function fetchHelpFaqs(): Promise<{
  items: HelpFaqRecord[];
  faqs: HelpFaqRecord[];
  tableReady: boolean;
}> {
  try {
    const { ok, data } = await apiFetch('/api/footer/faqs', { method: 'GET' });
    const raw: HelpFaqRecord[] = ok && Array.isArray(data.items) ? data.items : [];
    const mapped = raw.map((f) => ({
      ...f,
      category_id: f.category_id || f.category || 'buying',
      category: f.category || f.category_id || 'General',
    }));
    return { items: mapped, faqs: mapped, tableReady: ok && mapped.length > 0 };
  } catch {
    return { items: [], faqs: [], tableReady: false };
  }
}

export async function fetchPressArticles(): Promise<{
  items: PressArticleRecord[];
  articles: PressArticleRecord[];
  tableReady: boolean;
}> {
  try {
    const { ok, data } = await apiFetch('/api/footer/press', { method: 'GET' });
    const raw: PressArticleRecord[] = ok && Array.isArray(data.items) ? data.items : [];
    const mapped = raw.map((p) => ({
      ...p,
      published_label: p.published_label || p.published_date || '',
      excerpt: p.excerpt || p.summary || '',
      summary: p.summary || p.excerpt || '',
    }));
    return { items: mapped, articles: mapped, tableReady: ok && mapped.length > 0 };
  } catch {
    return { items: [], articles: [], tableReady: false };
  }
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  subject?: string;
  topic?: string;
  category?: string;
  message: string;
}): Promise<{ ok: boolean; error?: string }> {
  const { ok, data } = await apiFetch('/api/footer/contact', {
    method: 'POST',
    body: JSON.stringify({
      name: payload.name,
      email: payload.email,
      subject: payload.subject || payload.topic || 'General Inquiry',
      category: payload.category || payload.topic || 'General',
      message: payload.message,
    }),
  });
  return ok ? { ok: true } : { ok: false, error: data?.error || 'Could not send message.' };
}

export async function adminFetchFooterContent(): Promise<{
  ok: boolean;
  careers: CareerRoleRecord[];
  faqs: HelpFaqRecord[];
  press: PressArticleRecord[];
  contact: ContactMessageRecord[];
  error?: string;
}> {
  const { ok, data } = await apiFetch('/api/admin/footer-content', { method: 'GET' });
  if (!ok) {
    return { ok: false, careers: [], faqs: [], press: [], contact: [], error: data?.error };
  }
  return {
    ok: true,
    careers: data.careers || [],
    faqs: data.faqs || [],
    press: data.press || [],
    contact: data.contact || [],
  };
}

export async function adminMutateFooterContent(
  resource: 'careers' | 'faqs' | 'press' | 'contact',
  action: 'create' | 'update' | 'delete',
  payload: Record<string, any>
): Promise<{ ok: boolean; data?: any; error?: string }> {
  const { ok, data } = await apiFetch(`/api/admin/footer-content/${resource}`, {
    method: 'POST',
    body: JSON.stringify({ action, payload }),
  });
  return ok ? { ok: true, data: data.data } : { ok: false, error: data?.error };
}

// =========================================================================
// ADMIN OPERATIONS & ESCROW DISPUTES
// =========================================================================
export async function signInAdmin(
  email: string,
  password: string
): Promise<{ success: boolean; user?: CurrentUser; error?: string }> {
  const { ok, data } = await apiFetch('/api/auth/admin-login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (!ok || !data.token) {
    return { success: false, error: data?.error || 'Admin sign-in failed.' };
  }
  setAdminServerToken(String(data.token));
  return { success: true, user: data.user as CurrentUser };
}

export async function adminFetchHealth(): Promise<{
  ok: boolean;
  database?: string;
  storage?: string;
  email?: string;
  tables: TableHealth[];
}> {
  const { ok, data } = await apiFetch('/api/admin/health', { method: 'GET' });
  if (!ok) return { ok: false, tables: [] };
  return {
    ok: true,
    database: data.database,
    storage: data.storage,
    email: data.email,
    tables: Array.isArray(data.tables) ? data.tables : [],
  };
}

export async function adminFetchUsers(): Promise<{
  ok: boolean;
  users: PlatformUser[];
  error?: string;
}> {
  const { ok, data } = await apiFetch('/api/admin/users', { method: 'GET' });
  return ok
    ? { ok: true, users: Array.isArray(data.users) ? data.users : [] }
    : { ok: false, users: [], error: data?.error };
}

export async function adminAction(
  action: string,
  payload: Record<string, any> = {}
): Promise<{ ok: boolean; data: any; error?: string }> {
  const { ok, data } = await apiFetch('/api/admin/action', {
    method: 'POST',
    body: JSON.stringify({ action, payload }),
  });
  return ok ? { ok: true, data } : { ok: false, data, error: data?.error };
}

export async function fetchEscrowDisputes(): Promise<any[]> {
  try {
    const { ok, data } = await apiFetch('/api/disputes', { method: 'GET' });
    return ok && Array.isArray(data.disputes) ? data.disputes : [];
  } catch {
    return [];
  }
}

export async function resolveEscrowDispute(params: {
  disputeId: string;
  resolution: string;
}): Promise<boolean> {
  const { ok } = await apiFetch('/api/disputes/resolve', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  return ok;
}

export async function getBrevoEmailStatus() {
  try {
    const { ok, data } = await apiFetch('/api/email/status', { method: 'GET' });
    return ok ? data : null;
  } catch {
    return null;
  }
}

export async function sendBrevoTestEmail(to: string) {
  const { ok, data } = await apiFetch('/api/email/test', {
    method: 'POST',
    body: JSON.stringify({ to }),
  });
  return { ok, error: data?.error };
}

export async function adminPushNeonSchema(): Promise<{
  ok: boolean;
  statementsApplied?: number;
  tables?: TableHealth[];
  error?: string;
}> {
  const { ok, data } = await apiFetch('/api/admin/db/push-schema', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return ok
    ? {
        ok: true,
        statementsApplied: data.statementsApplied,
        tables: Array.isArray(data.tables) ? data.tables : [],
      }
    : { ok: false, error: data?.error || 'Schema push failed.' };
}

// Backward-compatible exports
export const getResendEmailStatus = getBrevoEmailStatus;
export const sendResendTestEmail = sendBrevoTestEmail;
