/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import {
  UserRole,
  AppView,
  LiveStream,
  InventoryItem,
  UpcomingDrop,
  PlatformUser,
  TimedAuctionListing,
  ScanResultData,
  ClearoutScanResult,
  CurrentUser,
  RegisteredCard,
  SavedAddressRecord,
  StorefrontConfig,
  PlatformReview,
} from './types';
import { ArrowLeft, BadgePercent, Home, MoreHorizontal, PlusCircle, Sparkles, Tv } from 'lucide-react';
import BuyerHome from './components/BuyerHome';
import WebStreamingShell, { WebStreamingTab } from './components/WebStreamingShell';
import OnboardingFlow from './components/OnboardingFlow';
import AndroidWelcomeSlideshow from './components/AndroidWelcomeSlideshow';
import AndroidHomeFeed from './components/AndroidHomeFeed';
import NavDrawer from './components/NavDrawer';
import AuthModal from './components/AuthModal';
import AuthPage, { AuthRedirectBanner } from './components/AuthPage';
import { UserButton } from '@clerk/react';

// Lazy-load heavy non-landing views (including Agora WebRTC SDK & Admin/Seller studios)
// so initial landing page bundle stays lean and fast.
const TimedAuctions = lazy(() => import('./components/TimedAuctions'));
const StorefrontView = lazy(() => import('./components/StorefrontView'));
const BuyerLiveRoom = lazy(() => import('./components/BuyerLiveRoom'));
const BuyerCheckout = lazy(() => import('./components/BuyerCheckout'));
const SellerStudio = lazy(() => import('./components/SellerStudio'));
const SellerLiveStream = lazy(() => import('./components/SellerLiveStream'));
const SellerAddItem = lazy(() => import('./components/SellerAddItem'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const DigitalOpsLab = lazy(() => import('./components/DigitalOpsLab'));
const ProfilePage = lazy(() => import('./components/ProfilePage'));
const ScannerView = lazy(() => import('./components/ScannerView'));
const ResultView = lazy(() => import('./components/ResultView'));
const TipModal = lazy(() => import('./components/TipModal'));
const CodeHub = lazy(() => import('./components/CodeHub'));
const ComingSoonView = lazy(() => import('./components/ComingSoonView'));
const CreativesExploreView = lazy(() => import('./components/CreativesExploreView'));
const AdminLoginPage = lazy(() => import('./components/AdminLoginPage'));
const LiveStreamPreflightTestModal = lazy(() => import('./components/LiveStreamPreflightTestModal'));
const WinnerSellerChatModal = lazy(() => import('./components/WinnerSellerChatModal'));
const HelpCenter = lazy(() => import('./components/HelpCenter'));
const AIScannerGuide = lazy(() => import('./components/AIScannerGuide'));
const BuyerProtection = lazy(() => import('./components/BuyerProtection'));
const ContactUs = lazy(() => import('./components/ContactUs'));
const AboutUs = lazy(() => import('./components/AboutUs'));
const Careers = lazy(() => import('./components/Careers'));
const Press = lazy(() => import('./components/Press'));
const TermsOfService = lazy(() => import('./components/TermsOfService'));
const PrivacyPolicy = lazy(() => import('./components/PrivacyPolicy'));
const PlatformReviewsModal = lazy(() => import('./components/PlatformReviewsModal'));
const SellerLandingPage = lazy(() => import('./components/SellerLandingPage'));
import SellerOnboardingWizardModal from './components/SellerOnboardingWizardModal';
import { loadDemoSession, saveDemoSession, clearDemoSession } from './services/demoAccounts';
import {
  useAppAuth,
  deriveHandleFromClerkUser,
} from './services/clerkAuth';
import {
  setAuthTokenGetter,
  hasAdminServerToken,
  clearAdminServerToken,
  fetchAuthoritativeProfile,
  fetchProfiles,
  saveProfileUpdates,
  completeBuyerOnboarding,
  submitSellerApplication,
  completeSellerOnboarding,
  deleteOwnAccount,
  fetchInventory,
  saveInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  fetchLiveStreams,
  saveLiveStream,
  endLiveStream,
  fetchTimedAuctions,
  placeBid,
  fetchPlatformReviews,
  adminAction,
} from './services/apiClient';
import { liveSync } from './services/liveSyncBus';
import {
  MARKETING_SHOWCASE_ENABLED,
  MARKETING_LIVE_STREAMS,
  MARKETING_TIMED_AUCTIONS,
  MARKETING_INVENTORY,
  MARKETING_UPCOMING_DROPS,
  MARKETING_PLATFORM_USERS,
} from './services/marketingShowcaseData';

const STORAGE_KEY_INVENTORY = 'shop4x_persisted_inventory_v1';
const STORAGE_KEY_TIMED_AUCTIONS = 'shop4x_persisted_timed_auctions_v1';
const STORAGE_KEY_STREAMS = 'shop4x_persisted_streams_v1';

const MOCK_IDS = new Set([
  'stream-1', 'stream-2', 'stream-3', 'stream-4',
  'inv-1', 'inv-2', 'inv-3', 'inv-4', 'inv-5', 'inv-6', 'inv-7', 'inv-8', 'inv-9', 'inv-10', 'inv-11', 'inv-12',
  'timed-1', 'timed-2', 'timed-3', 'timed-4',
]);

const isMarketingId = (id?: string) => String(id || '').startsWith('mkt-');

const IS_ANDROID_NATIVE_APP =
  typeof window !== 'undefined' &&
  (Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
    new URLSearchParams(window.location.search).get('android') === '1');

const SHOWCASE_DATA_ACTIVE = MARKETING_SHOWCASE_ENABLED || IS_ANDROID_NATIVE_APP;

function mergeWithShowcase<T extends { id: string }>(realItems: T[], showcaseItems: T[]): T[] {
  if (!SHOWCASE_DATA_ACTIVE) return realItems;
  const seen = new Set(realItems.map((item) => item.id));
  return [...realItems, ...showcaseItems.filter((item) => !seen.has(item.id))];
}

function mergeUsersWithShowcase(realUsers: PlatformUser[]): PlatformUser[] {
  if (!SHOWCASE_DATA_ACTIVE) return realUsers;
  const seenIds = new Set(realUsers.map((u) => u.id));
  const seenHandles = new Set(realUsers.map((u) => (u.handle || '').toLowerCase()));
  return [
    ...realUsers,
    ...MARKETING_PLATFORM_USERS.filter(
      (u) => !seenIds.has(u.id) && !seenHandles.has((u.handle || '').toLowerCase())
    ),
  ];
}

const BrowsePage = lazy(() => import('./components/SubPages').then((m) => ({ default: m.BrowsePage })));
const InboxPage = lazy(() => import('./components/SubPages').then((m) => ({ default: m.InboxPage })));
const ReferFriendsPage = lazy(() => import('./components/SubPages').then((m) => ({ default: m.ReferFriendsPage })));
const BecomeSellerPage = lazy(() => import('./components/SubPages').then((m) => ({ default: m.BecomeSellerPage })));
const PaymentsShippingPage = lazy(() => import('./components/SubPages').then((m) => ({ default: m.PaymentsShippingPage })));
const SavedPage = lazy(() => import('./components/SubPages').then((m) => ({ default: m.SavedPage })));
const OffersPage = lazy(() => import('./components/SubPages').then((m) => ({ default: m.OffersPage })));
const PurchasesPage = lazy(() => import('./components/SubPages').then((m) => ({ default: m.PurchasesPage })));
const AccountHealthPage = lazy(() => import('./components/SubPages').then((m) => ({ default: m.AccountHealthPage })));
const FriendsPage = lazy(() => import('./components/SubPages').then((m) => ({ default: m.FriendsPage })));
const AccountSettingsPage = lazy(() => import('./components/SubPages').then((m) => ({ default: m.AccountSettingsPage })));
const HelpLegalPage = lazy(() => import('./components/SubPages').then((m) => ({ default: m.HelpLegalPage })));

interface ToastState {
  show: boolean;
  message: string;
  icon: string;
}

interface WonItemState {
  itemId?: string;
  auctionId?: string;
  streamId?: string;
  title: string;
  price: number;
  sellerName: string;
  sellerHandle?: string;
  imageUrl: string;
  isDigital?: boolean;
}

export default function App() {
  // Clerk Authentication Bridge (safe fallback when VITE_CLERK_PUBLISHABLE_KEY is unset)
  const {
    clerkEnabled,
    isLoaded: clerkLoaded,
    isSignedIn: clerkSignedIn,
    user: clerkUser,
    getToken: getClerkToken,
    signOut: clerkSignOut,
  } = useAppAuth();

  useEffect(() => {
    setAuthTokenGetter(getClerkToken);
    return () => setAuthTokenGetter(null);
  }, [getClerkToken]);

  // Apply Arial font & crisp white mobile UI theme globally across all Android app views
  useEffect(() => {
    if (!IS_ANDROID_NATIVE_APP) return;
    document.documentElement.classList.add('blaka-android-app');
    document.body.classList.add('blaka-android-app');
    return () => {
      document.documentElement.classList.remove('blaka-android-app');
      document.body.classList.remove('blaka-android-app');
    };
  }, []);

  const [flashDropCreateSignal, setFlashDropCreateSignal] = useState(0);
  const [webStreamingTab, setWebStreamingTab] = useState<WebStreamingTab>(() => {
    const isMobile =
      IS_ANDROID_NATIVE_APP || (typeof window !== 'undefined' && window.innerWidth < 768);
    return isMobile ? 'feed' : 'streamers';
  });
  const [focusedLiveStreamId, setFocusedLiveStreamId] = useState<string | null>(null);

  // Top-Level Role & View State with real Back-Navigation History Stack
  const [role, setRole] = useState<UserRole>('unauthenticated');
  const [currentView, _setCurrentView] = useState<AppView>('landing');
  const viewHistoryRef = useRef<AppView[]>([]);
  const isPoppingHistoryRef = useRef(false);

  const setCurrentView = useCallback((next: AppView | ((prev: AppView) => AppView)) => {
    _setCurrentView((prev) => {
      const resolved = typeof next === 'function' ? next(prev) : next;
      if (resolved !== prev && !isPoppingHistoryRef.current) {
        viewHistoryRef.current = [...viewHistoryRef.current.slice(-24), prev];
        if (IS_ANDROID_NATIVE_APP && typeof window !== 'undefined') {
          try {
            window.history.pushState({ blakaView: resolved }, '');
          } catch {
            // ignore history push errors
          }
        }
      }
      return resolved;
    });
  }, []);

  const goBack = useCallback(() => {
    if (typeof window !== 'undefined' && typeof (window as any).__blakaHandleAndroidBack === 'function') {
      const handledByOverlay = (window as any).__blakaHandleAndroidBack();
      if (handledByOverlay) return;
    }
    const stack = viewHistoryRef.current;
    if (stack.length > 0) {
      const previous = stack[stack.length - 1];
      viewHistoryRef.current = stack.slice(0, -1);
      isPoppingHistoryRef.current = true;
      _setCurrentView(previous);
      window.setTimeout(() => {
        isPoppingHistoryRef.current = false;
      }, 0);
    } else {
      _setCurrentView('home');
    }
  }, []);

  // Wire Android hardware/system Back button (<) via WebView popstate to return to previous screen
  useEffect(() => {
    if (!IS_ANDROID_NATIVE_APP || typeof window === 'undefined') return;
    try {
      window.history.replaceState({ blakaView: 'root' }, '');
    } catch {
      // ignore
    }
    const onPopState = () => {
      goBack();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [goBack]);

  // Auth Modal State (Sign up & Login process)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'signup'>('login');

  // Post-Signup Phone Number Completion & Become a Seller Invite Modals (Buyer-only)
  const [pendingFooterMacroCategory, setPendingFooterMacroCategory] = useState<string | null>(null);
  const [isPhonePromptOpen, setIsPhonePromptOpen] = useState(false);
  const [phonePromptInput, setPhonePromptInput] = useState('');
  const [isSavingPhone, setIsSavingPhone] = useState(false);
  const [isPostSignupFlowActive, setIsPostSignupFlowActive] = useState(false);
  const [isBecomeSellerPopupOpen, setIsBecomeSellerPopupOpen] = useState(false);
  const [isBecomeSellerModalOpen, setIsBecomeSellerModalOpen] = useState(false);
  const [selectedAnalyticsItemId, setSelectedAnalyticsItemId] = useState<string | null>(null);
  const [pendingScheduleItem, setPendingScheduleItem] = useState<InventoryItem | null>(null);
  const [isRateBlakaModalOpen, setIsRateBlakaModalOpen] = useState(false);
  const [platformReviews, setPlatformReviews] = useState<PlatformReview[]>([]);
  const [platformAverageRating, setPlatformAverageRating] = useState<number>(0);
  const becomeSellerPopupTimerRef = useRef<number | null>(null);
  const roleRef = useRef<UserRole>(role);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null);
  const pendingVerifyEmailRef = useRef<string | null>(pendingVerifyEmail);

  useEffect(() => {
    let active = true;
    fetchPlatformReviews()
      .then((reviews) => {
        if (!active) return;
        const list = Array.isArray(reviews) ? reviews : [];
        setPlatformReviews(list);
        const avg =
          list.length > 0
            ? Math.round((list.reduce((sum, r) => sum + Number(r.rating || 0), 0) / list.length) * 10) / 10
            : 0;
        setPlatformAverageRating(avg);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    pendingVerifyEmailRef.current = pendingVerifyEmail;
  }, [pendingVerifyEmail]);

  useEffect(() => {
    roleRef.current = role;
    if (role !== 'buyer') {
      if (becomeSellerPopupTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(becomeSellerPopupTimerRef.current);
        becomeSellerPopupTimerRef.current = null;
      }
      setIsBecomeSellerPopupOpen(false);
    }
  }, [role]);

  const clearBecomeSellerPopupTimer = () => {
    if (becomeSellerPopupTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(becomeSellerPopupTimerRef.current);
      becomeSellerPopupTimerRef.current = null;
    }
  };

  const scheduleBecomeSellerPopup = (expectedRole?: UserRole) => {
    clearBecomeSellerPopupTimer();
    const targetRole = expectedRole || roleRef.current;
    if (targetRole !== 'buyer') return;
    if (typeof window !== 'undefined') {
      becomeSellerPopupTimerRef.current = window.setTimeout(() => {
        if (roleRef.current === 'buyer') {
          setIsBecomeSellerPopupOpen(true);
        }
        becomeSellerPopupTimerRef.current = null;
      }, 10000);
    }
  };

  useEffect(() => {
    return () => clearBecomeSellerPopupTimer();
  }, []);

  // Password Recovery Link Mode & External Auth Redirect Banner
  const [authRecoveryMode, setAuthRecoveryMode] = useState(false);
  const [authRedirectBanner, setAuthRedirectBanner] = useState<AuthRedirectBanner | null>(null);

  const openLogin = () => {
    setAuthRecoveryMode(false);
    setCurrentView('login');
    setAuthModalTab('login');
    setIsAuthModalOpen(false);
  };

  const openSignup = () => {
    setAuthRecoveryMode(false);
    setCurrentView('signup');
    setAuthModalTab('signup');
    setIsAuthModalOpen(false);
  };

  // URL route listener for /login, /signup, private /admin, /admin-login, #admin, and recovery links
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      const search = window.location.search.toLowerCase();
      const hash = window.location.hash.toLowerCase();
      if (search.includes('recovery=1') || hash.includes('type=recovery')) {
        setAuthRecoveryMode(true);
        setCurrentView('login');
        setAuthModalTab('login');
      } else if (path === '/admin' || path === '/admin-login' || hash === '#admin' || hash === '#admin-login') {
        setCurrentView('admin-login');
      } else if (path === '/login') {
        setCurrentView('login');
        setAuthModalTab('login');
      } else if (path === '/signup' || path === '/sign-up' || path === '/register') {
        setCurrentView('signup');
        setAuthModalTab('signup');
      }
    }

    // Private Admin access keyboard shortcut (Ctrl+Shift+A or Cmd+Shift+A) — zero exposed UI links
    const handlePrivateAdminKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setCurrentView(roleRef.current === 'admin' ? 'admin-dashboard' : 'admin-login');
      }
    };
    const handleHashChange = () => {
      const h = window.location.hash.toLowerCase();
      if (h === '#admin' || h === '#admin-login') {
        setCurrentView(roleRef.current === 'admin' ? 'admin-dashboard' : 'admin-login');
      }
    };
    window.addEventListener('keydown', handlePrivateAdminKey);
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('keydown', handlePrivateAdminKey);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  // Global Current User State
  const [currentUser, setCurrentUser] = useState<CurrentUser>({
    id: '',
    name: 'Guest',
    handle: '@guest',
    email: '',
    avatar: '',
    role: 'buyer',
    itemsWonCount: 0,
    watchlistCount: 0,
    followingCount: 0,
    isSeller: false,
    selectedCategories: [],
  });
  const currentUserRef = useRef<CurrentUser>(currentUser);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  const isBuyerOnboardingPending =
    role === 'buyer' && currentUser.buyerOnboardingCompleted === false;
  const canParticipateInAuctions =
    role !== 'unauthenticated' && !pendingVerifyEmail && !isBuyerOnboardingPending;

  // Registered Bank Cards & Joined Auctions (per user, persisted in localStorage)
  const cardStorageKey = `shop4x_cards_${currentUser.id || 'guest'}`;
  const joinedStorageKey = `shop4x_joined_auctions_${currentUser.id || 'guest'}`;

  const [registeredCards, setRegisteredCards] = useState<RegisteredCard[]>(() => {
    try {
      const saved = localStorage.getItem('shop4x_cards_guest');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return [];
  });
  const registeredCardsRef = useRef<RegisteredCard[]>(registeredCards);
  useEffect(() => {
    registeredCardsRef.current = registeredCards;
  }, [registeredCards]);

  const [joinedAuctionIds, setJoinedAuctionIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('shop4x_joined_auctions_guest');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return [];
  });

  useEffect(() => {
    try {
      const savedCards = localStorage.getItem(cardStorageKey);
      setRegisteredCards(savedCards ? JSON.parse(savedCards) : []);
    } catch (_) {
      setRegisteredCards([]);
    }
    try {
      const savedJoined = localStorage.getItem(joinedStorageKey);
      setJoinedAuctionIds(savedJoined ? JSON.parse(savedJoined) : []);
    } catch (_) {
      setJoinedAuctionIds([]);
    }
  }, [cardStorageKey, joinedStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(cardStorageKey, JSON.stringify(registeredCards));
    } catch (_) {}
  }, [cardStorageKey, registeredCards]);

  useEffect(() => {
    try {
      localStorage.setItem(joinedStorageKey, JSON.stringify(joinedAuctionIds));
    } catch (_) {}
  }, [joinedStorageKey, joinedAuctionIds]);

  const [pendingAuctionJoinTarget, setPendingAuctionJoinTarget] = useState<{
    id: string;
    streamId?: string;
    title: string;
    sellerHandle?: string;
    imageUrl?: string;
    onReady?: () => void;
  } | null>(null);
  const [joinCardHolder, setJoinCardHolder] = useState('');
  const [joinCardNumber, setJoinCardNumber] = useState('');
  const [joinCardExp, setJoinCardExp] = useState('');
  const [joinCardCvv, setJoinCardCvv] = useState('');

  // Shared Collections - Real data from Neon PostgreSQL merged with optional marketing showcase data
  const [streams, setStreams] = useState<LiveStream[]>(() => {
    let realSaved: LiveStream[] = [];
    try {
      const saved = localStorage.getItem(STORAGE_KEY_STREAMS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          realSaved = parsed.filter((item: LiveStream) => !MOCK_IDS.has(item.id) && !isMarketingId(item.id));
        }
      }
    } catch (e) {
      console.warn('Failed to parse streams from localStorage', e);
    }
    return mergeWithShowcase(realSaved, MARKETING_LIVE_STREAMS);
  });

  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    let realSaved: InventoryItem[] = [];
    try {
      const saved = localStorage.getItem(STORAGE_KEY_INVENTORY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          realSaved = parsed.filter((item: InventoryItem) => !MOCK_IDS.has(item.id) && !isMarketingId(item.id));
        }
      }
    } catch (e) {
      console.warn('Failed to parse inventory from localStorage', e);
    }
    return mergeWithShowcase(realSaved, MARKETING_INVENTORY);
  });

  const [upcomingDrops] = useState<UpcomingDrop[]>(() =>
    MARKETING_SHOWCASE_ENABLED ? MARKETING_UPCOMING_DROPS : []
  );
  const [users, setUsers] = useState<PlatformUser[]>(() =>
    MARKETING_SHOWCASE_ENABLED ? MARKETING_PLATFORM_USERS : []
  );

  const [timedAuctions, setTimedAuctions] = useState<TimedAuctionListing[]>(() => {
    let realSaved: TimedAuctionListing[] = [];
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TIMED_AUCTIONS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          realSaved = parsed.filter((item: TimedAuctionListing) => !MOCK_IDS.has(item.id) && !isMarketingId(item.id));
        }
      }
    } catch (e) {
      console.warn('Failed to parse timed auctions from localStorage', e);
    }
    return mergeWithShowcase(realSaved, MARKETING_TIMED_AUCTIONS);
  });

  // Active Live Stream & Active Storefront Seller
  const [activeStream, setActiveStream] = useState<LiveStream | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_STREAMS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const clean = parsed.filter((item: LiveStream) => !MOCK_IDS.has(item.id) && !isMarketingId(item.id));
          if (clean.length > 0) return clean[0];
        }
      }
    } catch (e) {}
    return MARKETING_SHOWCASE_ENABLED ? MARKETING_LIVE_STREAMS[0] || null : null;
  });
  const [activeStorefrontId, setActiveStorefrontId] = useState<string>('');

  // Preflight Live Stream Readiness Test Modal state
  const [isLiveStreamTestModalOpen, setIsLiveStreamTestModalOpen] = useState<boolean>(false);

  // Won Auction item routed to Checkout
  const [wonItem, setWonItem] = useState<WonItemState | null>(null);

  // Won Auction Modal Triggered by Seller "Mark as Sold" or Live stream end
  const [wonAuctionModal, setWonAuctionModal] = useState<{
    isOpen: boolean;
    item: {
      title: string;
      price: number;
      sellerName: string;
      sellerHandle?: string;
      streamId?: string;
      imageUrl: string;
      winnerName: string;
      isDigital?: boolean;
    };
  } | null>(null);

  // Scanner Result State
  const [scanResult, setScanResult] = useState<ScanResultData | null>(null);

  // Pre-filled listing state (passed from scan result to SellerAddItem)
  const [prefilledItem, setPrefilledItem] = useState<{
    title?: string;
    price?: number;
    estimatedValue?: string;
    imageUrl?: string;
    description?: string;
    category?: string;
    subcategory?: string;
  } | null>(null);

  // Prompt modal for non-sellers trying to list
  const [isSellerOnboardingPromptOpen, setIsSellerOnboardingPromptOpen] = useState(false);

  // Profile Modal / Drawer state (Matching image_40196336.png)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Timed Auctions Burger Menu Modal State (Per prompt: burger menu leads to a modal with timed auctions)
  const [isTimedAuctionsModalOpen, setIsTimedAuctionsModalOpen] = useState(false);

  // Navigation Drawer Menu State (Image 4)
  const [isNavDrawerOpen, setIsNavDrawerOpen] = useState(false);

  // Tip Modal State
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [tipTargetCreator, setTipTargetCreator] = useState('Seller');

  // Developer Code Hub Drawer Toggle
  const [isCodeHubOpen, setIsCodeHubOpen] = useState(false);

  // Winner and Seller Direct Chat Modal State (Post-Auction Communication)
  const [winnerSellerChat, setWinnerSellerChat] = useState<{
    isOpen: boolean;
    lotTitle: string;
    sellerName: string;
    winnerName: string;
    priceZAR: number;
    imageUrl?: string;
  } | null>(null);

  const handleOpenWinnerSellerChat = (info: {
    lotTitle: string;
    sellerName: string;
    winnerName: string;
    priceZAR: number;
    imageUrl?: string;
  }) => {
    setWinnerSellerChat({
      isOpen: true,
      lotTitle: info.lotTitle,
      sellerName: info.sellerName,
      winnerName: info.winnerName,
      priceZAR: info.priceZAR,
      imageUrl: info.imageUrl,
    });
  };

  // Global Toast Notifications State
  const [toast, setToast] = useState<ToastState>({
    show: false,
    message: '',
    icon: 'check_circle',
  });

  const showToast = (message: string, icon = 'check_circle') => {
    setToast({ show: true, message, icon });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 2800);
  };

  const handleRequireParticipationGate = () => {
    if (pendingVerifyEmailRef.current) {
      showToast(
        `Guest watch-only mode: verify ${pendingVerifyEmailRef.current} from your inbox to unlock Buyer bidding & buying.`,
        'mail'
      );
    } else if (roleRef.current === 'buyer' && currentUserRef.current?.buyerOnboardingCompleted === false) {
      showToast('Complete your 3-step Buyer Onboarding first to unlock bidding & buying.', 'verified_user');
      setCurrentView('buyer-onboarding');
    } else {
      showToast('Please log in or sign up before participating in auctions.', 'lock');
      openLogin();
    }
  };

  const handleEnterGuestAccess = (email?: string) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    clearAdminServerToken();
    setPendingVerifyEmail(cleanEmail || null);
    setRole('unauthenticated');
    setCurrentUser({
      id: '',
      name: 'Guest',
      handle: '@guest',
      email: '',
      avatar: '',
      role: 'buyer',
      itemsWonCount: 0,
      watchlistCount: 0,
      followingCount: 0,
      isSeller: false,
      selectedCategories: [],
    });
    setCurrentView('home');
    showToast(
      cleanEmail
        ? `Guest Access granted (Watch Only). Verify ${cleanEmail} from your inbox to unlock Buyer access.`
        : 'Entered Guest Watch-Only Mode.',
      'mail'
    );
  };

  // Switch role handler: Admin access always requires verified Admin credentials via Admin Portal
  const handleRoleChange = (newRole: UserRole) => {
    if (newRole === 'admin') {
      if (currentUser.role === 'admin' && role !== 'unauthenticated') {
        setRole('admin');
        setCurrentView('admin-dashboard');
        showToast('Entered Blaka Admin Command Center', 'admin_panel_settings');
      } else {
        setCurrentView('admin-login');
        showToast('Admin sign-in required — redirected to Admin Portal.', 'lock');
      }
      return;
    }

    if (newRole !== 'unauthenticated' && pendingVerifyEmailRef.current) {
      handleRequireParticipationGate();
      return;
    }

    if (newRole === 'seller') {
      const hasSellerAccess = Boolean(
        currentUser.isSeller ||
          currentUser.sellerOnboardingCompleted ||
          currentUser.role === 'admin'
      );
      if (!hasSellerAccess) {
        setCurrentView('seller-onboarding');
        showToast(
          'Seller access requires Application → Admin KYC Verification → Seller Onboarding.',
          'verified_user'
        );
        return;
      }
      setRole('seller');
      setCurrentView('seller-dashboard');
      setCurrentUser((prev) => ({ ...prev, role: 'seller', isSeller: true }));
      showToast('Switched to SELLER Studio', 'storefront');
      return;
    }

    setRole(newRole);
    if (newRole === 'unauthenticated') {
      setCurrentView('landing');
    } else if (newRole === 'buyer') {
      if (currentUser.buyerOnboardingCompleted === false) {
        setCurrentView('buyer-onboarding');
      } else {
        setCurrentView('home');
      }
      setCurrentUser((prev) => ({ ...prev, role: 'buyer' }));
    }
    showToast(`Switched to ${newRole.toUpperCase()} Mode`, 'manage_accounts');
  };

  // Profile, Onboarding & Seller Lifecycle Persisted Handlers (Neon PostgreSQL)
  const handleRefreshProfile = async () => {
    const res = await fetchAuthoritativeProfile();
    if (res.ok && res.profile) {
      const nextUser = res.profile;
      if (nextUser.accountStatus === 'Banned' || nextUser.accountStatus === 'Suspended') {
        await clerkSignOut().catch(() => {});
        clearAdminServerToken();
        setRole('unauthenticated');
        setCurrentView('landing');
        showToast('Your Blaka account is suspended or banned.', 'block');
        return;
      }
      setCurrentUser((prev) => ({ ...prev, ...nextUser }));
      setRole(nextUser.role);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === nextUser.id
            ? {
                ...u,
                name: nextUser.name,
                phone: nextUser.phone || u.phone,
                location: nextUser.location || u.location,
                role:
                  nextUser.role === 'admin'
                    ? 'Admin'
                    : nextUser.role === 'seller'
                    ? 'Seller'
                    : 'Buyer',
                approvedSeller: Boolean(nextUser.isSeller || nextUser.isSellerVerified),
                sellerApplicationStatus: nextUser.sellerApplicationStatus,
                sellerOnboardingCompleted: nextUser.sellerOnboardingCompleted,
                buyerOnboardingCompleted: nextUser.buyerOnboardingCompleted,
              }
            : u
        )
      );
    }
  };

  const handleSaveProfile = async (updates: {
    fullName?: string;
    handle?: string;
    email?: string;
    bio?: string;
    location?: string;
    phone?: string;
    avatarUrl?: string;
    storefrontBanner?: string;
    storefrontConfig?: StorefrontConfig;
    preferredCurrency?: string;
    notificationsEnabled?: boolean;
    savedAddresses?: SavedAddressRecord[];
  }): Promise<{ success: boolean; error?: string }> => {
    const res = await saveProfileUpdates(updates);
    if (!res.success) {
      showToast(res.error || 'Could not save profile changes.', 'error');
      return { success: false, error: res.error };
    }
    if (res.profile) {
      const saved = res.profile;
      setCurrentUser((prev) => ({
        ...prev,
        ...saved,
        storefrontConfig: saved.storefrontConfig ?? updates.storefrontConfig ?? prev.storefrontConfig,
      }));
      setUsers((prev) =>
        prev.map((u) =>
          u.id === saved.id
            ? {
                ...u,
                name: saved.name,
                handle: saved.handle || u.handle,
                email: saved.email || u.email,
                avatar: saved.avatar || u.avatar,
                phone: saved.phone || u.phone,
                location: saved.location || u.location,
                bio: saved.bio || u.bio,
              }
            : u
        )
      );
    } else {
      setCurrentUser((prev) => ({
        ...prev,
        name: updates.fullName ?? prev.name,
        handle: updates.handle ?? prev.handle,
        email: updates.email ?? prev.email,
        bio: updates.bio ?? prev.bio,
        location: updates.location ?? prev.location,
        phone: updates.phone ?? prev.phone,
        avatar: updates.avatarUrl ?? prev.avatar,
        storefrontBanner: updates.storefrontBanner ?? prev.storefrontBanner,
        storefrontConfig: updates.storefrontConfig ?? prev.storefrontConfig,
        preferredCurrency: updates.preferredCurrency ?? prev.preferredCurrency,
        notificationsEnabled: updates.notificationsEnabled ?? prev.notificationsEnabled,
        savedAddresses: updates.savedAddresses ?? prev.savedAddresses,
      }));
    }
    return { success: true };
  };

  const handleCompleteBuyerOnboarding = async (payload: {
    selectedCategories: string[];
    phone: string;
    location: string;
    preferredCourier: string;
    acceptedRules: boolean;
  }): Promise<{ success: boolean; error?: string }> => {
    const res = await completeBuyerOnboarding(payload);
    if (!res.success) {
      return { success: false, error: res.error || 'Could not save onboarding.' };
    }
    if (res.profile) {
      const saved = res.profile;
      setCurrentUser((prev) => ({ ...prev, ...saved }));
      setUsers((prev) =>
        prev.map((u) =>
          u.id === saved.id
            ? {
                ...u,
                phone: saved.phone || u.phone,
                location: saved.location || u.location,
                buyerOnboardingCompleted: true,
              }
            : u
        )
      );
    } else {
      setCurrentUser((prev) => ({
        ...prev,
        selectedCategories: payload.selectedCategories,
        phone: payload.phone,
        location: payload.location,
        preferredCourier: payload.preferredCourier,
        buyerOnboardingCompleted: true,
      }));
    }
    setCurrentView('home');
    showToast('Buyer Onboarding complete! Curated Live Drops & bidding unlocked.', 'celebration');
    scheduleBecomeSellerPopup('buyer');
    return { success: true };
  };

  const handleApplySeller = async (payload: {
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
    idNumber: string;
    bankName: string;
    accountNumber: string;
    idDocumentBase64?: string | null;
    storefrontConfig?: StorefrontConfig;
  }): Promise<{ success: boolean; error?: string }> => {
    const res = await submitSellerApplication({
      ...payload,
      idDocumentDataUrl: payload.idDocumentBase64 || undefined,
    });
    if (!res.success) {
      showToast(res.error || 'Failed to submit seller application.', 'error');
      return { success: false, error: res.error };
    }
    if (res.profile) {
      const saved = res.profile;
      setCurrentUser((prev) => ({
        ...prev,
        ...saved,
        storefrontConfig: saved.storefrontConfig ?? payload.storefrontConfig ?? prev.storefrontConfig,
      }));
    } else {
      setCurrentUser((prev) => ({
        ...prev,
        sellerApplicationStatus: 'pending_admin_review',
        storefrontConfig: payload.storefrontConfig ?? prev.storefrontConfig,
      }));
    }
    showToast('Seller Application saved! Awaiting Blaka Admin KYC verification.', 'hourglass_top');
    syncPlatformData();
    return { success: true };
  };

  const handleCompleteSellerOnboarding = async (payload: {
    agreeDispatch: boolean;
    agreeShowcase: boolean;
    agreeEscrow: boolean;
    storefrontConfig?: StorefrontConfig;
  }): Promise<{ success: boolean; error?: string }> => {
    const res = await completeSellerOnboarding(payload.storefrontConfig);
    if (!res.success) {
      showToast(res.error || 'Could not complete seller onboarding.', 'error');
      return { success: false, error: res.error };
    }
    if (res.profile) {
      const saved = res.profile;
      setCurrentUser((prev) => ({
        ...prev,
        ...saved,
        storefrontConfig: saved.storefrontConfig ?? payload.storefrontConfig ?? prev.storefrontConfig,
      }));
    } else {
      setCurrentUser((prev) => ({
        ...prev,
        role: 'seller',
        isSeller: true,
        isSellerVerified: true,
        sellerApplicationStatus: 'active_seller',
        sellerOnboardingCompleted: true,
        storefrontConfig: payload.storefrontConfig ?? prev.storefrontConfig,
      }));
    }
    setRole('seller');
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              role: 'Seller',
              approvedSeller: true,
              sellerApplicationStatus: 'active_seller',
              sellerOnboardingCompleted: true,
            }
          : u
      )
    );
    setCurrentView('seller-dashboard');
    showToast('🎉 Seller Onboarding complete! Welcome to Seller Studio.', 'verified');
    syncPlatformData();
    return { success: true };
  };

  // Become Seller legacy wrapper (redirects to proper KYC + Onboarding flow unless already verified seller)
  const handleBecomeSeller = () => {
    if (currentUser.isSeller || currentUser.sellerOnboardingCompleted) {
      setRole('seller');
      setCurrentView('seller-dashboard');
    } else {
      setCurrentView('seller-onboarding');
    }
  };

  // Bank Card & Auction Join Handlers (synced to Neon profile)
  const syncCardsToNeon = (nextCards: RegisteredCard[]) => {
    if (currentUserRef.current?.id && roleRef.current !== 'unauthenticated') {
      saveProfileUpdates({ savedCards: nextCards }).catch(() => {});
    }
  };

  const handleAddCard = (card: Omit<RegisteredCard, 'id' | 'isDefault' | 'verifiedAt'>) => {
    const current = registeredCardsRef.current;
    const newCard: RegisteredCard = {
      ...card,
      id: `card_${Date.now()}`,
      isDefault: current.length === 0,
      verifiedAt: new Date().toISOString(),
    };
    const nextCards = [...current, newCard];
    setRegisteredCards(nextCards);
    syncCardsToNeon(nextCards);
    showToast(`Added ${card.brand} •••• ${card.last4} — eligible to join auctions!`, 'credit_card');
  };

  const handleSetDefaultCard = (id: string) => {
    const nextCards = registeredCardsRef.current.map((c) => ({ ...c, isDefault: c.id === id }));
    setRegisteredCards(nextCards);
    syncCardsToNeon(nextCards);
    showToast('Default bank card updated', 'check');
  };

  const handleDeleteCard = (id: string) => {
    const filtered = registeredCardsRef.current.filter((c) => c.id !== id);
    if (filtered.length > 0 && !filtered.some((c) => c.isDefault)) {
      filtered[0] = { ...filtered[0], isDefault: true };
    }
    setRegisteredCards(filtered);
    syncCardsToNeon(filtered);
    showToast('Bank card removed', 'delete');
  };

  const requireAuctionJoinAndCard = (
    target: {
      id: string;
      streamId?: string;
      title: string;
      sellerHandle?: string;
      imageUrl?: string;
    },
    onReady?: () => void
  ): boolean => {
    if (
      role === 'unauthenticated' ||
      Boolean(pendingVerifyEmailRef.current) ||
      (role === 'buyer' && currentUserRef.current?.buyerOnboardingCompleted === false)
    ) {
      handleRequireParticipationGate();
      return false;
    }

    const isJoined =
      joinedAuctionIds.includes(target.id) ||
      Boolean(target.streamId && joinedAuctionIds.includes(target.streamId));
    const hasCard = registeredCards.length > 0;

    if (isJoined && hasCard) {
      return true;
    }

    setJoinCardHolder(currentUser.name && currentUser.name !== 'Guest' ? currentUser.name : '');
    setJoinCardNumber('');
    setJoinCardExp('');
    setJoinCardCvv('');
    setPendingAuctionJoinTarget({ ...target, onReady });
    return false;
  };

  // Login & Sign-up Success Handler
  const handleLoginSuccess = (
    user: CurrentUser,
    userRole: UserRole,
    options?: { isNewSignup?: boolean }
  ) => {
    if (user.accountStatus === 'Banned' || user.accountStatus === 'Suspended') {
      clerkSignOut().catch(() => {});
      clearAdminServerToken();
      setRole('unauthenticated');
      setCurrentView('login');
      showToast('Your Blaka account is suspended or banned.', 'block');
      return;
    }

    setPendingVerifyEmail(null);
    setCurrentUser(user);
    setRole(userRole);
    setAuthRecoveryMode(false);

    // Immediately add/update user in platform users list
    setUsers((prev) => {
      const exists = prev.some((u) => u.id === user.id || u.handle.toLowerCase() === user.handle.toLowerCase());
      if (exists) {
        return prev.map((u) =>
          u.id === user.id || u.handle.toLowerCase() === user.handle.toLowerCase()
            ? {
                ...u,
                name: user.name || u.name,
                phone: user.phone || u.phone,
                email: user.email || u.email,
                location: user.location || u.location,
                role: userRole === 'seller' ? 'Seller' : userRole === 'admin' ? 'Admin' : 'Buyer',
                approvedSeller: Boolean(user.isSeller || user.isSellerVerified),
                buyerOnboardingCompleted: user.buyerOnboardingCompleted,
                sellerApplicationStatus: user.sellerApplicationStatus,
                sellerOnboardingCompleted: user.sellerOnboardingCompleted,
              }
            : u
        );
      }
      const newUser: PlatformUser = {
        id: user.id,
        name: user.name,
        handle: user.handle,
        email: user.email,
        phone: user.phone || '',
        role: userRole === 'seller' ? 'Seller' : userRole === 'admin' ? 'Admin' : 'Buyer',
        avatar: user.avatar,
        status: user.accountStatus || 'Active',
        itemsBought: 0,
        itemsSold: 0,
        approvedSeller: Boolean(user.isSeller || user.isSellerVerified),
        isDragonCitySeller: false,
        warningStrikes: 0,
        location: user.location || 'South Africa (ZAR)',
        emailVerified: user.emailVerified ?? true,
        buyerOnboardingCompleted: user.buyerOnboardingCompleted,
        sellerApplicationStatus: user.sellerApplicationStatus,
        sellerOnboardingCompleted: user.sellerOnboardingCompleted,
      };
      return [newUser, ...prev];
    });

    const needsBuyerOnboarding =
      userRole === 'buyer' && user.buyerOnboardingCompleted === false;

    if (userRole === 'admin') {
      setCurrentView('admin-dashboard');
    } else if (needsBuyerOnboarding) {
      setCurrentView('buyer-onboarding');
    } else {
      // Swipe Feed is mainly for mobile: mobile users go straight to Swipe Feed after login;
      // desktop users land on the Live Now live shopping & streams stage.
      const isMobileLogin =
        IS_ANDROID_NATIVE_APP || (typeof window !== 'undefined' && window.innerWidth < 768);
      setWebStreamingTab(isMobileLogin ? 'feed' : 'streamers');
      setCurrentView('home');
    }

    // Only schedule Become a Seller invite if Buyer Onboarding is already finished
    if (options?.isNewSignup && userRole === 'buyer' && !needsBuyerOnboarding) {
      scheduleBecomeSellerPopup('buyer');
    }

    // Hydrate authoritative profile state from Neon PostgreSQL backend
    fetchAuthoritativeProfile()
      .then((serverRes) => {
        if (serverRes.ok && serverRes.profile) {
          setCurrentUser((prev) => ({ ...prev, ...serverRes.profile! }));
        }
      })
      .catch(() => {});

    syncPlatformData();
  };

  const clearDeletedAccountSession = (deletedUserId?: string, toastMessage?: string) => {
    const targetId = deletedUserId || currentUserRef.current?.id;
    clearBecomeSellerPopupTimer();
    clearAdminServerToken();
    setPendingVerifyEmail(null);
    if (targetId) {
      if (typeof window !== 'undefined') {
        try {
          localStorage.removeItem(`shop4x_cards_${targetId}`);
          localStorage.removeItem(`shop4x_joined_auctions_${targetId}`);
          localStorage.removeItem(`shop4x_signup_onboarding_done_${targetId}`);
        } catch (_) {}
      }
      setUsers((prev) => prev.filter((u) => u.id !== targetId));
    }
    clerkSignOut().catch(() => {});
    setCurrentUser({
      id: '',
      name: 'Guest',
      handle: '@guest',
      email: '',
      avatar: '',
      role: 'buyer',
      itemsWonCount: 0,
      watchlistCount: 0,
      followingCount: 0,
      isSeller: false,
      selectedCategories: [],
    });
    setRole('unauthenticated');
    setRegisteredCards([]);
    setJoinedAuctionIds([]);
    setIsPostSignupFlowActive(false);
    setIsPhonePromptOpen(false);
    setIsBecomeSellerPopupOpen(false);
    setCurrentView('landing');
    if (toastMessage) {
      showToast(toastMessage, 'delete');
    }
  };

  // Self-Delete Account Handler (Deletes from Neon PostgreSQL and signs out of Clerk)
  const handleDeleteOwnAccount = async () => {
    const targetId = currentUserRef.current?.id;
    const res = await deleteOwnAccount();
    if (!res.success) {
      showToast(res.error || 'Could not delete your account.', 'error');
      return;
    }
    clearDeletedAccountSession(
      targetId,
      'Your account has been permanently deleted.'
    );
  };

  // Sign Out Handler (Clears Clerk + Admin + Demo session & returns gracefully to Landing Page)
  const handleSignOut = () => {
    clearBecomeSellerPopupTimer();
    clearAdminServerToken();
    clearDemoSession();
    setPendingVerifyEmail(null);
    clerkSignOut().catch(() => {});
    setRole('unauthenticated');
    setCurrentUser({
      id: '',
      name: 'Guest',
      handle: '@guest',
      email: '',
      avatar: '',
      role: 'buyer',
      itemsWonCount: 0,
      watchlistCount: 0,
      followingCount: 0,
      isSeller: false,
      isSellerVerified: false,
    });
    setIsPostSignupFlowActive(false);
    setIsPhonePromptOpen(false);
    setIsBecomeSellerPopupOpen(false);
    setCurrentView('landing');
    showToast('Signed out of session. Session reset.', 'logout');
  };

  // Restore saved demo role session (Seller / Admin / Buyer) on refresh if not signed into Clerk
  useEffect(() => {
    const saved = loadDemoSession();
    if (saved && role === 'unauthenticated') {
      setCurrentUser(saved.user);
      setRole(saved.role);
    }
  }, []);

  // Unified Step-by-Step Seller Registration & Buyer-to-Seller Conversion Handler
  const handleCompleteFullSellerSetup = async (payload: {
    mode: 'new_seller' | 'convert_buyer';
    account?: {
      fullName: string;
      email: string;
      handle: string;
      phone: string;
      city: string;
    };
    storeName: string;
    storeBio: string;
    primaryCategoryId: string;
    subTagIds: string[];
    streamFormat: string;
    storefrontConfig: StorefrontConfig;
    bankName: string;
    accountHolder: string;
    accountNumber: string;
    idNumber: string;
    returnAddress: string;
    preferredCourier: string;
    idempotencyKey: string;
  }) => {
    const maskedAcc = `•••• ${payload.accountNumber.slice(-4) || '0000'}`;
    const baseUser =
      payload.mode === 'new_seller' && payload.account
        ? {
            id: `seller-${Date.now()}`,
            name: payload.account.fullName,
            handle: payload.account.handle,
            email: payload.account.email,
            phone: payload.account.phone,
            location: payload.account.city,
            avatar:
              'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop&q=80',
            bio: payload.storeBio || `Verified ${payload.storeName} seller on Blaka.`,
            itemsWonCount: 0,
            watchlistCount: 0,
            followingCount: 0,
          }
        : currentUser;

    const upgradedSeller: CurrentUser = {
      ...baseUser,
      role: 'seller',
      bio: payload.storeBio || baseUser.bio || `Verified ${payload.storeName} seller on Blaka.`,
      preferredCourier: payload.preferredCourier,
      isSeller: true,
      isSellerVerified: true,
      emailVerified: true,
      buyerOnboardingCompleted: true,
      sellerOnboardingCompleted: true,
      sellerApplicationStatus: 'active_seller',
      storefrontConfig: payload.storefrontConfig,
      sellerApplication: {
        storeName: payload.storeName,
        storeBio: payload.storeBio,
        category: payload.primaryCategoryId,
        experience: 'Live Seller on Blaka',
        returnStreet: payload.returnAddress,
        returnCity: baseUser.location || 'South Africa',
        returnPostal: '2000',
        contactPhone: baseUser.phone || '',
        inventoryDescription: payload.storeBio || `${payload.storeName} live catalog`,
        idType: 'sa_id',
        bankName: payload.bankName,
        accountNumberMasked: maskedAcc,
        accountNumberLast4: payload.accountNumber.slice(-4) || '0000',
        submittedAt: new Date().toISOString(),
        reviewedAt: new Date().toISOString(),
        storefrontConfig: payload.storefrontConfig,
      },
    };

    try {
      sessionStorage.setItem(
        'blaka_pending_stream_setup',
        JSON.stringify({
          primaryCategoryId: payload.primaryCategoryId,
          subTagIds: payload.subTagIds,
          format: payload.streamFormat,
        })
      );
    } catch {}

    // Attempt backend persistence if signed in via real Clerk session (gracefully continues for demo/new seller)
    if (payload.mode === 'convert_buyer' && !upgradedSeller.id.startsWith('demo-')) {
      submitSellerApplication({
        storeName: payload.storeName,
        storeBio: payload.storeBio,
        category: payload.primaryCategoryId,
        idNumber: payload.idNumber,
        bankName: payload.bankName,
        accountHolder: payload.accountHolder,
        accountNumber: payload.accountNumber,
        returnAddress: payload.returnAddress,
        storefrontConfig: payload.storefrontConfig,
      }).catch(() => {});
    }

    saveDemoSession(upgradedSeller, 'seller');
    handleLoginSuccess(upgradedSeller, 'seller', { isNewSignup: payload.mode === 'new_seller' });
    setCurrentView('seller-dashboard');
    showToast(
      payload.mode === 'convert_buyer'
        ? `Account converted! Welcome to Seller Studio, ${payload.storeName}.`
        : `Seller account created! Welcome to Seller Studio, ${payload.storeName}.`,
      'storefront'
    );
  };

  // Live Stream Entry — opens directly on the Main Live Stream Screen (Feed stage with inline bidding + Chat/Queue)
  const handleSelectStream = (stream: LiveStream) => {
    setActiveStream(stream);
    setFocusedLiveStreamId(stream.id);
    setWebStreamingTab('feed');
    setCurrentView('home');
  };

  // Route to Checkout — Strictly requires authenticated buyer identity
  const handleRouteToCheckout = (item: WonItemState) => {
    const activeUser = currentUserRef.current;
    const hasRealUser = Boolean(
      activeUser?.id &&
        activeUser.id.trim().length > 0 &&
        activeUser.handle &&
        activeUser.handle !== '@guest'
    );
    if (
      role === 'unauthenticated' ||
      !hasRealUser ||
      Boolean(pendingVerifyEmailRef.current) ||
      (role === 'buyer' && activeUser?.buyerOnboardingCompleted === false)
    ) {
      handleRequireParticipationGate();
      return;
    }
    setWonItem(item);
    setCurrentView('checkout');
  };

  // Seller Auction End -> Buyer "You Won" state trigger
  const handleAuctionSoldBySeller = (itemData: {
    title: string;
    price: number;
    sellerName: string;
    sellerHandle?: string;
    streamId?: string;
    imageUrl: string;
    winnerName: string;
    isDigital?: boolean;
  }) => {
    setWonAuctionModal({
      isOpen: true,
      item: itemData,
    });
    const cleanWinner = itemData.winnerName.startsWith('@')
      ? itemData.winnerName
      : `@${itemData.winnerName}`;
    showToast(`Lot marked as sold to ${cleanWinner}!`, 'gavel');
  };

  const handleCheckoutPaid = () => {
    setWonItem(null);
    setCurrentUser((prev) => ({ ...prev, itemsWonCount: prev.itemsWonCount + 1 }));
    setCurrentView('home');
    showToast('Payment held in Blaka Escrow! Order placed successfully.', 'verified_user');
  };


  // Neon PostgreSQL Data Sync (Profiles, Live Streams, Timed Auctions, Inventory, Reviews)
  const syncPlatformData = () => {
    fetchLiveStreams()
      .then((data) => {
        const mergedStreams = mergeWithShowcase(data || [], MARKETING_LIVE_STREAMS);
        setStreams(mergedStreams);
        setActiveStream((prev) => {
          if (prev && mergedStreams.some((s) => s.id === prev.id)) return prev;
          return mergedStreams[0] || null;
        });
      })
      .catch(() => {});

    fetchTimedAuctions()
      .then((data) => {
        setTimedAuctions(mergeWithShowcase(data || [], MARKETING_TIMED_AUCTIONS));
      })
      .catch(() => {});

    fetchInventory()
      .then((data) => {
        setInventory(mergeWithShowcase(data || [], MARKETING_INVENTORY));
      })
      .catch(() => {});

    fetchProfiles()
      .then((profiles) => {
        setUsers(mergeUsersWithShowcase(Array.isArray(profiles) ? profiles : []));
      })
      .catch(() => {});

    fetchPlatformReviews()
      .then((reviews) => {
        const list = Array.isArray(reviews) ? reviews : [];
        setPlatformReviews(list);
        const avg =
          list.length > 0
            ? Math.round((list.reduce((sum, r) => sum + Number(r.rating || 0), 0) / list.length) * 10) / 10
            : 0;
        setPlatformAverageRating(avg);
      })
      .catch(() => {});
  };

  // Initial Neon data hydration + window focus refresh
  useEffect(() => {
    syncPlatformData();
    const handleFocus = () => {
      syncPlatformData();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', handleFocus);
      return () => window.removeEventListener('focus', handleFocus);
    }
    return undefined;
  }, []);

  // Clerk Authentication <-> Neon Profile Synchronization
  useEffect(() => {
    if (!clerkEnabled || !clerkLoaded) return;

    if (!clerkSignedIn || !clerkUser) {
      // Preserve an active server-authenticated Admin Portal session
      if (roleRef.current === 'admin' && hasAdminServerToken()) {
        return;
      }
      if (roleRef.current !== 'unauthenticated') {
        setRole('unauthenticated');
        setCurrentUser({
          id: '',
          name: 'Guest',
          handle: '@guest',
          email: '',
          avatar: '',
          role: 'buyer',
          itemsWonCount: 0,
          watchlistCount: 0,
          followingCount: 0,
          isSeller: false,
          selectedCategories: [],
        });
      }
      return;
    }

    let cancelled = false;
    (async () => {
      setAuthTokenGetter(getClerkToken);
      const serverProf = await fetchAuthoritativeProfile();
      if (cancelled) return;

      const derivedHandle = deriveHandleFromClerkUser(clerkUser);
      const primaryEmail = (clerkUser.primaryEmailAddress?.emailAddress || '').toLowerCase();
      const isKnownAdmin =
        derivedHandle.toLowerCase() === '@tr16945' || primaryEmail === 'tr16945@gmail.com';

      const fallbackUser: CurrentUser = {
        id: clerkUser.id,
        name:
          clerkUser.fullName ||
          [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ') ||
          derivedHandle.replace(/^@/, ''),
        handle: derivedHandle,
        email: primaryEmail,
        avatar: clerkUser.imageUrl || '',
        role: isKnownAdmin ? 'admin' : 'buyer',
        itemsWonCount: 0,
        watchlistCount: 0,
        followingCount: 0,
        isSeller: isKnownAdmin,
        isSellerVerified: isKnownAdmin,
        emailVerified: true,
        selectedCategories: [],
        buyerOnboardingCompleted: true,
        accountStatus: 'Active',
      };

      const resolvedUser =
        serverProf.ok && serverProf.profile ? serverProf.profile : fallbackUser;

      if (
        resolvedUser.accountStatus === 'Banned' ||
        resolvedUser.accountStatus === 'Suspended'
      ) {
        await clerkSignOut().catch(() => {});
        setRole('unauthenticated');
        setCurrentView('landing');
        showToast('Your Blaka account has been suspended or banned.', 'block');
        return;
      }

      setPendingVerifyEmail(null);
      setCurrentUser((prev) => ({ ...prev, ...resolvedUser }));
      setRole(resolvedUser.role);
      setCurrentView((prev) => {
        if (prev === 'login' || prev === 'signup') {
          if (resolvedUser.role === 'admin') return 'admin-dashboard';
          if (resolvedUser.role === 'seller') return 'seller-dashboard';
          if (resolvedUser.buyerOnboardingCompleted === false) return 'buyer-onboarding';
          return 'home';
        }
        if (
          resolvedUser.role === 'buyer' &&
          resolvedUser.buyerOnboardingCompleted === false &&
          prev !== 'admin-login' &&
          prev !== 'admin-dashboard' &&
          prev !== 'landing'
        ) {
          return 'buyer-onboarding';
        }
        return prev;
      });
      syncPlatformData();
    })();

    return () => {
      cancelled = true;
    };
  }, [clerkEnabled, clerkLoaded, clerkSignedIn, clerkUser?.id]);

  // Multi-client / cross-tab synchronization bus (Phase 4 Roadmap)
  useEffect(() => {
    const unsubscribe = liveSync.subscribe((event) => {
      if (event.type === 'GAVEL_DROPPED') {
        if (role !== 'seller') {
          setWonAuctionModal({
            isOpen: true,
            item: event.payload,
          });
          showToast(`🔨 GAVEL DROPPED — You won "${event.payload.title}"!`, 'celebration');
        }
      } else if (event.type === 'NEW_ITEM_LISTED') {
        if (event.payload?.item) {
          setInventory((prev) => {
            if (prev.some((it) => it.id === event.payload.item.id)) return prev;
            const updated = [event.payload.item, ...prev];
            try {
              localStorage.setItem(STORAGE_KEY_INVENTORY, JSON.stringify(updated));
            } catch (e) {}
            return updated;
          });
        }
      }
    });
    return unsubscribe;
  }, [role]);

  // Persist real (non-showcase) inventory, timed auctions, and streams to localStorage
  useEffect(() => {
    try {
      const realOnly = inventory.filter((item) => !isMarketingId(item.id));
      localStorage.setItem(STORAGE_KEY_INVENTORY, JSON.stringify(realOnly));
    } catch (e) {
      console.warn('Failed to persist inventory', e);
    }
  }, [inventory]);

  useEffect(() => {
    try {
      const realOnly = timedAuctions.filter((item) => !isMarketingId(item.id));
      localStorage.setItem(STORAGE_KEY_TIMED_AUCTIONS, JSON.stringify(realOnly));
    } catch (e) {
      console.warn('Failed to persist timed auctions', e);
    }
  }, [timedAuctions]);

  useEffect(() => {
    try {
      const realOnly = streams.filter((item) => !isMarketingId(item.id));
      localStorage.setItem(STORAGE_KEY_STREAMS, JSON.stringify(realOnly));
    } catch (e) {
      console.warn('Failed to persist streams', e);
    }
  }, [streams]);

  // Timed Auctions Bidding Handlers — Strictly requires authenticated user identity
  const handlePlaceTimedBid = async (
    auctionId: string,
    newBidAmount: number,
    bidderName: string
  ): Promise<boolean> => {
    const activeUser = currentUserRef.current;
    const hasRealUser = Boolean(
      activeUser?.id &&
        activeUser.id.trim().length > 0 &&
        activeUser.handle &&
        activeUser.handle !== '@guest'
    );
    if (role === 'unauthenticated' || !hasRealUser || Boolean(pendingVerifyEmailRef.current)) {
      handleRequireParticipationGate();
      return false;
    }
    const verifiedHandle = activeUser.handle.startsWith('@')
      ? activeUser.handle
      : `@${activeUser.handle}`;
    const res = await placeBid({
      auctionId,
      bidderHandle: verifiedHandle || bidderName,
      amountZar: newBidAmount,
      bidType: 'timed',
    });
    if (!res.success) {
      showToast(res.error || 'Could not place bid.', 'error');
      return false;
    }

    const winningHandle =
      res.highestBidder || (bidderName.startsWith('@') ? bidderName : currentUser.handle);
    setTimedAuctions((prev) => {
      const updated = prev.map((auction) => {
        if (auction.id === auctionId) {
          return {
            ...auction,
            currentBidZAR: res.currentBid ?? newBidAmount,
            highestBidder: winningHandle,
            bidsCount: auction.bidsCount + 1,
          };
        }
        return auction;
      });
      try {
        localStorage.setItem(STORAGE_KEY_TIMED_AUCTIONS, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    return true;
  };

  // Seller Inventory Handlers - Single source of truth (ZERO duplication across Buy Now vs Live Auction)
  const handleAddInventoryItem = (newItem: InventoryItem) => {
    const itemWithSeller: InventoryItem = {
      ...newItem,
      sellerHandle: newItem.sellerHandle || currentUser.handle || '@member',
    };

    setInventory((prev) => {
      const updated = [itemWithSeller, ...prev.filter((it) => it.id !== itemWithSeller.id)];
      try {
        localStorage.setItem(STORAGE_KEY_INVENTORY, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    saveInventoryItem(itemWithSeller).catch(() => {});

    // Broadcast newly listed item across open browser tabs / clients in real time
    liveSync.broadcast({
      type: 'NEW_ITEM_LISTED',
      payload: { item: itemWithSeller },
    });

    // If Sell Only, it goes live instantly in Curated Live Items (directly from inventory — no duplicate stream or auction created).
    // If Live Auction, SellerAddItem opens the pre-populated "Schedule a Live Show" modal so the seller schedules ONE real show with this item.
    if (itemWithSeller.listingType === 'sell-only') {
      showToast(`"${itemWithSeller.title}" is now live in Curated Live Items for Buy Now!`, 'storefront');
    }
  };

  // Called when seller publishes a real scheduled Live Show from SellerStudio ("Schedule a Live Show" modal)
  const handleShowScheduled = (scheduledStream: LiveStream) => {
    setStreams((prev) => {
      const attachedIds = new Set([
        scheduledStream.currentItem?.id,
        ...(scheduledStream.inventory || []).map((i) => i.id),
      ].filter(Boolean));
      const filtered = prev.filter(
        (s) => s.id !== scheduledStream.id && !(s.id.startsWith('stream_') && attachedIds.has(s.currentItem?.id))
      );
      const updatedStreams = [scheduledStream, ...filtered];
      try {
        localStorage.setItem(STORAGE_KEY_STREAMS, JSON.stringify(updatedStreams));
      } catch (e) {}
      return updatedStreams;
    });

    saveLiveStream(scheduledStream).catch(() => {});
    setActiveStream(scheduledStream);
  };

  const handleUpdateInventoryItem = (updatedItem: InventoryItem) => {
    setInventory((prev) => {
      const updated = prev.map((item) => (item.id === updatedItem.id ? updatedItem : item));
      try {
        localStorage.setItem(STORAGE_KEY_INVENTORY, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });

    // Persist to Neon inventory_items table
    updateInventoryItem(updatedItem.id, updatedItem).catch(() => {});

    // Update Curated Live Items streams matching this item
    setStreams((prev) => {
      const updatedStreams = prev.map((s) => {
        const isCurrent = s.currentItem?.id === updatedItem.id;
        const updatedInv = (s.inventory || []).map((it) => (it.id === updatedItem.id ? updatedItem : it));
        if (isCurrent) {
          const modStream: LiveStream = {
            ...s,
            streamTitle: `${updatedItem.title} Live Drop`,
            thumbnailUrl: updatedItem.imageUrl || s.thumbnailUrl,
            category: updatedItem.category,
            currentItem: {
              ...s.currentItem,
              title: updatedItem.title,
              price: updatedItem.price,
              startingBid: updatedItem.startingBidZAR || updatedItem.price,
              currentBid: updatedItem.startingBidZAR || updatedItem.price,
              imageUrl: updatedItem.imageUrl || s.currentItem.imageUrl,
              description: updatedItem.description || s.currentItem.description,
              listingType: updatedItem.listingType || s.currentItem.listingType,
              isDigital: updatedItem.type === 'Digital',
            },
            inventory: updatedInv,
          };
          saveLiveStream(modStream).catch(() => {});
          return modStream;
        }
        return { ...s, inventory: updatedInv };
      });
      try {
        localStorage.setItem(STORAGE_KEY_STREAMS, JSON.stringify(updatedStreams));
      } catch (e) {}
      return updatedStreams;
    });

    // Update Timed Auctions if this item is in timed auctions
    setTimedAuctions((prev) => {
      const updatedTimed = prev.map((a) => {
        if (a.id === updatedItem.id) {
          return {
            ...a,
            title: updatedItem.title,
            startingBidZAR: updatedItem.startingBidZAR || updatedItem.price,
            reservePriceZAR: updatedItem.reservePriceZAR || updatedItem.price,
            imageUrl: updatedItem.imageUrl,
            category: updatedItem.category,
            subcategory: updatedItem.subcategory || a.subcategory,
            description: updatedItem.description || a.description,
          };
        }
        return a;
      });
      try {
        localStorage.setItem(STORAGE_KEY_TIMED_AUCTIONS, JSON.stringify(updatedTimed));
      } catch (e) {}
      return updatedTimed;
    });

    showToast(`"${updatedItem.title}" updated in Catalog!`, 'check_circle');
  };

  const handleDeleteInventoryItem = async (itemId: string) => {
    const res = await deleteInventoryItem(itemId);
    if (!res.success && !itemId.startsWith('inv_')) {
      showToast(res.error || 'Permission denied: cannot delete this listing.', 'error');
      return;
    }
    setInventory((prev) => {
      const updated = prev.filter((item) => item.id !== itemId);
      try {
        localStorage.setItem(STORAGE_KEY_INVENTORY, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    showToast('Item deleted from inventory', 'delete');
  };

  // Scanner "List on Blaka" handler
  const handleListFromScanner = (res: ScanResultData) => {
    const title = res.mode === 'Collectibles' ? res.item_name : res.item_type;
    const rawPriceStr = res.mode === 'Collectibles' ? res.estimated_value : res.clearout_auction_start;
    const match = rawPriceStr.match(/(\d[\d,]*)/);
    const parsedPrice = match ? parseInt(match[1].replace(/,/g, ''), 10) : 350;

    const prefill = {
      title,
      price: parsedPrice,
      estimatedValue: res.mode === 'Collectibles' ? res.estimated_value : res.clearout_auction_start,
      imageUrl: res.imagePreview || '',
      description: `${res.hype_message} (Appraised via Blaka Gemini AI)`,
      category: res.mode === 'Clearout' ? 'Clearout' : 'The Spark',
      subcategory:
        res.mode === 'Clearout'
          ? (res as ClearoutScanResult).best_bundling_strategy
          : '3D & Physical Prototypes',
    };

    setPrefilledItem(prefill);

    if (role !== 'seller') {
      setIsSellerOnboardingPromptOpen(true);
    } else {
      setCurrentView('seller-add-item');
    }
  };

  const handleDismissPhonePrompt = () => {
    setIsPhonePromptOpen(false);
    if (isPostSignupFlowActive) {
      setIsPostSignupFlowActive(false);
      if (roleRef.current === 'buyer') {
        scheduleBecomeSellerPopup('buyer');
      }
    }
  };

  // Save own SA Phone Number (post-Signup modal or Account Settings)
  const handleSaveOwnPhone = async (phoneValue: string) => {
    const cleanPhone = phoneValue.trim();
    if (!cleanPhone) {
      showToast('Please enter a valid South African phone number', 'info');
      return;
    }
    setIsSavingPhone(true);
    const res = await saveProfileUpdates({ phone: cleanPhone });
    setIsSavingPhone(false);
    setCurrentUser((prev) => ({ ...prev, phone: res.profile?.phone || cleanPhone }));
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id || u.email === currentUser.email
          ? { ...u, phone: res.profile?.phone || cleanPhone }
          : u
      )
    );
    showToast(
      res.success ? 'Phone number saved to your Blaka profile!' : `Saved locally (${res.error})`,
      'check_circle'
    );
    handleDismissPhonePrompt();
  };

  // Admin moderation handlers (synced with Neon PostgreSQL & Brevo)
  const handleToggleBanUser = async (userId: string) => {
    const target = users.find((u) => u.id === userId);
    const nextStatus: 'Active' | 'Banned' = target?.status === 'Banned' ? 'Active' : 'Banned';
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u))
    );
    const res = await adminAction('update_user', { userId, status: nextStatus });
    showToast(
      res.ok
        ? `User account status updated to ${nextStatus} in Neon`
        : `Updated locally (${res.error || 'sync failed'})`,
      'gavel'
    );
  };

  const handleToggleApproveSeller = async (userId: string) => {
    const target = users.find((u) => u.id === userId);
    const nextApproved = !target?.approvedSeller;
    const nextRole = nextApproved ? 'seller' : 'buyer';
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              approvedSeller: nextApproved,
              role: nextApproved ? 'Seller' : 'Buyer',
            }
          : u
      )
    );
    const res = await adminAction('update_user', {
      userId,
      isSeller: nextApproved,
      isSellerVerified: nextApproved,
      role: nextRole,
    });
    showToast(
      res.ok
        ? `Seller privileges ${nextApproved ? 'approved' : 'revoked'} in Neon${nextApproved ? ' & approval email triggered via Brevo' : ''}`
        : `Updated locally (${res.error})`,
      'verified'
    );
  };

  const handleChangeUserRole = async (userId: string, newRole: 'Buyer' | 'Seller' | 'Admin') => {
    const dbRole = newRole.toLowerCase() as 'buyer' | 'seller' | 'admin';
    const isSellerFlag = dbRole === 'seller' || dbRole === 'admin';
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              role: newRole,
              approvedSeller: dbRole === 'seller' ? true : dbRole === 'buyer' ? false : u.approvedSeller,
            }
          : u
      )
    );
    const res = await adminAction('update_user', {
      userId,
      role: dbRole,
      isSeller: isSellerFlag,
      isSellerVerified: isSellerFlag,
    });
    showToast(
      res.ok ? `Updated role to ${newRole} in Neon` : `Role updated (${res.error})`,
      'admin_panel_settings'
    );
  };

  const handleIssueStrike = async (userId: string) => {
    const target = users.find((u) => u.id === userId);
    const nextStrikes = (target?.warningStrikes || 0) + 1;
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, warningStrikes: nextStrikes } : u))
    );
    const res = await adminAction('update_user', { userId, warningStrikes: nextStrikes });
    showToast(
      res.ok ? `Issued Strike #${nextStrikes} in Neon` : `Strike recorded (${res.error})`,
      'warning'
    );
  };

  const handleAdminUpdateUserPhone = async (userId: string, phone: string) => {
    const cleanPhone = phone.trim();
    if (userId === currentUser.id) {
      await handleSaveOwnPhone(cleanPhone);
      return;
    }
    const res = await adminAction('update_user', { userId, phone: cleanPhone });
    if (res.ok) {
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, phone: cleanPhone } : u)));
      showToast('Contact phone updated in Neon.', 'check_circle');
    } else {
      showToast(res.error || 'Could not update phone number.', 'error');
    }
  };

  const handleForceEndStream = async (streamId: string) => {
    setStreams((prev) =>
      prev.map((s) => (s.id === streamId ? { ...s, isLive: false } : s))
    );
    await endLiveStream(streamId);
    showToast('Live Broadcast Terminated by Admin', 'block');
  };

  // Storefront navigation
  const handleNavigateStorefront = (sellerId: string) => {
    setActiveStorefrontId(sellerId);
    setCurrentView('storefront');
  };

  // Open Tip Modal
  const handleOpenTipModal = (creatorName: string) => {
    setTipTargetCreator(creatorName);
    setIsTipModalOpen(true);
  };

  // Full-bleed standalone views (including independent full-view Seller Storefronts preserving seller's own theme!)
  const isFullBleedStandaloneView =
    currentView === 'landing' ||
    currentView === 'seller-landing' ||
    currentView === 'login' ||
    currentView === 'signup' ||
    currentView === 'admin-login' ||
    currentView === 'admin-dashboard' ||
    currentView === 'live-room' ||
    currentView === 'seller-live' ||
    currentView === 'storefront';

  // Legacy mobile bottom nav is superseded by WebStreamingShell's unified dark bottom bar across all devices
  const showMobileBottomNav = false;

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#000000] text-white font-sans antialiased selection:bg-[#CCFF00] selection:text-[#000000] relative">
      {/* Mobile AI Studio Preview Banner: one-tap access to standalone app with real camera permissions */}
      {typeof window !== 'undefined' && window.self !== window.top && currentView !== 'storefront' && (
        <div className="bg-gradient-to-r from-[#0A0A0A] via-[#10291A] to-[#14532D] text-white px-3 py-1.5 text-xs flex items-center justify-between z-50 border-b border-[#7CE84E]/25 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#7CE84E] shrink-0" />
            <span className="text-[11px] font-bold truncate text-neutral-200">
              Mobile Phone Access: Open full browser tab for real live camera streaming
            </span>
          </div>
          <a
            href={window.location.href}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-0.5 bg-[#7CE84E] hover:bg-white active:scale-95 text-[#0A0A0A] font-black text-[10px] uppercase rounded-full shadow-xs shrink-0 flex items-center gap-1 transition-all"
          >
            <span>Open Real Camera ↗</span>
          </a>
        </div>
      )}

      {/* Main View Display Area (Unified Pure-Black Collapsible Streaming Shell on all non-standalone pages & all devices) */}
      <Suspense
        fallback={
          <div className="flex-1 flex items-center justify-center bg-[#000000]">
            <div className="w-8 h-8 rounded-full border-3 border-[#7CE84E]/20 border-t-[#7CE84E] animate-spin" />
          </div>
        }
      >
      <WebStreamingShell
        enabled={!isFullBleedStandaloneView}
        activeTab={webStreamingTab}
        onChangeTab={setWebStreamingTab}
        activeAppView={currentView}
        onBack={goBack}
        focusedLiveStreamId={focusedLiveStreamId}
        onClearFocusedLiveStream={() => setFocusedLiveStreamId(null)}
        initialMacroCategory={pendingFooterMacroCategory}
        onClearInitialMacroCategory={() => setPendingFooterMacroCategory(null)}
        streams={streams}
        inventory={inventory}
        timedAuctions={timedAuctions}
        currentUser={currentUser}
        role={role}
        onSelectStream={handleSelectStream}
        onNavigateStorefront={handleNavigateStorefront}
        onRouteToCheckout={handleRouteToCheckout}
        onNavigate={(v) => setCurrentView(v)}
        onOpenBecomeSellerModal={() => setCurrentView('seller-landing')}
        onOpenLogin={openLogin}
        onOpenSignup={openSignup}
        onSignOut={handleSignOut}
        showToast={showToast}
      >
      <main className="flex-1 overflow-hidden relative flex flex-col">
        {role === 'buyer' &&
          currentUser.buyerOnboardingCompleted === false &&
          currentView !== 'buyer-onboarding' &&
          currentView !== 'landing' &&
          currentView !== 'login' &&
          currentView !== 'signup' &&
          currentView !== 'admin-login' && (
            <div className="bg-[#000000] border-b border-white/10 text-white px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[16px] text-[#CCFF00] shrink-0">
                  verified_user
                </span>
                <span className="font-bold">
                  Email Verified! Complete your quick 3-step Buyer Onboarding before bidding &amp; buying.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCurrentView('buyer-onboarding')}
                className="px-3 py-1 rounded-full bg-[#CCFF00] hover:bg-white text-[#000000] font-black text-[11px] transition-colors cursor-pointer shrink-0"
              >
                Complete Buyer Onboarding
              </button>
            </div>
          )}
        {role === 'buyer' &&
          currentUser.sellerApplicationStatus === 'admin_verified' &&
          !currentUser.sellerOnboardingCompleted &&
          currentView !== 'seller-onboarding' &&
          currentView !== 'buyer-onboarding' &&
          currentView !== 'landing' && (
            <div className="bg-[#8941FF] text-white px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[16px] text-[#CCFF00] shrink-0">
                  storefront
                </span>
                <span className="font-bold">
                  Admin Verified your Seller Application! Finish Seller Onboarding to unlock Seller Studio.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCurrentView('seller-onboarding')}
                className="px-3 py-1 rounded-full bg-[#CCFF00] hover:bg-white text-[#000000] font-black text-[11px] transition-colors cursor-pointer shrink-0"
              >
                Start Seller Onboarding
              </button>
            </div>
          )}
        {/* ========================================================= */}
        {/* 0A. APK NATIVE WELCOME SCREEN (3-Mascot Bounce -> BLAKA Logo) */}
        {/* ========================================================= */}
        {IS_ANDROID_NATIVE_APP && currentView === 'landing' && (
          <div className="h-full w-full overflow-hidden">
            <AndroidWelcomeSlideshow
              onQuickTour={() => {
                setWebStreamingTab('feed');
                setCurrentView('home');
              }}
              onSignIn={openLogin}
              onSignUp={openSignup}
            />
          </div>
        )}

        {/* ========================================================= */}
        {/* 0B. UNIFIED WEB LANDING & ONBOARDING VIEWS                */}
        {/* ========================================================= */}
        {((currentView === 'landing' && !IS_ANDROID_NATIVE_APP) ||
          currentView === 'role-select' ||
          currentView === 'buyer-onboarding') && (
          <div className="h-full w-full overflow-y-auto">
            <OnboardingFlow
              currentView={currentView}
              onNavigate={(v) => {
                if (v === 'seller-onboarding' || v === 'seller-landing') {
                  setCurrentView('seller-landing');
                  return;
                }
                setCurrentView(v);
              }}
              onSetRole={(newR) => {
                setRole(newR);
                setCurrentUser((prev) => ({
                  ...prev,
                  role: newR === 'seller' ? 'seller' : 'buyer',
                  isSeller: newR === 'seller',
                }));
              }}
              showToast={showToast}
              onOpenLogin={openLogin}
              onOpenSignup={openSignup}
              streams={streams}
              onSelectStream={handleSelectStream}
              onSelectCategory={(macroId) => {
                setPendingFooterMacroCategory(macroId);
                setWebStreamingTab('shop');
                setCurrentView('home');
              }}
              onOpenWebTab={(tab) => {
                setWebStreamingTab(tab);
                setCurrentView('home');
              }}
              currentUser={currentUser}
              onCompleteBuyerOnboarding={handleCompleteBuyerOnboarding}
              onSignOut={handleSignOut}
              platformReviews={platformReviews}
              platformAverageRating={platformAverageRating}
              onOpenRateBlaka={() => setIsRateBlakaModalOpen(true)}
            />
          </div>
        )}

        {/* Dedicated Whatnot-Style Seller Landing Page */}
        {currentView === 'seller-landing' && (
          <div className="h-full w-full overflow-y-auto bg-[#000000]">
            <SellerLandingPage
              currentUser={currentUser}
              isAuthenticated={role !== 'unauthenticated' && Boolean(currentUser?.id)}
              isVerifiedSeller={
                role !== 'unauthenticated' && (role === 'seller' || Boolean(currentUser?.isSeller))
              }
              onStartSellerWizard={() => setIsBecomeSellerModalOpen(true)}
              onOpenSellerStudio={() => setCurrentView('seller-dashboard')}
              onBack={() => setCurrentView(role === 'unauthenticated' ? 'landing' : 'home')}
              onOpenLogin={openLogin}
            />
          </div>
        )}

        {/* Dedicated Full Page Login & Signup Screens */}
        {(currentView === 'login' || currentView === 'signup') && (
          <div className="h-full w-full overflow-y-auto">
            <AuthPage
              initialTab={currentView === 'signup' ? 'signup' : 'login'}
              initialRecoveryMode={authRecoveryMode}
              authRedirectBanner={authRedirectBanner}
              onClearRedirectBanner={() => setAuthRedirectBanner(null)}
              onRecoveryComplete={() => setAuthRecoveryMode(false)}
              onNavigate={(v) => setCurrentView(v)}
              onLoginSuccess={handleLoginSuccess}
              onPendingVerificationChange={setPendingVerifyEmail}
              onGuestAccess={handleEnterGuestAccess}
              showToast={showToast}
            />
          </div>
        )}

        {/* Dedicated Orders & Parcels View */}
        {currentView === 'orders' && (
          <div className="h-full w-full overflow-y-auto">
            <PurchasesPage
              onNavigate={(v) => setCurrentView(v)}
              showToast={showToast}
            />
          </div>
        )}

        {/* Dead Link Prevention Fallback */}
        {currentView === 'coming-soon' && (
          <div className="h-full w-full overflow-y-auto">
            <ComingSoonView
              onBack={() => setCurrentView('home')}
            />
          </div>
        )}

        {/* ========================================================= */}
        {/* 1. CORE STREAMING SHELL HANDLES 'home' DIRECTLY ABOVE     */}
        {/* ========================================================= */}

        {/* Creatives Explore View (Matching attached image_287238cb.png) */}
        {currentView === 'creatives-explore' && (
          <div className="h-full w-full overflow-y-auto">
            <CreativesExploreView
              onBack={() => setCurrentView('home')}
              onNavigate={(v) => setCurrentView(v)}
              onSelectStream={handleSelectStream}
              onRouteToCheckout={handleRouteToCheckout}
              showToast={showToast}
              timedAuctions={timedAuctions}
              canParticipate={canParticipateInAuctions}
              onRequireVerificationOrAuth={handleRequireParticipationGate}
            />
          </div>
        )}

        {/* Timed / Scheduled Auctions View */}
        {currentView === 'timed-auctions' && (
          <div className="h-full w-full overflow-y-auto">
            <TimedAuctions
              timedAuctions={timedAuctions}
              currentUserHandle={currentUser.handle}
              joinedAuctionIds={joinedAuctionIds}
              hasRegisteredCard={registeredCards.length > 0}
              onRequestJoinAuction={requireAuctionJoinAndCard}
              onPlaceBid={handlePlaceTimedBid}
              onWinAuction={handleRouteToCheckout}
              onNavigateHome={goBack}
              onNavigateStorefront={handleNavigateStorefront}
              showToast={showToast}
              isSeller={role === 'seller'}
              onOpenCreateTimedAuction={() => setCurrentView('seller-add-item')}
            />
          </div>
        )}

        {/* Public Seller Storefront View */}
        {currentView === 'storefront' && (
          <div className="h-full w-full overflow-y-auto">
            <StorefrontView
              sellerId={activeStorefrontId}
              currentUser={currentUser}
              currentUserHandle={currentUser.handle}
              inventory={inventory}
              streams={streams}
              onBack={goBack}
              onSelectStream={handleSelectStream}
              onRouteToCheckout={handleRouteToCheckout}
              onOpenTipModal={handleOpenTipModal}
              onNavigateInbox={() => setCurrentView('inbox')}
              onOpenCustomizeStorefront={() => setCurrentView('seller-storefront-builder')}
              onOpenItemAnalytics={(itemId) => {
                setSelectedAnalyticsItemId(itemId || null);
                setCurrentView('seller-analytics');
              }}
              showToast={showToast}
              canParticipate={canParticipateInAuctions}
              onRequireVerificationOrAuth={handleRequireParticipationGate}
            />
          </div>
        )}

        {/* Scanner View */}
        {currentView === 'scanner' && (
          <div className="h-full w-full overflow-y-auto">
            <ScannerView
              onBack={goBack}
              onScanComplete={(res) => {
                setScanResult(res);
                setCurrentView('scan-result');
                showToast('Valuation analysis completed!', 'auto_awesome');
              }}
              showToast={showToast}
            />
          </div>
        )}

        {/* Scan Result View */}
        {currentView === 'scan-result' && scanResult && (
          <div className="h-full w-full overflow-y-auto">
            <ResultView
              result={scanResult}
              onBack={() => setCurrentView('scanner')}
              onListAuction={handleListFromScanner}
              isSeller={role === 'seller'}
            />
          </div>
        )}

        {/* Browse Page */}
        {currentView === 'browse' && (
          <div className="h-full w-full overflow-y-auto">
            <BrowsePage
              onNavigate={(v) => setCurrentView(v)}
              showToast={showToast}
              onSelectStream={handleSelectStream}
              streams={streams}
            />
          </div>
        )}

        {/* Inbox Page */}
        {currentView === 'inbox' && (
          <div className="h-full w-full overflow-y-auto">
            <InboxPage
              onNavigate={(v) => setCurrentView(v)}
              showToast={showToast}
              currentUser={currentUser}
            />
          </div>
        )}

        {/* Live Room */}
        {currentView === 'live-room' && (
          <div className="h-full w-full">
            <BuyerLiveRoom
              stream={
                activeStream
                  ? activeStream.inventory && activeStream.inventory.length > 0
                    ? activeStream
                    : {
                        ...activeStream,
                        inventory: inventory.filter((inv) => {
                          const streamHandle = (activeStream.creatorHandle || '')
                            .replace(/^@/, '')
                            .toLowerCase();
                          const invHandle = (inv.sellerHandle || '')
                            .replace(/^@/, '')
                            .toLowerCase();
                          return Boolean(streamHandle && invHandle && streamHandle === invHandle);
                        }),
                      }
                  : null
              }
              allStreams={streams}
              currentUser={{
                id: currentUser.id,
                name: currentUser.name,
                handle: currentUser.handle,
              }}
              isJoined={Boolean(activeStream && joinedAuctionIds.includes(activeStream.id))}
              hasRegisteredCard={registeredCards.length > 0}
              canParticipate={canParticipateInAuctions}
              onRequireVerificationOrAuth={handleRequireParticipationGate}
              onRequestJoinAuction={requireAuctionJoinAndCard}
              onSelectStream={handleSelectStream}
              onBackToHome={goBack}
              onRouteToCheckout={handleRouteToCheckout}
              onOpenWinnerSellerChat={handleOpenWinnerSellerChat}
              showToast={showToast}
            />
          </div>
        )}

        {/* Checkout */}
        {currentView === 'checkout' && (
          <div className="h-full w-full overflow-y-auto">
            <BuyerCheckout
              item={wonItem}
              buyerName={currentUser.name}
              buyerHandle={currentUser.handle}
              onConfirmAndPay={handleCheckoutPaid}
              onBackToHome={goBack}
              onBackToLiveStream={goBack}
              onOpenWinnerSellerChat={handleOpenWinnerSellerChat}
              showToast={showToast}
            />
          </div>
        )}

        {/* Profile Page */}
        {currentView === 'profile' && (
          <div className="h-full w-full overflow-y-auto">
            <ProfilePage
              currentUser={currentUser}
              onNavigateHome={goBack}
              onNavigate={(v) => setCurrentView(v)}
              onBecomeSeller={() => setCurrentView('seller-onboarding')}
              onOpenRateBlaka={() => setIsRateBlakaModalOpen(true)}
              showToast={showToast}
            />
          </div>
        )}

        {/* Become a Seller Onboarding */}
        {currentView === 'seller-onboarding' && (
          <div className="h-full w-full overflow-y-auto">
            <BecomeSellerPage
              currentUser={currentUser}
              onNavigate={(v) => setCurrentView(v)}
              showToast={showToast}
              onBecomeSeller={handleBecomeSeller}
              onApplySeller={handleApplySeller}
              onCompleteSellerOnboarding={handleCompleteSellerOnboarding}
              onRefreshProfile={handleRefreshProfile}
            />
          </div>
        )}

        {/* Refer Friends */}
        {currentView === 'refer-friends' && (
          <div className="h-full w-full overflow-y-auto">
            <ReferFriendsPage
              currentUser={currentUser}
              onNavigate={(v) => setCurrentView(v)}
              showToast={showToast}
            />
          </div>
        )}

        {/* Payments & Shipping */}
        {currentView === 'payments-shipping' && (
          <div className="h-full w-full overflow-y-auto">
            <PaymentsShippingPage
              currentUser={currentUser}
              registeredCards={registeredCards}
              onAddCard={handleAddCard}
              onSetDefaultCard={handleSetDefaultCard}
              onDeleteCard={handleDeleteCard}
              onSaveProfile={handleSaveProfile}
              onNavigate={(v) => setCurrentView(v)}
              showToast={showToast}
            />
          </div>
        )}

        {/* Saved Items */}
        {currentView === 'saved' && (
          <div className="h-full w-full overflow-y-auto">
            <SavedPage
              onNavigate={(v) => setCurrentView(v)}
              showToast={showToast}
            />
          </div>
        )}

        {/* Offers */}
        {currentView === 'offers' && (
          <div className="h-full w-full overflow-y-auto">
            <OffersPage
              onNavigate={(v) => setCurrentView(v)}
              showToast={showToast}
            />
          </div>
        )}

        {/* Purchases */}
        {currentView === 'purchases' && (
          <div className="h-full w-full overflow-y-auto">
            <PurchasesPage
              onNavigate={(v) => setCurrentView(v)}
              showToast={showToast}
            />
          </div>
        )}

        {/* Account Health */}
        {currentView === 'account-health' && (
          <div className="h-full w-full overflow-y-auto">
            <AccountHealthPage
              onNavigate={(v) => setCurrentView(v)}
              showToast={showToast}
            />
          </div>
        )}

        {/* Friends */}
        {currentView === 'friends' && (
          <div className="h-full w-full overflow-y-auto">
            <FriendsPage
              onNavigate={(v) => setCurrentView(v)}
              showToast={showToast}
            />
          </div>
        )}

        {/* Account Settings */}
        {(currentView === 'account-settings' || currentView === 'profile-details') && (
          <div className="h-full w-full overflow-y-auto">
            <AccountSettingsPage
              onNavigate={(v) => setCurrentView(v)}
              showToast={showToast}
              currentUser={currentUser}
              onSavePhone={handleSaveOwnPhone}
              onSaveProfile={handleSaveProfile}
              onDeleteAccount={handleDeleteOwnAccount}
            />
          </div>
        )}

        {/* Help & Legal */}
        {currentView === 'help-legal' && (
          <div className="h-full w-full overflow-y-auto">
            <HelpLegalPage
              onNavigate={(v) => setCurrentView(v)}
              showToast={showToast}
            />
          </div>
        )}

        {/* ========================================================= */}
        {/* 2. SELLER ROLE VIEWS (SELLER STUDIO — UNIFIED 7-COLOR DARK THEME) */}
        {/* ========================================================= */}
        {(currentView === 'seller-dashboard' ||
          currentView === 'seller-studio' ||
          currentView === 'seller-inventory' ||
          currentView === 'seller-orders' ||
          currentView === 'seller-analytics' ||
          currentView === 'seller-storefront-builder') && (
          <div className="h-full w-full overflow-y-auto blaka-dark-page-host bg-[#000000] text-white">
            <SellerStudio
              inventory={inventory}
              upcomingDrops={upcomingDrops}
              currentUser={currentUser}
              currentUserHandle={currentUser.handle}
              currentUserName={currentUser.name}
              onSaveStorefront={handleSaveProfile}
              initialTab={
                currentView === 'seller-inventory'
                  ? 'inventory'
                  : currentView === 'seller-orders'
                  ? 'orders'
                  : currentView === 'seller-analytics'
                  ? 'analytics'
                  : currentView === 'seller-storefront-builder'
                  ? 'storefront-builder'
                  : 'overview'
              }
              initialAnalyticsItemId={selectedAnalyticsItemId}
              pendingScheduleItem={pendingScheduleItem}
              onClearPendingScheduleItem={() => setPendingScheduleItem(null)}
              onShowScheduled={handleShowScheduled}
              onOpenAddItem={() => setCurrentView('seller-add-item')}
              onAddItem={handleAddInventoryItem}
              onUpdateItem={handleUpdateInventoryItem}
              onDeleteItem={handleDeleteInventoryItem}
              onGoLiveNow={() => setIsLiveStreamTestModalOpen(true)}
              onPreviewStorefront={() => handleNavigateStorefront(currentUser.handle.replace(/^@/, '') || currentUser.id)}
              onNavigateHome={goBack}
              showToast={showToast}
            />
          </div>
        )}

        {/* Host Live Stream */}
        {currentView === 'seller-live' && (
          <div className="h-full w-full">
            <SellerLiveStream
              inventory={inventory}
              currentUserHandle={currentUser.handle}
              currentUserName={currentUser.name}
              onEndStream={() => setCurrentView('seller-dashboard')}
              showToast={showToast}
              onAuctionSold={handleAuctionSoldBySeller}
            />
          </div>
        )}

        {/* Add Item to Seller Inventory */}
        {currentView === 'seller-add-item' && (
          <div className="h-full w-full overflow-y-auto blaka-dark-page-host bg-[#000000] text-white">
            <SellerAddItem
              initialData={prefilledItem}
              onAddItem={(newItem) => {
                const enrichedItem: InventoryItem = {
                  ...newItem,
                  sellerHandle: newItem.sellerHandle || currentUser.handle || '@member',
                };
                handleAddInventoryItem(enrichedItem);
                setPrefilledItem(null);
                setRole('seller');
                if (enrichedItem.listingType === 'auction') {
                  // Live Auction: immediately open pre-populated "Schedule a Live Show" modal in Seller Studio
                  setPendingScheduleItem(enrichedItem);
                  setCurrentView('seller-dashboard');
                } else {
                  // Sell Only: goes live instantly — no scheduling window needed
                  setPendingScheduleItem(null);
                  setCurrentView('seller-inventory');
                }
              }}
              onCancel={() => {
                setPrefilledItem(null);
                setCurrentView(role === 'seller' ? 'seller-inventory' : 'home');
              }}
              showToast={showToast}
            />
          </div>
        )}

        {/* ========================================================= */}
        {/* 3. ADMIN ROLE VIEWS (Dedicated Admin Portal Auth + RWR Dashboard) */}
        {/* ========================================================= */}
        {(currentView === 'admin-login' || (currentView === 'admin-dashboard' && role !== 'admin')) && (
          <div className="h-full w-full overflow-y-auto">
            <AdminLoginPage
              onNavigate={(v) => setCurrentView(v)}
              onAdminLoginSuccess={(adminUser) => {
                handleLoginSuccess(adminUser, 'admin', { isNewSignup: false });
              }}
              showToast={showToast}
            />
          </div>
        )}

        {currentView === 'admin-dashboard' && role === 'admin' && (
          <div className="h-full w-full overflow-y-auto blaka-dark-page-host bg-[#000000] text-white">
            <AdminDashboard
              users={users}
              streams={streams}
              inventoryCount={inventory.length}
              timedAuctionsCount={timedAuctions.length}
              currentUser={currentUser}
              onSaveProfile={handleSaveProfile}
              onToggleBanUser={handleToggleBanUser}
              onToggleApproveSeller={handleToggleApproveSeller}
              onChangeUserRole={handleChangeUserRole}
              onIssueStrike={handleIssueStrike}
              onUpdateUserPhone={handleAdminUpdateUserPhone}
              onRefreshUsers={syncPlatformData}
              onForceEndStream={handleForceEndStream}
              onNavigateHome={goBack}
              onOpenAccount={() => setIsProfileModalOpen(true)}
              onSignOut={handleSignOut}
              showToast={showToast}
            />
          </div>
        )}

        {/* Dedicated Standalone AI Agent Studio View */}
        {currentView === 'ai-agents' && (
          <div className="h-full w-full overflow-y-auto blaka-dark-page-host bg-[#000000] text-white">
            <DigitalOpsLab
              onBackToAdmin={() => setCurrentView(role === 'admin' ? 'admin-dashboard' : 'admin-login')}
              showToast={showToast}
            />
          </div>
        )}

        {/* ========================================================= */}
        {/* 4. FOOTER INFORMATION & LEGAL PAGES (UNIFIED DARK THEME)  */}
        {/* ========================================================= */}
        {currentView === 'help-center' && (
          <div className="h-full w-full overflow-y-auto blaka-dark-page-host bg-[#000000] text-white">
            <HelpCenter
              onBack={() => setCurrentView('home')}
              onNavigateContact={() => setCurrentView('contact-us')}
            />
          </div>
        )}

        {currentView === 'ai-scanner-guide' && (
          <div className="h-full w-full overflow-y-auto blaka-dark-page-host bg-[#000000] text-white">
            <AIScannerGuide
              onBack={() => setCurrentView('home')}
              onOpenScanner={() => setCurrentView('scanner')}
            />
          </div>
        )}

        {currentView === 'buyer-protection' && (
          <div className="h-full w-full overflow-y-auto blaka-dark-page-host bg-[#000000] text-white">
            <BuyerProtection
              onBack={() => setCurrentView('home')}
              onOpenDispute={() => setCurrentView('contact-us')}
            />
          </div>
        )}

        {currentView === 'contact-us' && (
          <div className="h-full w-full overflow-y-auto blaka-dark-page-host bg-[#000000] text-white">
            <ContactUs
              onBack={() => setCurrentView('home')}
              onShowToast={showToast}
            />
          </div>
        )}

        {currentView === 'about-us' && (
          <div className="h-full w-full overflow-y-auto blaka-dark-page-host bg-[#000000] text-white">
            <AboutUs onBack={() => setCurrentView('home')} />
          </div>
        )}

        {currentView === 'careers' && (
          <div className="h-full w-full overflow-y-auto blaka-dark-page-host bg-[#000000] text-white">
            <Careers
              onBack={() => setCurrentView('home')}
              onShowToast={showToast}
            />
          </div>
        )}

        {currentView === 'press' && (
          <div className="h-full w-full overflow-y-auto blaka-dark-page-host bg-[#000000] text-white">
            <Press
              onBack={() => setCurrentView('home')}
              onShowToast={showToast}
            />
          </div>
        )}

        {currentView === 'terms-of-service' && (
          <div className="h-full w-full overflow-y-auto blaka-dark-page-host bg-[#000000] text-white">
            <TermsOfService onBack={() => setCurrentView('home')} />
          </div>
        )}

        {currentView === 'privacy-policy' && (
          <div className="h-full w-full overflow-y-auto blaka-dark-page-host bg-[#000000] text-white">
            <PrivacyPolicy onBack={() => setCurrentView('home')} />
          </div>
        )}

        {/* Universal Fallback to prevent blank screen if an unknown route is accessed */}
        {![
          'landing',
          'login',
          'signup',
          'admin-login',
          'role-select',
          'buyer-onboarding',
          'seller-landing',
          'seller-onboarding',
          'orders',
          'coming-soon',
          'home',
          'creatives-explore',
          'timed-auctions',
          'storefront',
          'scanner',
          'scan-result',
          'browse',
          'inbox',
          'live-room',
          'checkout',
          'profile',
          'refer-friends',
          'payments-shipping',
          'saved',
          'offers',
          'purchases',
          'account-health',
          'friends',
          'account-settings',
          'profile-details',
          'help-legal',
          'help-center',
          'ai-scanner-guide',
          'buyer-protection',
          'contact-us',
          'about-us',
          'careers',
          'press',
          'terms-of-service',
          'privacy-policy',
          'seller-dashboard',
          'seller-studio',
          'seller-inventory',
          'seller-orders',
          'seller-analytics',
          'seller-storefront-builder',
          'seller-live',
          'seller-add-item',
          'admin-dashboard',
          'ai-agents',
        ].includes(currentView) && (
          <div className="h-full w-full overflow-y-auto">
            <ComingSoonView onBack={() => setCurrentView('home')} />
          </div>
        )}
      </main>
      </WebStreamingShell>

      {/* Expanded Step-by-Step Seller Registration & Conversion Modal */}
      <SellerOnboardingWizardModal
        isOpen={isBecomeSellerModalOpen}
        onClose={() => setIsBecomeSellerModalOpen(false)}
        currentUser={currentUser}
        isAuthenticated={role !== 'unauthenticated' && Boolean(currentUser?.id)}
        onCompleteFullSellerSetup={handleCompleteFullSellerSetup}
        showToast={showToast}
      />

      {/* ========================================================= */}
      {/* 4. PROFILE MODEL MENU DRAWER */}
      {/* ========================================================= */}
      {isProfileModalOpen && (
        <ProfilePage
          isModal={true}
          currentUser={currentUser}
          onCloseModal={() => setIsProfileModalOpen(false)}
          onNavigateHome={() => {
            setCurrentView('home');
            setIsProfileModalOpen(false);
          }}
          onNavigate={(targetView) => {
            setCurrentView(targetView);
            setIsProfileModalOpen(false);
          }}
          onBecomeSeller={() => {
            setCurrentView('seller-onboarding');
            setIsProfileModalOpen(false);
          }}
          onSignOut={handleSignOut}
          onOpenRateBlaka={() => {
            setIsProfileModalOpen(false);
            setIsRateBlakaModalOpen(true);
          }}
          showToast={showToast}
        />
      )}

      {/* Platform Rate & Review Blaka Modal */}
      {isRateBlakaModalOpen && (
        <PlatformReviewsModal
          isOpen={isRateBlakaModalOpen}
          onClose={() => setIsRateBlakaModalOpen(false)}
          currentUser={currentUser}
          showToast={showToast}
          onReviewSubmitted={(review) => {
            setPlatformReviews((prev) => {
              const next = [review, ...prev.filter((r) => r.id !== review.id)];
              const avg =
                next.length > 0
                  ? Math.round((next.reduce((acc, r) => acc + r.rating, 0) / next.length) * 10) / 10
                  : 0;
              setPlatformAverageRating(avg);
              return next;
            });
          }}
        />
      )}

      {/* Tip Modal */}
      {isTipModalOpen && (
        <TipModal
          isOpen={isTipModalOpen}
          onClose={() => setIsTipModalOpen(false)}
          creatorName={tipTargetCreator}
          onTipSuccess={(amt) => showToast(`Sent ${amt} tip to ${tipTargetCreator}!`, 'volunteer_activism')}
        />
      )}

      {/* Navigation Drawer Menu (Image 4 exact replica) */}
      <NavDrawer
        isOpen={isNavDrawerOpen}
        onClose={() => setIsNavDrawerOpen(false)}
        onNavigate={(v) => setCurrentView(v)}
        showToast={showToast}
        onOpenLogin={openLogin}
        onOpenSignup={openSignup}
        isAuthenticated={role !== 'unauthenticated'}
        role={role}
        onRoleChange={handleRoleChange}
      />

      {/* Buyer's "You Won" Modal Triggered when Seller marks auction as sold */}
      {wonAuctionModal?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white text-[#0D0F14] border border-neutral-200 rounded-3xl p-6 sm:p-7 max-w-sm w-full text-center shadow-2xl space-y-4">
            <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto text-3xl shadow-xs">
              🏆
            </div>

            <div>
              <span className="text-[10px] font-black uppercase text-[#14532D] tracking-widest block">
                GAVEL DROPPED — YOU WON
              </span>
              <h3 className="text-xl font-black text-[#0D0F14] mt-1">
                Auction Lot Claimed
              </h3>
              <p className="text-xs text-neutral-600 mt-1">
                Winning bid accepted for <strong className="text-emerald-700 font-mono tabular-nums">R {wonAuctionModal.item.price.toLocaleString()}</strong>.
              </p>
            </div>

            <div className="p-3 bg-[#F7F8FA] rounded-2xl border border-neutral-200 flex items-center gap-3 text-left">
              <img
                src={wonAuctionModal.item.imageUrl}
                alt={wonAuctionModal.item.title}
                className="w-14 h-14 rounded-xl object-cover border border-neutral-200 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-wider block">
                  {wonAuctionModal.item.sellerName}
                </span>
                <h4 className="text-xs font-black text-[#0D0F14] truncate">{wonAuctionModal.item.title}</h4>
                <span className="text-xs font-black text-emerald-700 font-mono tabular-nums block mt-0.5">
                  R {wonAuctionModal.item.price.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={() => {
                  const won = wonAuctionModal.item;
                  setWonAuctionModal(null);
                  handleRouteToCheckout({
                    streamId: won.streamId,
                    title: won.title,
                    price: won.price,
                    sellerName: won.sellerName,
                    sellerHandle: won.sellerHandle,
                    imageUrl: won.imageUrl,
                    isDigital: won.isDigital,
                  });
                }}
                className="w-full py-3.5 px-6 rounded-full bg-[#14532D] hover:bg-[#0A0A0A] active:scale-95 text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md flex items-center justify-center gap-2"
              >
                <span>Proceed to Escrow Checkout</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>

              <button
                onClick={() => setWonAuctionModal(null)}
                className="w-full py-2.5 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sign Up & Login Interactive Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialTab={authModalTab}
        onLoginSuccess={handleLoginSuccess}
        onBrowseDrops={() => setCurrentView('home')}
        onPendingVerificationChange={setPendingVerifyEmail}
        onGuestAccess={handleEnterGuestAccess}
        showToast={showToast}
      />

      {/* ========================================================= */}
      {/* TIMED AUCTIONS BURGER MENU MODAL (Blaka Clean Light Theme) */}
      {/* ========================================================= */}
      {isTimedAuctionsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white text-[#0D0F14] rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-neutral-200 overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-neutral-200 flex items-center justify-between shrink-0 bg-[#F7F8FA]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#14532D]/10 text-[#14532D] flex items-center justify-center border border-[#14532D]/25">
                  <span className="material-symbols-outlined text-[19px]">schedule</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-black tracking-tight text-[#0D0F14]">
                      Timed Auctions
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-red-50 text-[#FF1E1E] border border-red-200 text-[10px] font-black uppercase">
                      Live Clocks
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 font-medium">
                    Scheduled drop deadlines with real-time bidding &amp; escrow guarantee.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsTimedAuctionsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white hover:bg-neutral-200 border border-neutral-200 text-neutral-600 hover:text-black flex items-center justify-center text-sm cursor-pointer transition-colors"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {/* Modal Content / Lots List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 divide-y divide-neutral-200">
              {timedAuctions.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <span className="material-symbols-outlined text-4xl text-neutral-300">gavel</span>
                  <p className="text-sm font-black text-neutral-900">No Timed Auctions Live Right Now</p>
                  <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                    Real timed auction lots published by Blaka sellers will appear here automatically.
                  </p>
                </div>
              ) : (
                timedAuctions.map((auction) => {
                  const reserveMet = auction.reservePriceZAR
                    ? auction.currentBidZAR >= auction.reservePriceZAR
                    : true;
                  const isLotJoined =
                    joinedAuctionIds.includes(auction.id) && registeredCards.length > 0;
                  return (
                    <div
                      key={auction.id}
                      className="pt-3.5 first:pt-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 group"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <div className="relative shrink-0">
                          <img
                            src={auction.imageUrl}
                            alt={auction.title}
                            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-neutral-200 group-hover:border-neutral-400 transition-colors"
                          />
                          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-black/85 backdrop-blur-xs text-[9px] font-mono font-bold text-amber-300">
                            {auction.timeLeftFormatted || 'Active'}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">
                              {auction.sellerHandle}
                            </span>
                            <span className="text-[10px] text-neutral-300">•</span>
                            <span
                              className={`text-[10px] font-black uppercase ${
                                reserveMet ? 'text-emerald-700' : 'text-neutral-500'
                              }`}
                            >
                              {reserveMet ? 'Reserve Met' : 'Reserve In Progress'}
                            </span>
                            <span
                              className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full ${
                                isLotJoined
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {isLotJoined ? 'Joined ✓' : 'Join & Card Req.'}
                            </span>
                          </div>

                          <h4 className="text-sm font-black text-[#0D0F14] truncate group-hover:text-[#14532D] transition-colors">
                            {auction.title}
                          </h4>

                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-base font-black font-mono tabular-nums text-emerald-700">
                              R {auction.currentBidZAR.toLocaleString()}
                            </span>
                            <span className="text-[11px] text-neutral-500 font-medium">
                              ({auction.bidsCount} bids)
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                        <button
                          onClick={async () => {
                            const runBid = async () => {
                              const nextBid = auction.currentBidZAR + 100;
                              const ok = await handlePlaceTimedBid(auction.id, nextBid, currentUser.handle);
                              if (ok) {
                                showToast(`Placed R${nextBid.toLocaleString()} bid on ${auction.title}!`, 'gavel');
                              }
                            };
                            if (
                              !requireAuctionJoinAndCard(
                                {
                                  id: auction.id,
                                  title: auction.title,
                                  sellerHandle: auction.sellerHandle,
                                  imageUrl: auction.imageUrl,
                                },
                                runBid
                              )
                            ) {
                              return;
                            }
                            await runBid();
                          }}
                          className="flex-1 sm:flex-initial px-3.5 py-2 bg-neutral-100 hover:bg-neutral-200 active:scale-95 text-[#0D0F14] text-xs font-black rounded-xl transition-all cursor-pointer border border-neutral-200 flex items-center justify-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[14px] text-[#14532D]">add</span>
                          <span>{isLotJoined ? 'Bid +R100' : 'Join & Bid'}</span>
                        </button>

                        <button
                          onClick={() => {
                            const proceedWin = () => {
                              setIsTimedAuctionsModalOpen(false);
                              handleRouteToCheckout({
                                auctionId: auction.id,
                                title: auction.title,
                                price: auction.currentBidZAR,
                                sellerName: auction.sellerHandle,
                                sellerHandle: auction.sellerHandle,
                                imageUrl: auction.imageUrl,
                                isDigital: auction.isDigital,
                              });
                            };
                            if (
                              !requireAuctionJoinAndCard(
                                {
                                  id: auction.id,
                                  title: auction.title,
                                  sellerHandle: auction.sellerHandle,
                                  imageUrl: auction.imageUrl,
                                },
                                proceedWin
                              )
                            ) {
                              return;
                            }
                            proceedWin();
                          }}
                          className="flex-1 sm:flex-initial px-4 py-2 bg-[#14532D] hover:bg-[#0A0A0A] active:scale-95 text-white text-xs font-black rounded-xl transition-all cursor-pointer shadow-xs flex items-center justify-center gap-1"
                        >
                          <span>{isLotJoined ? 'Buy / Win' : 'Join & Buy'}</span>
                          <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 sm:p-4 bg-[#F7F8FA] border-t border-neutral-200 flex items-center justify-between shrink-0">
              <span className="text-xs text-neutral-500 font-medium">
                {timedAuctions.length} exclusive lots currently counting down
              </span>
              <button
                onClick={() => {
                  setIsTimedAuctionsModalOpen(false);
                  setCurrentView('timed-auctions');
                }}
                className="text-xs font-black text-[#0D0F14] hover:text-[#14532D] underline cursor-pointer flex items-center gap-1"
              >
                <span>View Full Timed Auctions Grid</span>
                <span className="material-symbols-outlined text-[14px]">open_in_new</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Seller Onboarding Modal Prompt (When non-seller lists an appraised item) */}
      {isSellerOnboardingPromptOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 text-center shadow-2xl relative border border-neutral-200 space-y-4">
            <button
              onClick={() => setIsSellerOnboardingPromptOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center text-xs cursor-pointer"
            >
              ✕
            </button>
            <div className="w-16 h-16 rounded-full bg-black text-white flex items-center justify-center text-2xl mx-auto shadow-md">
              <span className="material-symbols-outlined text-[32px] text-[#14532D]">storefront</span>
            </div>
            <div>
              <span className="text-[10px] font-black uppercase text-[#14532D] tracking-widest block">
                Blaka Verified Seller Required
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-neutral-950 tracking-tight mt-1">
                Activate Your Seller Studio
              </h3>
              <p className="text-xs text-neutral-600 mt-2 leading-relaxed">
                To list rare collectibles and host live auctions on Blaka (where <strong>"X" marks the elusive grail</strong>), you need a verified seller profile. Activate instantly to publish your lot!
              </p>
            </div>

            {prefilledItem && (
              <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 flex items-center gap-3 text-left">
                <img
                  src={prefilledItem.imageUrl}
                  alt={prefilledItem.title}
                  className="w-12 h-12 rounded-xl object-cover border border-neutral-200 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                    Lot Waiting To List
                  </span>
                  <h4 className="text-xs font-black text-neutral-950 truncate">{prefilledItem.title}</h4>
                  <span className="text-xs font-black text-[#14532D] font-mono">
                    Valuation: {prefilledItem.estimatedValue}
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <button
                onClick={() => {
                  setIsSellerOnboardingPromptOpen(false);
                  setCurrentView('seller-onboarding');
                }}
                className="w-full py-3.5 bg-black hover:bg-neutral-900 active:scale-95 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Start Seller Verification &amp; Onboarding</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>

              <button
                onClick={() => setIsSellerOnboardingPromptOpen(false)}
                className="w-full py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-bold text-xs rounded-full transition-colors cursor-pointer"
              >
                Maybe later
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. MOBILE BOTTOM NAVIGATION (Only for mobile/tablet screens < md) */}
      {/* Redesigned to fit 100% of mobile viewports with zero overflow */}
      {/* ========================================================= */}
      {showMobileBottomNav && IS_ANDROID_NATIVE_APP && (
        <div className="fixed bottom-4 inset-x-0 z-40 px-6 flex justify-center pointer-events-none md:hidden pb-[env(safe-area-inset-bottom)]">
          <nav
            aria-label="Primary mobile navigation"
            className="pointer-events-auto flex items-center gap-2 rounded-full bg-[#1C1C1E]/80 backdrop-blur-2xl border border-white/15 p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.35)]"
          >
            {/* 1. Home */}
            <button
              type="button"
              onClick={() => setCurrentView('home')}
              aria-label="Home"
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-all active:scale-90 cursor-pointer ${
                currentView === 'home' || currentView === 'browse'
                  ? 'bg-[#0A0A0A] text-[#7CE84E] shadow-md'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <Home className="w-[19px] h-[19px]" />
            </button>

            {/* 2. Timed / Flash Drops */}
            <button
              type="button"
              onClick={() => setCurrentView('timed-auctions')}
              aria-label="Flash Drops"
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-all active:scale-90 cursor-pointer ${
                currentView === 'timed-auctions'
                  ? 'bg-[#0A0A0A] text-[#7CE84E] shadow-md'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <BadgePercent className="w-[19px] h-[19px]" />
            </button>

            {/* 3. Live Auctions / Go Live */}
            <button
              type="button"
              onClick={() => {
                if (role === 'seller') {
                  setIsLiveStreamTestModalOpen(true);
                } else {
                  const liveStream = streams.find((s) => s.isLive) || streams[0];
                  if (liveStream) {
                    setActiveStream(liveStream);
                  }
                  setCurrentView('live-room');
                }
              }}
              aria-label={role === 'seller' ? 'Go Live' : 'Watch Live'}
              className="w-11 h-11 rounded-full flex items-center justify-center transition-all active:scale-90 cursor-pointer text-white/80 hover:text-white hover:bg-white/10"
            >
              <Tv className="w-[19px] h-[19px]" />
            </button>

            {/* 4. Seller Application */}
            <button
              type="button"
              onClick={() => setCurrentView('seller-onboarding')}
              aria-label="Seller Application"
              className="w-11 h-11 rounded-full flex items-center justify-center transition-all active:scale-90 cursor-pointer text-white/80 hover:text-white hover:bg-white/10"
            >
              <PlusCircle className="w-[19px] h-[19px]" />
            </button>

            {/* 5. Profile / Studio / More */}
            <button
              type="button"
              onClick={() => {
                if (role === 'unauthenticated') {
                  openLogin();
                } else if (role === 'seller') {
                  setCurrentView('seller-dashboard');
                } else {
                  setCurrentView('profile');
                }
              }}
              aria-label={role === 'unauthenticated' ? 'Sign In' : 'Profile'}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-all active:scale-90 cursor-pointer ${
                currentView === 'profile' || currentView === 'seller-dashboard' || currentView === 'seller-studio'
                  ? 'bg-[#0A0A0A] text-[#7CE84E] shadow-md'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <MoreHorizontal className="w-[19px] h-[19px]" />
            </button>
          </nav>
        </div>
      )}

      {showMobileBottomNav && !IS_ANDROID_NATIVE_APP && currentView !== 'home' && (
        <div
          className="fixed bottom-0 inset-x-0 z-40 backdrop-blur-xl border-t shadow-[0_-4px_24px_rgba(10,10,10,0.06)] flex md:hidden pb-[max(env(safe-area-inset-bottom),6px)] bg-[#E4FCD6]/95 border-[#14532D]/15"
        >
          <nav className="w-full max-w-lg mx-auto h-14 px-2 flex items-center justify-between">
            {/* 1. Home */}
            <button
              onClick={() => setCurrentView('home')}
              className={`flex-1 flex flex-col items-center justify-center py-1 transition-colors min-w-0 cursor-pointer ${
                currentView === 'browse'
                  ? 'text-[#0A0A0A] font-black'
                  : 'text-[#14532D]/70 hover:text-[#0A0A0A] font-semibold'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">
                home
              </span>
              <span className="text-[10px] tracking-tight truncate mt-0.5">Home</span>
            </button>

            {/* 2. Timed Auctions */}
            <button
              onClick={() => setCurrentView('timed-auctions')}
              className={`flex-1 flex flex-col items-center justify-center py-1 transition-colors min-w-0 cursor-pointer ${
                currentView === 'timed-auctions'
                  ? 'text-[#0A0A0A] font-black'
                  : 'text-[#14532D]/70 hover:text-[#0A0A0A] font-semibold'
              }`}
            >
              <span className={`material-symbols-outlined text-[20px] ${currentView === 'timed-auctions' ? 'font-black' : ''}`}>
                schedule
              </span>
              <span className="text-[10px] tracking-tight truncate mt-0.5">Timed</span>
            </button>

            {/* 3. Center Elevated Action: Go Live / Watch Live */}
            <div className="flex-1 flex flex-col items-center justify-center min-w-0">
              <button
                onClick={() => {
                  if (role === 'seller') {
                    setIsLiveStreamTestModalOpen(true);
                  } else {
                    const liveStream = streams.find((s) => s.isLive) || streams[0];
                    if (liveStream) {
                      setActiveStream(liveStream);
                    }
                    setCurrentView('live-room');
                  }
                }}
                className="w-11 h-11 -mt-4 rounded-full bg-[#0A0A0A] hover:bg-[#14532D] active:scale-90 text-[#7CE84E] flex items-center justify-center shadow-lg shadow-[#0A0A0A]/25 border-2 border-[#E4FCD6] cursor-pointer transition-transform"
                title={role === 'seller' ? 'Go Live (Auction Broadcast)' : 'Watch Live Stream'}
              >
                <span className="material-symbols-outlined text-[22px]">videocam</span>
              </button>
              <span className="text-[10px] font-black text-[#0A0A0A] tracking-tight mt-0.5">
                {role === 'seller' ? 'Go Live' : 'Watch Live'}
              </span>
            </div>

            {/* 4. Sell / Add Lot */}
            <button
              onClick={() => setCurrentView(role === 'seller' ? 'seller-add-item' : 'seller-onboarding')}
              className={`flex-1 flex flex-col items-center justify-center py-1 transition-colors min-w-0 cursor-pointer ${
                currentView === 'seller-add-item'
                  ? 'text-neutral-950 font-black'
                  : 'text-neutral-500 hover:text-black font-semibold'
              }`}
            >
              <span className={`material-symbols-outlined text-[20px] ${currentView === 'seller-add-item' ? 'font-black' : ''}`}>
                add_circle
              </span>
              <span className="text-[10px] tracking-tight truncate mt-0.5">Sell Lot</span>
            </button>

            {/* 5. Profile / Studio / Log In */}
            <button
              onClick={() => {
                if (role === 'unauthenticated') {
                  openLogin();
                } else if (role === 'seller') {
                  setCurrentView('seller-dashboard');
                } else {
                  setCurrentView('profile');
                }
              }}
              className={`flex-1 flex flex-col items-center justify-center py-1 transition-colors min-w-0 cursor-pointer ${
                currentView === 'profile' || currentView === 'seller-dashboard' || currentView === 'seller-studio'
                  ? 'text-neutral-950 font-black'
                  : 'text-neutral-500 hover:text-black font-semibold'
              }`}
            >
              <span className={`material-symbols-outlined text-[20px] ${currentView === 'profile' || currentView === 'seller-dashboard' ? 'font-black' : ''}`}>
                {role === 'unauthenticated' ? 'login' : role === 'seller' ? 'storefront' : 'person'}
              </span>
              <span className="text-[10px] tracking-tight truncate mt-0.5">
                {role === 'unauthenticated' ? 'Log In' : role === 'seller' ? 'Studio' : 'Profile'}
              </span>
            </button>
          </nav>
        </div>
      )}

      {/* Live Stream Readiness Preflight Test Modal */}
      {isLiveStreamTestModalOpen && (
        <LiveStreamPreflightTestModal
          isOpen={isLiveStreamTestModalOpen}
          onClose={() => setIsLiveStreamTestModalOpen(false)}
          onStartLive={() => {
            setIsLiveStreamTestModalOpen(false);
            setCurrentView('seller-live');
          }}
          inventory={inventory}
          showToast={showToast}
        />
      )}

      {/* Winner and Seller Direct Chat Modal (Post-Auction Logistics & Delivery) */}
      {winnerSellerChat && (
        <WinnerSellerChatModal
          isOpen={winnerSellerChat.isOpen}
          onClose={() => setWinnerSellerChat(null)}
          lotTitle={winnerSellerChat.lotTitle}
          sellerName={winnerSellerChat.sellerName}
          winnerName={winnerSellerChat.winnerName}
          priceZAR={winnerSellerChat.priceZAR}
          imageUrl={winnerSellerChat.imageUrl}
          showToast={showToast}
        />
      )}

      {/* Developer React Native Code Hub Drawer */}
      {isCodeHubOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-4xl h-full shadow-2xl flex flex-col relative bg-[#0b0d13]">
            <button
              onClick={() => setIsCodeHubOpen(false)}
              className="absolute top-3 right-3 z-50 px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs rounded-full cursor-pointer"
            >
              ✕ Close Code Hub
            </button>
            <div className="flex-1 overflow-hidden">
              <CodeHub showToast={showToast} />
            </div>
          </div>
        </div>
      )}

      {/* Post-Signup Phone Number Completion Modal (Fires once after Sign Up, then triggers Become a Seller banner) */}
      {isPhonePromptOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-fadeIn">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await handleSaveOwnPhone(phonePromptInput);
            }}
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-neutral-200 space-y-4 text-left"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#14532D]/10 text-[#14532D] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[24px]">phone_iphone</span>
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase text-[#14532D] tracking-widest block">
                    Complete Your Blaka Profile
                  </span>
                  <h3 className="text-lg font-black text-neutral-950 tracking-tight">
                    Add South African Mobile Number
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDismissPhonePrompt}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center text-xs cursor-pointer"
                aria-label="Skip for now"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-neutral-600 leading-relaxed">
              Add your <strong className="text-neutral-900">+27</strong> number so PUDO lockers, The Courier Guy, and escrow alerts can reach you.
            </p>

            <div>
              <label className="block text-[11px] font-bold text-neutral-700 mb-1.5">
                South African Mobile Number
              </label>
              <input
                type="tel"
                required
                value={phonePromptInput}
                onChange={(e) => setPhonePromptInput(e.target.value)}
                placeholder="+27 82 555 0192"
                className="w-full px-4 py-3 rounded-2xl border border-neutral-300 focus:border-black focus:ring-2 focus:ring-black/10 outline-none text-sm font-mono font-bold text-neutral-950"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleDismissPhonePrompt}
                className="px-4 py-3 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-bold cursor-pointer"
              >
                Later
              </button>
              <button
                type="submit"
                disabled={isSavingPhone}
                className="flex-1 py-3 px-5 rounded-full bg-black hover:bg-neutral-800 disabled:opacity-60 text-white font-black text-xs uppercase tracking-wider cursor-pointer shadow-md flex items-center justify-center gap-2"
              >
                <span>{isSavingPhone ? 'Saving...' : 'Save Mobile Number'}</span>
                <span className="material-symbols-outlined text-[16px]">check_circle</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Post-Signup Second Step: Become a Seller Invitation Modal (Strictly Buyer-only) */}
      {isBecomeSellerPopupOpen && role === 'buyer' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl border border-neutral-200 overflow-hidden grid grid-cols-1 md:grid-cols-12 max-w-3xl w-full">
            {/* Left Full-Bleed Background Image Column with Overlay Text */}
            <div className="relative md:col-span-5 bg-[#0D0F14] text-white p-6 sm:p-7 flex flex-col justify-between min-h-[280px] sm:min-h-[340px] md:min-h-[420px] overflow-hidden">
              <img
                src="/assets/aistudio/woman-promoting-cloths-from-thrift-store_2__3bc084d1.jpg"
                alt="Seller showcasing clothing live on Blaka"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/60" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#14532D] drop-shadow-xs">
                  Blaka Sellers
                </span>
              </div>

              <div className="relative z-10 text-left space-y-1.5 mt-auto">
                <p className="text-lg sm:text-xl font-black text-white leading-tight drop-shadow-sm">
                  Turn Your Rack Into Live Sales
                </p>
                <p className="text-xs text-neutral-100 leading-relaxed drop-shadow-xs">
                  Stream fashion, collectibles &amp; thrift drops to buyers across SA with Escrow payouts.
                </p>
              </div>
            </div>

            {/* Right Action Column */}
            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between text-left">
              <div>
                <div className="flex items-start justify-between gap-4 mb-5 pb-4 border-b border-neutral-100">
                  <div>
                    <span className="text-[10px] font-black uppercase text-[#14532D] tracking-wider block">
                      Sell Live on Blaka
                    </span>
                    <h3 className="text-xl sm:text-2xl font-black text-[#0D0F14] tracking-tight mt-0.5">
                      Want to sell your items live?
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-500 mt-1.5 leading-relaxed">
                      Host real-time drops, showcase curated items directly from your phone, and get paid safely with verified Escrow protection.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsBecomeSellerPopupOpen(false)}
                    aria-label="Close modal"
                    className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">close</span>
                  </button>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-neutral-50 border border-neutral-100">
                    <span className="material-symbols-outlined text-[#14532D] text-[20px] shrink-0 mt-0.5">
                      videocam
                    </span>
                    <div>
                      <p className="text-xs font-black text-[#0D0F14]">Broadcast From Anywhere</p>
                      <p className="text-[11px] text-neutral-500">
                        Go live with zero studio gear—just your phone and rack.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-neutral-50 border border-neutral-100">
                    <span className="material-symbols-outlined text-[#14532D] text-[20px] shrink-0 mt-0.5">
                      verified_user
                    </span>
                    <div>
                      <p className="text-xs font-black text-[#0D0F14]">Escrow &amp; PUDO Shipping</p>
                      <p className="text-[11px] text-neutral-500">
                        Protected payouts and seamless nationwide courier drop-offs.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsBecomeSellerPopupOpen(false);
                    setCurrentView('seller-onboarding');
                  }}
                  className="w-full py-3.5 px-6 rounded-full bg-[#0D0F14] hover:bg-black text-white text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
                >
                  <span>Become a Seller</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsBecomeSellerPopupOpen(false)}
                  className="w-full py-2.5 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  Maybe later, keep browsing
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Join Auction & Register Bank Card Modal (Required before bidding or buying) */}
      {pendingAuctionJoinTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-neutral-200 space-y-4 text-left">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#14532D]/10 text-[#14532D] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[24px]">gavel</span>
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase text-[#14532D] tracking-widest block">
                    Bidder Verification Required
                  </span>
                  <h3 className="text-lg font-black text-neutral-950 tracking-tight">
                    Join Auction to Bid or Buy
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingAuctionJoinTarget(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center text-xs cursor-pointer"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 flex items-center gap-3">
              {pendingAuctionJoinTarget.imageUrl ? (
                <img
                  src={pendingAuctionJoinTarget.imageUrl}
                  alt={pendingAuctionJoinTarget.title}
                  className="w-12 h-12 rounded-xl object-cover border border-neutral-200 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-neutral-200 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-neutral-500">live_tv</span>
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black text-neutral-950 truncate">
                  {pendingAuctionJoinTarget.title}
                </p>
                {pendingAuctionJoinTarget.sellerHandle && (
                  <p className="text-[11px] text-neutral-500 truncate">
                    Host: {pendingAuctionJoinTarget.sellerHandle}
                  </p>
                )}
              </div>
            </div>

            {registeredCards.length === 0 ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = joinCardNumber.replace(/\s+/g, '');
                  if (clean.length < 12) {
                    showToast('Please enter a valid bank card number.', 'warning');
                    return;
                  }
                  const last4 = clean.slice(-4);
                  const brand = clean.startsWith('4')
                    ? 'Visa'
                    : clean.startsWith('5')
                    ? 'Mastercard'
                    : 'Bank Card';
                  handleAddCard({
                    brand,
                    last4,
                    exp: joinCardExp.trim() || '12/28',
                    holder: joinCardHolder.trim() || currentUser.name || 'Cardholder',
                  });
                }}
                className="space-y-3 p-4 rounded-2xl bg-amber-50/70 border border-amber-200"
              >
                <div className="flex items-center gap-2 text-amber-900">
                  <span className="material-symbols-outlined text-[18px]">credit_card</span>
                  <span className="text-xs font-black uppercase tracking-wider">
                    Step 1: Register a Bank Card
                  </span>
                </div>
                <p className="text-[11px] text-neutral-600 leading-relaxed">
                  Buyers must have a verified bank card on file before joining and bidding in Blaka auctions.
                </p>

                <div>
                  <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                    Name on Card
                  </label>
                  <input
                    type="text"
                    required
                    value={joinCardHolder}
                    onChange={(e) => setJoinCardHolder(e.target.value)}
                    placeholder="Cardholder Full Name"
                    className="w-full h-9 px-3 rounded-xl border border-neutral-300 bg-white text-xs outline-none focus:ring-2 focus:ring-black"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                    Card Number
                  </label>
                  <input
                    type="text"
                    required
                    value={joinCardNumber}
                    onChange={(e) => setJoinCardNumber(e.target.value)}
                    placeholder="4532 •••• •••• ••••"
                    className="w-full h-9 px-3 rounded-xl border border-neutral-300 bg-white text-xs font-mono outline-none focus:ring-2 focus:ring-black"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                      Expiry
                    </label>
                    <input
                      type="text"
                      required
                      value={joinCardExp}
                      onChange={(e) => setJoinCardExp(e.target.value)}
                      placeholder="MM/YY"
                      className="w-full h-9 px-3 rounded-xl border border-neutral-300 bg-white text-xs font-mono outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                      CVV
                    </label>
                    <input
                      type="password"
                      required
                      maxLength={4}
                      value={joinCardCvv}
                      onChange={(e) => setJoinCardCvv(e.target.value)}
                      placeholder="•••"
                      className="w-full h-9 px-3 rounded-xl border border-neutral-300 bg-white text-xs font-mono outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-black hover:bg-neutral-800 text-white text-xs font-black uppercase tracking-wider cursor-pointer transition-all"
                >
                  Save Bank Card
                </button>
              </form>
            ) : (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-emerald-700 text-[20px]">verified</span>
                  <div>
                    <p className="text-xs font-black text-emerald-950">Bank Card Registered</p>
                    <p className="text-[11px] text-emerald-800">
                      {(registeredCards.find((c) => c.isDefault) || registeredCards[0]).brand} ••••{' '}
                      {(registeredCards.find((c) => c.isDefault) || registeredCards[0]).last4}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPendingAuctionJoinTarget(null);
                    setCurrentView('payments-shipping');
                  }}
                  className="text-[11px] font-bold text-emerald-900 underline cursor-pointer"
                >
                  Manage
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingAuctionJoinTarget(null)}
                className="px-4 py-3 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={registeredCards.length === 0}
                onClick={() => {
                  const target = pendingAuctionJoinTarget;
                  if (!target || registeredCards.length === 0) return;
                  setJoinedAuctionIds((prev) => {
                    const next = new Set(prev);
                    next.add(target.id);
                    if (target.streamId) next.add(target.streamId);
                    return Array.from(next);
                  });
                  setPendingAuctionJoinTarget(null);
                  showToast(`Joined auction "${target.title}"! Bidding & buying unlocked.`, 'verified');
                  if (target.onReady) target.onReady();
                }}
                className="flex-1 py-3 px-5 rounded-full bg-[#14532D] hover:bg-[#0A0A0A] disabled:bg-neutral-200 disabled:text-neutral-400 text-white font-black text-xs uppercase tracking-wider cursor-pointer shadow-md flex items-center justify-center gap-2 transition-all"
              >
                <span>Join Auction &amp; Unlock Bidding</span>
                <span className="material-symbols-outlined text-[16px]">gavel</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Toast Notification */}
      <div
        className={`fixed top-4 inset-x-0 mx-auto w-max max-w-[90%] pointer-events-none transition-all duration-300 z-50 flex items-center gap-2 px-4 py-2.5 rounded-full bg-neutral-950 text-white shadow-xl border border-white/10 ${
          toast.show ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
        }`}
      >
        <span className="material-symbols-outlined text-[18px] text-[#14532D]">
          {toast.icon}
        </span>
        <span className="text-xs font-bold">{toast.message}</span>
      </div>
      </Suspense>
    </div>
  );
}
