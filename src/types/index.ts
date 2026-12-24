export type UserRole = 'unauthenticated' | 'buyer' | 'seller' | 'admin';

export type AppView =
  | 'landing'
  | 'login'
  | 'signup'
  | 'admin-login'
  | 'role-select'
  | 'buyer-onboarding'
  | 'seller-landing'
  | 'seller-onboarding'
  | 'home'
  | 'browse'
  | 'timed-auctions'
  | 'storefront'
  | 'inbox'
  | 'live-room'
  | 'checkout'
  | 'profile'
  | 'scanner'
  | 'scan-result'
  | 'seller-dashboard'
  | 'seller-studio'
  | 'seller-live'
  | 'seller-inventory'
  | 'seller-add-item'
  | 'seller-orders'
  | 'seller-analytics'
  | 'seller-storefront-builder'
  | 'admin-dashboard'
  | 'ai-agents'
  | 'refer-friends'
  | 'payments-shipping'
  | 'saved'
  | 'offers'
  | 'purchases'
  | 'orders'
  | 'account-health'
  | 'friends'
  | 'account-settings'
  | 'help-legal'
  | 'help-center'
  | 'ai-scanner-guide'
  | 'buyer-protection'
  | 'contact-us'
  | 'about-us'
  | 'careers'
  | 'press'
  | 'terms-of-service'
  | 'privacy-policy'
  | 'profile-details'
  | 'creatives-explore'
  | 'coming-soon';

export type SellerApplicationStatus =
  | 'none'
  | 'pending_admin_review'
  | 'admin_verified'
  | 'rejected'
  | 'active_seller';

export interface SavedAddressRecord {
  id: string;
  name: string;
  type: 'Door Delivery' | 'PUDO Locker';
  street: string;
  city: string;
  postal: string;
  phone: string;
  isDefault: boolean;
}

export type StorefrontTemplateId =
  | 'guza'
  | 'elevn'
  | 'wearday'
  | 'loco'
  | 'ushub'
  | 'nextzen'
  | 'elevate'
  | 'moon'
  | 'stripo';

export type StorefrontCollectionTag =
  | 'new_arrivals'
  | 'best_sellers'
  | 'seasonal'
  | 'clear_out';

export interface StorefrontSectionsConfig {
  newArrivals: boolean;
  bestSellers: boolean;
  seasonal: boolean;
  clearOut: boolean;
}

export interface StorefrontSectionImages {
  newArrivals?: string;
  bestSellers?: string;
  seasonal?: string;
  clearOut?: string;
}

export interface StorefrontConfig {
  templateId: StorefrontTemplateId;
  storeName: string;
  tagline: string;
  bio: string;
  logoUrl: string;
  coverArtUrl: string;
  secondaryBannerUrl?: string;
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontStyle: 'editorial' | 'street' | 'luxury' | 'minimal' | 'bold';
  heroHeadline: string;
  heroSubheadline: string;
  heroCtaLabel: string;
  announcementText?: string;
  promoCode?: string;
  discountPercent?: number;
  instagramHandle?: string;
  tiktokHandle?: string;
  websiteUrl?: string;
  sections: StorefrontSectionsConfig;
  sectionImages?: StorefrontSectionImages;
  vacationMode?: boolean;
  vacationReturnDate?: string;
  updatedAt?: string;
}

export interface ItemAnalyticsDailyPoint {
  date: string;
  views: number;
  engagement: number;
  earnings: number;
  shares: number;
}

export interface ItemAnalyticsRecord {
  itemId: string;
  sellerHandle: string;
  views: number;
  storefrontViews: number;
  liveViews: number;
  clicks: number;
  saves: number;
  shares: number;
  bidsCount: number;
  unitsSold: number;
  earningsZAR: number;
  escrowPendingZAR: number;
  dailySeries: ItemAnalyticsDailyPoint[];
  updatedAt: string;
}

export interface PlatformReview {
  id: string;
  userId?: string;
  authorName: string;
  authorHandle?: string;
  authorRole: 'Buyer' | 'Seller' | 'Collector';
  rating: number;
  headline?: string;
  comment: string;
  createdAt: string;
}

export interface SellerApplicationRecord {
  storeName: string;
  storeBio: string;
  category: string;
  experience: string;
  returnStreet: string;
  returnCity: string;
  returnPostal: string;
  contactPhone: string;
  inventoryDescription: string;
  idType: 'sa_id' | 'passport';
  idNumberMasked?: string;
  idNumberLast4?: string;
  bankName: string;
  accountNumberMasked?: string;
  accountNumberLast4?: string;
  hasIdDocument?: boolean;
  idDocumentPath?: string;
  idDocumentUrl?: string;
  storefrontConfig?: StorefrontConfig;
  submittedAt?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
}

export interface CurrentUser {
  id: string;
  name: string;
  handle: string;
  email: string;
  phone?: string;
  avatar: string;
  role: 'buyer' | 'seller' | 'admin';
  itemsWonCount: number;
  watchlistCount: number;
  followingCount: number;
  isSeller: boolean;
  selectedCategories?: string[];
  bio?: string;
  location?: string;
  storefrontBanner?: string;
  storefrontConfig?: StorefrontConfig | null;
  preferredCourier?: string;
  preferredCurrency?: string;
  notificationsEnabled?: boolean;
  emailVerified?: boolean;
  buyerOnboardingCompleted?: boolean;
  isSellerVerified?: boolean;
  verificationBadge?: string;
  sellerApplicationStatus?: SellerApplicationStatus;
  sellerOnboardingCompleted?: boolean;
  sellerApplication?: SellerApplicationRecord | null;
  savedAddresses?: SavedAddressRecord[];
  accountStatus?: 'Active' | 'Suspended' | 'Banned';
}

export interface RegisteredCard {
  id: string;
  holder: string;
  brand: 'Visa' | 'Mastercard' | 'Amex' | 'Discovery Bank' | 'Capitec' | 'Bank Card';
  last4: string;
  exp: string;
  isDefault: boolean;
  verifiedAt: string;
}

export type AppTab = 'home' | 'explore' | 'live' | 'shop' | 'profile';

export type MacroCategory = 'vault' | 'spark' | 'market_live' | 'clearout' | 'motors' | 'tech';

export interface MacroCategoryConfig {
  id: MacroCategory;
  title: string;
  tagline: string;
  badge: string;
  icon: string;
  description: string;
}

export interface SubCategorySpec {
  id: string;
  number: number;
  macro: MacroCategory;
  name: string;
  tagline?: string;
  icon: string;
  specialties: string[];
}

export interface CollectiblesScanResult {
  mode: 'Collectibles';
  is_collectible: boolean;
  item_name: string;
  exact_item_name?: string;
  reference_number_found?: string;
  source_data?: string;
  estimated_value_zar?: string;
  confidence_score?: 'High' | 'Medium' | 'Low' | string;
  estimated_value: string;
  market_demand: string;
  hype_message: string;
  upsell_cta: string;
  imagePreview: string;
  description?: string;
  recommendedCategory?: string;
  scrapedComps?: any[];
  groundingSources?: { title: string; uri: string }[];
}

export interface ClearoutScanResult {
  mode: 'Clearout';
  item_type: string;
  estimated_retail_value: string;
  clearout_auction_start: string;
  best_bundling_strategy: string;
  hype_message: string;
  upsell_cta: string;
  imagePreview: string;
  description?: string;
  source_data?: string;
  confidence_score?: string;
  exact_item_name?: string;
  scrapedComps?: any[];
  groundingSources?: { title: string; uri: string }[];
}

export type ScanResultData = CollectiblesScanResult | ClearoutScanResult;

export interface ItemAttributes {
  type?: string;
  make?: string;
  model?: string;
  year?: number | string;
  mileage?: string;
  engineHours?: string;
  vin?: string;
  hullId?: string;
  transmission?: string;
  fuelType?: string;
  brand?: string;
  storage?: string;
  batteryHealth?: string;
  connectivity?: string;
  condition?: string;
  [key: string]: any;
}

export interface InventoryItem {
  id: string;
  sellerHandle?: string;
  title: string;
  price: number;
  category: string;
  subcategory?: string;
  macroCategory?: MacroCategory;
  type: 'Physical' | 'Digital';
  listingType?: 'sell-only' | 'auction'; // 'sell-only' = Fixed price Buy Now (no bidding); 'auction' = Bidding enabled
  imageUrl: string;
  description?: string;
  isSold?: boolean;
  stockType?: '1-of-1' | 'Bulk';
  stockCount?: number;
  isPreBid?: boolean;
  isPreBidAllowed?: boolean;
  isTimedAuction?: boolean;
  startingBidZAR?: number;
  reservePriceZAR?: number;
  timedAuctionEnd?: string;
  digitalDownloadUrl?: string;
  goLiveTiming?: 'instant' | 'scheduled';
  scheduledDate?: string;
  scheduledTime?: string;
  scheduledAt?: string;
  auctionDurationSeconds?: number;
  attributes?: ItemAttributes;
  conditionGrade?: string;
  collections?: StorefrontCollectionTag[];
}

export interface TimedAuctionListing {
  id: string;
  title: string;
  description: string;
  startingBidZAR: number;
  currentBidZAR: number;
  reservePriceZAR?: number;
  highestBidder?: string;
  highestBidderAvatar?: string;
  bidsCount: number;
  startTime: string;
  endTime: string;
  timeLeftFormatted?: string;
  isEnded: boolean;
  isSold: boolean;
  imageUrl: string;
  macroCategory: MacroCategory;
  category: string;
  subcategory: string;
  sellerId: string;
  sellerName: string;
  sellerHandle: string;
  sellerAvatar: string;
  sellerRating: number;
  condition: string;
  isDigital?: boolean;
  digitalDownloadUrl?: string;
}

export interface UpcomingDrop {
  id: string;
  title: string;
  scheduleTime: string;
  itemsCount: number;
  macroCategory?: MacroCategory;
}

export interface StreamLotItem {
  id: string;
  streamId: string;
  inventoryItemId: string;
  lotNumber: number;
  startingBidZAR: number;
  reservePriceZAR: number;
  currentBidZAR: number;
  highestBidderId?: string | null;
  highestBidderHandle?: string | null;
  status: 'PENDING' | 'ACTIVE' | 'SOLD' | 'PASSED';
  featuredAt?: string | null;
  soldAt?: string | null;
  createdAt: string;
  // Joined item attributes for UI display
  title: string;
  description?: string;
  imageUrl: string;
  conditionGrade?: string;
  category: string;
  macroCategory: MacroCategory;
}

export type StreamItemRecord = StreamLotItem;

export interface NextStreamItem {
  id: string;
  title: string;
  price: number;
  startingBid?: number;
  imageUrl: string;
  listingType?: 'sell-only' | 'auction';
  description?: string;
  condition?: string;
}

export interface LiveStream {
  id: string;
  title?: string;
  streamTitle?: string;
  creatorName: string;
  creatorAvatar: string;
  category: string;
  subcategory?: string;
  macroCategory?: MacroCategory;
  primaryCategory?: string;
  subTags?: string[];
  streamFormat?: 'DROP' | 'AUCTION' | 'LIVE' | 'CLASS';
  thumbnailUrl: string;
  viewerCount: number;
  currentItem: {
    id: string;
    title: string;
    startingBid: number;
    currentBid: number;
    highestBidder: string;
    timerSeconds: number;
    isSold: boolean;
    imageUrl: string;
    condition?: string;
    isSuddenDeath?: boolean;
    description?: string;
    listingType?: 'sell-only' | 'auction';
    price?: number;
    isDigital?: boolean;
    streamItemId?: string;
    biddingOpen?: boolean;
    nextItem?: NextStreamItem | null;
  };
  streamLots?: StreamLotItem[];
  activeStreamLot?: StreamLotItem;
  inventory: InventoryItem[];
  isLive: boolean;
  hypeBoosts?: number;
  followersCount?: number;
  creatorHandle?: string;
  agoraChannelName?: string;
  featuredDrop?: boolean;
  isOfficialVault?: boolean;
  startsInFormatted?: string;
  scheduledAt?: string;
  chatMessages?: any[];
}

export interface SellerStorefrontProfile {
  sellerId: string;
  handle: string;
  name: string;
  bio: string;
  bannerUrl: string;
  avatarUrl: string;
  rating: number;
  reviewsCount: number;
  soldCount: number;
  avgShipTime: string;
  pinnedItemIds: string[];
  followersCount: number;
  isFollowing?: boolean;
  macroPillar: MacroCategory;
  verificationBadge: string;
  storefrontConfig?: StorefrontConfig | null;
}

export interface PlatformUser {
  id: string;
  name: string;
  handle: string;
  email: string;
  phone?: string;
  role: 'Buyer' | 'Seller' | 'Admin';
  status: 'Active' | 'Suspended' | 'Banned';
  approvedSeller: boolean;
  avatar: string;
  location?: string;
  itemsBought?: number;
  itemsSold?: number;
  isDragonCitySeller?: boolean;
  verificationStatus?: 'Verified' | 'Pending Review' | 'Unverified';
  warningStrikes?: number;
  emailVerified?: boolean;
  buyerOnboardingCompleted?: boolean;
  sellerApplicationStatus?: SellerApplicationStatus;
  sellerOnboardingCompleted?: boolean;
  sellerApplication?: SellerApplicationRecord | null;
  verificationBadge?: string;
  bio?: string;
  lastSignInAt?: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  username: string;
  text: string;
  timestamp: string;
  isSystem?: boolean;
  isBid?: boolean;
  isWin?: boolean;
  userAvatar?: string;
  userInitial?: string;
  userColor?: string;
  isBidNotification?: boolean;
  bidAmount?: number;
  isWinnerNotification?: boolean;
  isMod?: boolean;
  isGift?: boolean;
  giftIcon?: string;
  isGiveawayWinner?: boolean;
}

export interface Product {
  id: string;
  title: string;
  subtitle: string;
  priceUSD: number;
  priceZAR: number;
  category: string;
  imageUrl: string;
  inStock: boolean;
  sellerId: string;
  sellerName: string;
  isPreBidAllowed?: boolean;
  isDigital?: boolean;
  digitalFileFormat?: string;
  edition?: string;
}

export interface CoreCategoryItem {
  id: string;
  name: string;
  icon: string;
  subtitle: string;
  subcategories: string[];
  liveShowsCount: number;
  imageUrl: string;
}

export interface AuctionLot {
  id: string;
  lotNumber: number;
  title: string;
  description: string;
  startingPrice: number;
  currentBid: number;
  currency: string;
  currencySymbol: string;
  bidsCount: number;
  condition: string;
  sellerId: string;
  sellerName: string;
  imageUrl: string;
  isSold: boolean;
  highestBidder?: string;
  highestBidderAvatar?: string;
  timerSeconds: number;
  isSuddenDeath?: boolean;
  isPreBid?: boolean;
  isDigital?: boolean;
  digitalDownloadUrl?: string;
}

export interface StreamItem {
  id: string;
  title: string;
  sellerId: string;
  sellerName: string;
  sellerAvatar: string;
  sellerRating: number;
  sellerBadge?: string;
  viewerCount: number;
  category: string;
  thumbnailUrl: string;
  backgroundMediaUrl: string;
  currentLot: AuctionLot;
  upcomingLots: AuctionLot[];
  isFollowed?: boolean;
  hypeBoosts: number;
}

export interface VirtualGift {
  id: string;
  name: string;
  icon: string;
  priceUSD: number;
  priceZAR?: number;
  animationEffect: 'confetti' | 'rocket' | 'fire' | 'diamond';
}

export interface Giveaway {
  id: string;
  title: string;
  itemDescription: string;
  keyword: string;
  entriesCount: number;
  isActive: boolean;
  winnerUsername?: string;
  endsAtSeconds: number;
}

export interface EscrowTransaction {
  id: string;
  lotTitle: string;
  sellerName: string;
  amount: number;
  currency: string;
  status: 'HELD_IN_ESCROW' | 'SHIPPED' | 'DELIVERED_RELEASED';
  carrier?: 'PUDO Locker' | 'The Courier Guy' | 'Instant Digital Download';
  trackingNumber?: string;
  date: string;
  isDigital?: boolean;
  digitalDownloadUrl?: string;
}

export interface PreBidLot {
  id: string;
  lotNumber: number;
  title: string;
  fullTitle: string;
  edition: string;
  startingBidZAR: number;
  currentBidZAR: number;
  watchingCount: number;
  preBiddersCount: number;
  viewsCount: number;
  sellerId: string;
  sellerName: string;
  sellerAvatar: string;
  sellerRating: number;
  sellerHandle: string;
  sellerRole: string;
  imageUrl: string;
  badge: string;
  description: string;
  specTags: string[];
  type: 'PRE-BID' | 'AUCTION' | 'GIVEAWAY';
  scheduleInfo?: string;
}

export interface PayRogenCheckoutResponse {
  transactionId: string;
  status: 'ESCROW_HELD' | 'COMPLETED' | 'PENDING';
  escrowAddress: string;
  amount: number;
  currency: 'ZAR';
  sellerPayout: number;
  platformFee: number;
  releaseConditions: string;
  timestamp: string;
}

// Moderation & Admin types
export interface FlaggedChatMessage {
  id: string;
  streamId: string;
  streamerName: string;
  username: string;
  text: string;
  flagReason: string;
  timestamp: string;
  status: 'Pending' | 'Dismissed' | 'User Warned' | 'User Banned';
}

export interface CounterfeitReviewItem {
  id: string;
  lotTitle: string;
  sellerName: string;
  sellerHandle: string;
  estimatedValueZAR: number;
  macroCategory: MacroCategory;
  category: string;
  imageUrl: string;
  flaggedNotes: string;
  riskScore: 'High Risk' | 'Medium Risk' | 'Verified Authentic';
  status: 'Pending Review' | 'Approved' | 'Rejected & Delisted';
}

export interface AdminDispute {
  id: string;
  transactionId: string;
  buyerName: string;
  sellerName: string;
  amountZAR: number;
  issue: string;
  openedDate: string;
  status: 'Under Mediation' | 'Refund Buyer' | 'Release to Seller' | 'Pending SPS Review';
}
