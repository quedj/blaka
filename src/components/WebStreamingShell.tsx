import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  BadgeCheck,
  Bell,
  BellRing,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Eye,
  Film,
  Flame,
  Gavel,
  Heart,
  Layers,
  Lock,
  LogIn,
  Maximize2,
  MessageCircle,
  Minimize2,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Radio,
  Search,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Ticket,
  User,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  AppView,
  CurrentUser,
  InventoryItem,
  LiveStream,
  TimedAuctionListing,
  UserRole,
} from '../types';
import { BlakaMascot, BlakaMascotName, BlakaSingleColorLogo } from './BlakaMascots';
import StreamSetupTaxonomyPicker from './StreamSetupTaxonomyPicker';
import ShareModal, { SharePayload } from './ShareModal';
import {
  PrimaryCategoryId,
  STREAM_FORMAT_META,
  STREAM_TAXONOMY_CATEGORIES,
  StreamFormatTag,
  getPrimaryCategoryById,
  validateStreamSetup,
} from '../services/streamTaxonomy';

export type WebStreamingTab = 'feed' | 'streamers' | 'shop' | 'profile';

interface WebStreamingShellProps {
  enabled?: boolean;
  children?: React.ReactNode;
  activeTab: WebStreamingTab;
  onChangeTab: (tab: WebStreamingTab) => void;
  activeAppView?: AppView;
  externalContent?: React.ReactNode;
  onBack?: () => void;
  focusedLiveStreamId?: string | null;
  onClearFocusedLiveStream?: () => void;
  initialMacroCategory?: string | null;
  onClearInitialMacroCategory?: () => void;
  streams: LiveStream[];
  inventory: InventoryItem[];
  timedAuctions: TimedAuctionListing[];
  currentUser: CurrentUser;
  role: UserRole;
  onSelectStream: (stream: LiveStream) => void;
  onNavigateStorefront: (sellerId: string) => void;
  onRouteToCheckout: (item: {
    itemId?: string;
    auctionId?: string;
    streamId?: string;
    title: string;
    price: number;
    sellerName: string;
    sellerHandle?: string;
    imageUrl: string;
    isDigital?: boolean;
  }) => void;
  onNavigate: (view: AppView) => void;
  onOpenBecomeSellerModal?: () => void;
  onOpenLogin: () => void;
  onOpenSignup: () => void;
  onSignOut: () => void;
  showToast: (message: string, icon?: string) => void;
}

const R2_SHOWCASE_BASE = 'https://pub-f9b4281225b243478dd20017894c3cab.r2.dev/showcase';

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop&q=80';
const DEFAULT_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=600&auto=format&fit=crop&q=80';

function safeImage(url: string | undefined | null, fallback: string): string {
  const clean = typeof url === 'string' ? url.trim() : '';
  if (!clean || clean === 'undefined' || clean === 'null' || /\.(mp4|webm|mov)(\?|$)/i.test(clean)) return fallback;
  return clean;
}

function cleanDisplayTitle(raw: string | undefined | null, fallback: string): string {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  if (!clean || clean.toLowerCase().includes('no inventory item')) return fallback;
  return clean;
}

function formatZAR(amount: number) {
  return `R ${Math.round(amount || 0).toLocaleString('en-ZA')}`;
}

function formatCompactCount(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

function formatCountdown(totalSeconds: number) {
  const s = Math.max(0, totalSeconds);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${pad(hrs)}h ${pad(mins)}m ${pad(secs)}s`;
}

// 1. TOP-LEVEL DISCOVERY PILL BAR (Canonical Blaka Taxonomy: All + 7 Primary Categories including Education!)
const SHOP_CATEGORY_PILLS: { id: string; label: string; mascot: BlakaMascotName; mascotColor: string }[] = [
  { id: 'all', label: 'All', mascot: 'star', mascotColor: '#CCFF00' },
  ...STREAM_TAXONOMY_CATEGORIES.map((c) => ({
    id: c.id,
    label: c.label,
    mascot: c.mascot,
    mascotColor: c.mascotColor,
  })),
];

// 2. STREAMERS PAGE PILL BAR (Live-Stream Discovery, Dedicated Classes & 7 Primary Categories)
const STREAMER_FILTER_TABS = [
  'Live Now',
  'Classes',
  'Education',
  'Upcoming',
  'Fashion & Beauty',
  'Tech & Gaming',
  'Sports & Fitness',
  'Home & Lifestyle',
  'Music & Faith',
  'Events & Nightlife',
] as const;

type StreamerFilterTab = (typeof STREAMER_FILTER_TABS)[number];

interface QueuePreviewItem {
  id: string;
  title: string;
  priceZAR: number;
  imageUrl: string;
  description: string;
  isCurrent: boolean;
  positionLabel: string;
  listingType?: 'sell-only' | 'auction';
}

type FeedCardKind = 'live' | 'short' | 'upcoming' | 'sold_clip';

interface FeedCardItem {
  id: string;
  kind: FeedCardKind;
  title: string;
  caption: string;
  productTitle: string;
  priceZAR: number;
  productImage: string;
  mediaImage: string;
  videoUrl?: string;
  creatorName: string;
  creatorHandle: string;
  creatorAvatar: string;
  viewerCount: number;
  category: string;
  macroCategory: string;
  badgeLabel: string;
  timeMeta: string;
  ctaLabel: string;
  ctaMode: 'join_live' | 'buy_now' | 'place_bid' | 'notify_me' | 'sold';
  countdownSeconds?: number;
  soldPriceZAR?: number;
  highestBidder?: string;
  queueItems: QueuePreviewItem[];
  stream?: LiveStream;
  timedAuction?: TimedAuctionListing;
}

interface ShortStoryItem {
  id: string;
  name: string;
  handle: string;
  timeAgo: string;
  headline: string;
  sublabel: string;
  imageUrl: string;
  videoUrl?: string;
  macroCategory: string;
  streamIndex: number;
  isLiveNow: boolean;
  startsInLabel?: string;
}

const SHOP_SHORTS: ShortStoryItem[] = [
  {
    id: 'short-thandi-edu',
    name: 'Dr. Thandi',
    handle: 'thandi_academy',
    timeAgo: 'CLASS · LIVE',
    headline: 'MATRIC MATHS CLASS',
    sublabel: 'Education · Tutoring & Exam Prep — CLASS live now!',
    imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=700&auto=format&fit=crop&q=80',
    macroCategory: 'education',
    streamIndex: 0,
    isLiveNow: true,
  },
  {
    id: 'short-lwazi',
    name: 'Lwazi',
    handle: 'Lwazi_Drops',
    timeAgo: 'LIVE NOW',
    headline: 'GRAIL SNEAKER DROP',
    sublabel: 'Fashion & Kicks · Stream started — join live now!',
    imageUrl: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=700&auto=format&fit=crop&q=80',
    videoUrl: `${R2_SHOWCASE_BASE}/Man_showcasing_vintage_sneakers___cd29e42f_1080p_fffd4692.mp4`,
    macroCategory: 'market_live',
    streamIndex: 0,
    isLiveNow: true,
  },
  {
    id: 'short-zanele',
    name: 'Zanele',
    handle: 'Zanele_Studio',
    timeAgo: 'LIVE NOW',
    headline: 'BEADWORK LIVE',
    sublabel: 'Art & Jewelry · Stream started — join live now!',
    imageUrl: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=700&auto=format&fit=crop&q=80',
    videoUrl: `${R2_SHOWCASE_BASE}/Artist_displaying_beaded_artwork_845621c6_1080p_267a32f7.mp4`,
    macroCategory: 'spark',
    streamIndex: 1,
    isLiveNow: true,
  },
  {
    id: 'short-kagiso',
    name: 'Kagiso',
    handle: 'Kagiso_Tech',
    timeAgo: 'Starts in 45m',
    headline: 'FLAGSHIP TECH DROP',
    sublabel: 'Upcoming Live Stream · Sandton Tech Vault',
    imageUrl: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=700&auto=format&fit=crop&q=80',
    macroCategory: 'tech',
    streamIndex: 2,
    isLiveNow: false,
    startsInLabel: 'Starts in 45m',
  },
  {
    id: 'short-sipho',
    name: 'Sipho',
    handle: 'Sipho_Vault',
    timeAgo: 'Starts in 02h',
    headline: 'WATCH VAULT',
    sublabel: 'Upcoming Live Stream · Vintage Timepieces',
    imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&auto=format&fit=crop&q=80',
    macroCategory: 'vault',
    streamIndex: 3,
    isLiveNow: false,
    startsInLabel: 'Starts in 02h 10m',
  },
  {
    id: 'short-naledi',
    name: 'Naledi',
    handle: 'Naledi_Archive',
    timeAgo: 'Starts tonight',
    headline: 'ARCHIVE SHELL',
    sublabel: 'Upcoming Live Stream · R50 Start Raid',
    imageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=700&auto=format&fit=crop&q=80',
    macroCategory: 'market_live',
    streamIndex: 0,
    isLiveNow: false,
    startsInLabel: 'Starts in 03h 30m',
  },
  {
    id: 'short-thabo',
    name: 'Thabo',
    handle: 'Thabo_Motors',
    timeAgo: 'Starts Fri 19:00',
    headline: 'MOTORS & GEAR',
    sublabel: 'Upcoming Live Stream · Garage Parts Auction',
    imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=700&auto=format&fit=crop&q=80',
    macroCategory: 'motors',
    streamIndex: 2,
    isLiveNow: false,
    startsInLabel: 'Starts Fri · 19:00 SAST',
  },
];

interface StreamerMerchProduct {
  id: string;
  title: string;
  priceZAR: number;
  imageUrl: string;
}

interface StreamerShowItem {
  id: string;
  title: string;
  eyebrow: string;
  formats: StreamerFilterTab[];
  primaryCategory: PrimaryCategoryId;
  subTags: string[];
  streamFormat: StreamFormatTag;
  creatorName: string;
  creatorHandle: string;
  creatorAvatar: string;
  verified: boolean;
  duration: string;
  isLive: boolean;
  isUpcoming?: boolean;
  startsInLabel?: string;
  progressPercent?: number;
  imageUrl: string;
  videoUrl?: string;
  viewers: number;
  tipsRaisedZAR: number;
  ticketPriceZAR?: number;
  ticketPerks?: string;
  description: string;
  merchProducts?: StreamerMerchProduct[];
}

const STREAMER_SHOWS: StreamerShowItem[] = [
  {
    id: 'streamer-edu-matric',
    title: 'Matric Maths & Physical Sciences Paper 1 Live Bootcamp',
    eyebrow: 'Education · Tutoring & Exam Prep',
    formats: ['Live Now', 'Classes', 'Education'],
    primaryCategory: 'education',
    subTags: ['Tutoring & Exam Prep'],
    streamFormat: 'CLASS',
    creatorName: 'Dr. Thandi Mokoena',
    creatorHandle: 'thandi_academy',
    creatorAvatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 60m',
    isLive: true,
    progressPercent: 35,
    imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=700&auto=format&fit=crop&q=80',
    viewers: 3120,
    tipsRaisedZAR: 8900,
    ticketPriceZAR: 120,
    ticketPerks: 'Live interactive revision class + downloadable formula PDFs & live Q&A',
    description: 'Interactive Matric calculus & mechanics revision class. Paid ticketed seats include downloadable formula PDFs & live Q&A.',
  },
  {
    id: 'streamer-edu-cyber',
    title: 'Zero-to-Hired Coding, Cloud & Cybersecurity Live Lab',
    eyebrow: 'Education · Tech, Coding & Cybersecurity',
    formats: ['Live Now', 'Classes', 'Education', 'Tech & Gaming'],
    primaryCategory: 'education',
    subTags: ['Tech, Coding & Cybersecurity', 'Career Prep & Interviews'],
    streamFormat: 'CLASS',
    creatorName: 'Bongani DevLab',
    creatorHandle: 'bongani_codes',
    creatorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 45m',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=700&auto=format&fit=crop&q=80',
    viewers: 2640,
    tipsRaisedZAR: 7400,
    ticketPriceZAR: 150,
    ticketPerks: 'Live hands-on coding lab + downloadable security checklists & repo access',
    description: 'Hands-on South African developer & ethical hacking workshop with downloadable lab guides and 1-on-1 portfolio review slots.',
  },
  {
    id: 'streamer-fitness-class',
    title: 'Sandton Sunrise HIIT & Core Mobility Coaching Class',
    eyebrow: 'Sports & Fitness · Training / Workouts',
    formats: ['Live Now', 'Classes', 'Sports & Fitness'],
    primaryCategory: 'sports_fitness',
    subTags: ['Training / Workouts', 'Bootcamps'],
    streamFormat: 'CLASS',
    creatorName: 'Coach Sibusiso',
    creatorHandle: 'sibu_athletics',
    creatorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 38m',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=700&auto=format&fit=crop&q=80',
    viewers: 1980,
    tipsRaisedZAR: 4100,
    ticketPriceZAR: 85,
    ticketPerks: 'Live 38-min coached HIIT gym session + 7-day mobility plan PDF',
    description: 'Live interactive conditioning bootcamp — grab a class pass, resistance bands, or book a 1-on-1 coaching slot.',
  },
  {
    id: 'streamer-beauty-class',
    title: 'HD Lace Wig Installation & Barrier Skincare Masterclass',
    eyebrow: 'Fashion & Beauty · Hair & Wigs · Skincare',
    formats: ['Live Now', 'Classes', 'Fashion & Beauty'],
    primaryCategory: 'fashion_beauty',
    subTags: ['Hair & Wigs', 'Skincare'],
    streamFormat: 'CLASS',
    creatorName: 'Ayanda Beauty Studio',
    creatorHandle: 'ayanda_glam',
    creatorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 50m',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=700&auto=format&fit=crop&q=80',
    viewers: 4210,
    tipsRaisedZAR: 9800,
    ticketPriceZAR: 140,
    ticketPerks: 'Full HD melt tutorial + live skin barrier consult & product list',
    description: 'Step-by-step lace melt installation tutorial & live skincare routine consults with shoppable studio starter kits.',
  },
  {
    id: 'streamer-1',
    title: 'Late Night Joburg Unfiltered — Ep. 48 w/ Special Guest',
    eyebrow: 'Events & Nightlife · Comedy · Pop-Ups',
    formats: ['Live Now', 'Events & Nightlife'],
    primaryCategory: 'events_nightlife',
    subTags: ['Comedy', 'Pop-Ups'],
    streamFormat: 'LIVE',
    creatorName: 'Mpho & Lebo',
    creatorHandle: 'joburgunfiltered',
    creatorAvatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '42:18',
    isLive: true,
    progressPercent: 45,
    imageUrl: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=700&auto=format&fit=crop&q=80',
    viewers: 4820,
    tipsRaisedZAR: 6450,
    description: 'Live interactive South African culture, comedy, and pop-up podcast. Drop a ZAR tip to pin your question on air.',
  },
  {
    id: 'streamer-2',
    title: 'Amapiano Vinyl & Log-Drum Rooftop Session Live',
    eyebrow: 'Music & Faith · DJ Sets',
    formats: ['Live Now', 'Music & Faith'],
    primaryCategory: 'music_faith',
    subTags: ['DJ Sets'],
    streamFormat: 'LIVE',
    creatorName: 'DJ Kabza Vibe',
    creatorHandle: 'kabzavibe_sa',
    creatorAvatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '1:14:09',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=700&auto=format&fit=crop&q=80',
    viewers: 9340,
    tipsRaisedZAR: 14200,
    description: 'Live rooftop DJ set streaming from Maboneng. Tip in ZAR to request a track or send a live shoutout.',
  },
  {
    id: 'streamer-3',
    title: 'R50 Start Sneaker & Archive Thrift Live Raid',
    eyebrow: 'Fashion & Beauty · Sneakers · Thrift Drops',
    formats: ['Live Now', 'Fashion & Beauty'],
    primaryCategory: 'fashion_beauty',
    subTags: ['Sneakers', 'Thrift Drops'],
    streamFormat: 'AUCTION',
    creatorName: 'Lwazi Drops',
    creatorHandle: 'lwazi_cpt',
    creatorAvatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '28:14',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=700&auto=format&fit=crop&q=80',
    videoUrl: `${R2_SHOWCASE_BASE}/Man_showcasing_vintage_sneakers___cd29e42f_1080p_fffd4692.mp4`,
    viewers: 3840,
    tipsRaisedZAR: 4950,
    description: 'Fast-paced R50 start sneaker & streetwear flash auctions live from Cape Town.',
  },
  {
    id: 'streamer-5',
    title: 'Car Audio, Diagnostics & Flagship Tech Live Workshop',
    eyebrow: 'Tech & Gaming · Diagnostics · Gadgets',
    formats: ['Live Now', 'Classes', 'Tech & Gaming'],
    primaryCategory: 'tech_gaming',
    subTags: ['Diagnostics', 'Gadgets'],
    streamFormat: 'CLASS',
    creatorName: 'Kagiso Tech',
    creatorHandle: 'kagiso_tech',
    creatorAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 35m',
    isLive: true,
    progressPercent: 60,
    imageUrl: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=700&auto=format&fit=crop&q=80',
    viewers: 2150,
    tipsRaisedZAR: 3100,
    description: 'Hands-on device diagnostics, tuning demos, and paid hardware toolkit workshop straight from Sandton.',
  },
  {
    id: 'streamer-6',
    title: 'Handcrafted Beadwork & DIY Home Crafts Live Class',
    eyebrow: 'Home & Lifestyle · Crafts · DIY',
    formats: ['Live Now', 'Classes', 'Home & Lifestyle'],
    primaryCategory: 'home_lifestyle',
    subTags: ['Crafts', 'DIY'],
    streamFormat: 'CLASS',
    creatorName: 'Zanele Art',
    creatorHandle: 'zanele_art',
    creatorAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 40m',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=700&auto=format&fit=crop&q=80',
    videoUrl: `${R2_SHOWCASE_BASE}/Artist_displaying_beaded_artwork_845621c6_1080p_267a32f7.mp4`,
    viewers: 2410,
    tipsRaisedZAR: 3850,
    description: 'Interactive beadwork & DIY craft session in Johannesburg — grab starter supply kits and learn live.',
  },
  {
    id: 'streamer-8',
    title: 'Friday R10 Start Streetwear & Grail Mega Drop',
    eyebrow: 'Upcoming · Fashion & Beauty · Streetwear',
    formats: ['Upcoming', 'Fashion & Beauty'],
    primaryCategory: 'fashion_beauty',
    subTags: ['Streetwear', 'Thrift Drops'],
    streamFormat: 'DROP',
    creatorName: 'Naledi Archive',
    creatorHandle: 'naledi_archive',
    creatorAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'UPCOMING',
    isLive: false,
    isUpcoming: true,
    startsInLabel: 'Starts in 02h 15m',
    imageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=700&auto=format&fit=crop&q=80',
    viewers: 1420,
    tipsRaisedZAR: 1900,
    description: 'Set a reminder now — 40+ archive jackets, vintage tees, and deadstock kicks starting at R10.',
  },
  {
    id: 'streamer-cook-class',
    title: 'Modern SA Street Food & Artisan Baking Live Kitchen',
    eyebrow: 'Home & Lifestyle · Food & Cooking',
    formats: ['Live Now', 'Classes', 'Home & Lifestyle'],
    primaryCategory: 'home_lifestyle',
    subTags: ['Food & Cooking', 'DIY'],
    streamFormat: 'CLASS',
    creatorName: 'Chef Lindiwe Dlamini',
    creatorHandle: 'chef_lindiwe',
    creatorAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '00:45:32',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=700&auto=format&fit=crop&q=80',
    viewers: 2890,
    tipsRaisedZAR: 5200,
    description: 'Live interactive kitchen class with downloadable recipe packs, spice starter kits, and real-time plating Q&A.',
  },
  {
    id: 'streamer-biz-class',
    title: 'Scaling Your SA Side-Hustle & Live Commerce Playbook',
    eyebrow: 'Education · Business & Entrepreneurship',
    formats: ['Live Now', 'Classes', 'Education'],
    primaryCategory: 'education',
    subTags: ['Business & Entrepreneurship', 'Finance & Trading'],
    streamFormat: 'CLASS',
    creatorName: 'Sipho Nkosi',
    creatorHandle: 'sipho_ventures',
    creatorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 55m',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=700&auto=format&fit=crop&q=80',
    viewers: 2310,
    tipsRaisedZAR: 6150,
    description: 'Live founder masterclass covering supplier sourcing, pricing margins in ZAR, and turning streams into repeat buyers.',
  },
  // Additional Education shows (to guarantee full 1+4 bento grid)
  {
    id: 'streamer-edu-finance',
    title: 'JSE ETFs, Tax-Free Savings & Personal Finance Workshop',
    eyebrow: 'Education · Finance & Trading',
    formats: ['Live Now', 'Classes', 'Education'],
    primaryCategory: 'education',
    subTags: ['Finance & Trading', 'Business & Entrepreneurship'],
    streamFormat: 'CLASS',
    creatorName: 'Nomvelo Khumalo',
    creatorHandle: 'nomvelo_wealth',
    creatorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 50m',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=700&auto=format&fit=crop&q=80',
    viewers: 2780,
    tipsRaisedZAR: 5400,
    description: 'Practical South African wealth-building workshop covering TFSA portfolios, budgeting templates, and live Q&A.',
  },
  {
    id: 'streamer-edu-design',
    title: 'Brand Identity, Figma UI & Creative Portfolio Bootcamp',
    eyebrow: 'Education · Arts, Design & Creative Skills',
    formats: ['Live Now', 'Classes', 'Education', 'Upcoming'],
    primaryCategory: 'education',
    subTags: ['Arts, Design & Creative Skills', 'Career Prep & Interviews'],
    streamFormat: 'CLASS',
    creatorName: 'Kea Visuals',
    creatorHandle: 'kea_designlab',
    creatorAvatar: 'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 45m',
    isLive: true,
    isUpcoming: true,
    startsInLabel: 'Starts in 01h 30m',
    imageUrl: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=700&auto=format&fit=crop&q=80',
    viewers: 1940,
    tipsRaisedZAR: 4120,
    description: 'Live UI/brand design critique session with downloadable starter kits and freelance client pitch decks.',
  },
  // Additional Fashion & Beauty shows
  {
    id: 'streamer-fashion-skincare',
    title: 'Glass-Skin Routine & Hyperpigmentation Consult Live',
    eyebrow: 'Fashion & Beauty · Skincare',
    formats: ['Live Now', 'Classes', 'Fashion & Beauty'],
    primaryCategory: 'fashion_beauty',
    subTags: ['Skincare', 'Hair & Wigs'],
    streamFormat: 'CLASS',
    creatorName: 'Dr. Lerato Glow',
    creatorHandle: 'lerato_derm',
    creatorAvatar: 'https://images.unsplash.com/photo-1589156280159-27698a70f29e?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 42m',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=700&auto=format&fit=crop&q=80',
    viewers: 3450,
    tipsRaisedZAR: 6800,
    description: 'Interactive melanin-rich skincare consult class with shoppable SPF, niacinamide, and barrier-repair bundles.',
  },
  {
    id: 'streamer-fashion-vintage',
    title: 'Braamfontein Archive Jackets & Rare Denim Auction',
    eyebrow: 'Fashion & Beauty · Streetwear · Thrift Drops',
    formats: ['Live Now', 'Fashion & Beauty'],
    primaryCategory: 'fashion_beauty',
    subTags: ['Streetwear', 'Thrift Drops'],
    streamFormat: 'AUCTION',
    creatorName: 'Tshepo Vintage',
    creatorHandle: 'tshepo_archive',
    creatorAvatar: 'https://images.unsplash.com/photo-1531384441138-2736e62e0919?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '54:10',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=700&auto=format&fit=crop&q=80',
    viewers: 2910,
    tipsRaisedZAR: 4300,
    description: 'Curated 90s leather jackets, selvedge denim, and deadstock streetwear auctioned live with rapid 60s timers.',
  },
  {
    id: 'streamer-fashion-luxdrop',
    title: 'Cape Town Designer Bags, Shades & Silk Drop Night',
    eyebrow: 'Fashion & Beauty · Streetwear · Luxury',
    formats: ['Live Now', 'Upcoming', 'Fashion & Beauty'],
    primaryCategory: 'fashion_beauty',
    subTags: ['Streetwear', 'Sneakers'],
    streamFormat: 'DROP',
    creatorName: 'Zuri Luxe CPT',
    creatorHandle: 'zuriluxe_cpt',
    creatorAvatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '36:20',
    isLive: true,
    isUpcoming: true,
    startsInLabel: 'Starts in 03h 10m',
    imageUrl: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=700&auto=format&fit=crop&q=80',
    viewers: 2630,
    tipsRaisedZAR: 5100,
    description: 'Authenticated designer totes, acetate eyewear, and boutique runway pieces dropping live in ZAR.',
  },
  // Additional Tech & Gaming shows
  {
    id: 'streamer-tech-caraudio',
    title: '12-Inch Sub Enclosure & DSP Car Audio Tuning Clinic',
    eyebrow: 'Tech & Gaming · Car Audio · Diagnostics',
    formats: ['Live Now', 'Classes', 'Tech & Gaming'],
    primaryCategory: 'tech_gaming',
    subTags: ['Car Audio', 'Diagnostics'],
    streamFormat: 'CLASS',
    creatorName: 'Jabu SoundLab',
    creatorHandle: 'jabu_caraudio',
    creatorAvatar: 'https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 48m',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=700&auto=format&fit=crop&q=80',
    viewers: 2180,
    tipsRaisedZAR: 3750,
    description: 'Live car audio amplifier wiring, acoustic deadening, and DSP tuning class with pro-grade install kits.',
  },
  {
    id: 'streamer-tech-esports',
    title: 'Joburg Late-Night EA FC & Warzone Squad Tournament',
    eyebrow: 'Tech & Gaming · Gaming Streams',
    formats: ['Live Now', 'Tech & Gaming'],
    primaryCategory: 'tech_gaming',
    subTags: ['Gaming Streams'],
    streamFormat: 'LIVE',
    creatorName: 'Neo Arcade ZA',
    creatorHandle: 'neoarcade_za',
    creatorAvatar: 'https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '1:28:40',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=700&auto=format&fit=crop&q=80',
    viewers: 5120,
    tipsRaisedZAR: 8400,
    description: 'High-stakes SA esports matchups live with viewer challenges, pro controller giveaways, and live chat banter.',
  },
  {
    id: 'streamer-tech-keyboards',
    title: 'Custom Mechanical Keyboards, GPUs & Apple Vault Drop',
    eyebrow: 'Tech & Gaming · Gadgets · Coding/Tech Demos',
    formats: ['Live Now', 'Upcoming', 'Tech & Gaming'],
    primaryCategory: 'tech_gaming',
    subTags: ['Gadgets', 'Coding/Tech Demos'],
    streamFormat: 'DROP',
    creatorName: 'Riaan Builds',
    creatorHandle: 'riaan_rigs',
    creatorAvatar: 'https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '41:15',
    isLive: true,
    isUpcoming: true,
    startsInLabel: 'Starts in 04h 00m',
    imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=700&auto=format&fit=crop&q=80',
    viewers: 1870,
    tipsRaisedZAR: 2950,
    description: 'Acoustic switch sound tests, verified pre-owned MacBooks, and custom desk-setup bundles dropping live.',
  },
  // Additional Sports & Fitness shows
  {
    id: 'streamer-sport-boxing',
    title: 'Soweto Boxing Conditioning & Heavy-Bag Footwork Class',
    eyebrow: 'Sports & Fitness · Bootcamps · Coaching',
    formats: ['Live Now', 'Classes', 'Sports & Fitness'],
    primaryCategory: 'sports_fitness',
    subTags: ['Bootcamps', 'Coaching'],
    streamFormat: 'CLASS',
    creatorName: 'Coach Mandla',
    creatorHandle: 'mandla_boxing',
    creatorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 45m',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1549719386-74dfcbf7dbed?w=700&auto=format&fit=crop&q=80',
    viewers: 2340,
    tipsRaisedZAR: 4600,
    description: 'High-output shadowboxing & conditioning bootcamp with hand wraps, gloves, and 1-on-1 coaching passes.',
  },
  {
    id: 'streamer-sport-running',
    title: 'Comrades & Two Oceans Endurance Strength Coaching',
    eyebrow: 'Sports & Fitness · Coaching · Training / Workouts',
    formats: ['Live Now', 'Classes', 'Sports & Fitness'],
    primaryCategory: 'sports_fitness',
    subTags: ['Coaching', 'Training / Workouts'],
    streamFormat: 'CLASS',
    creatorName: 'Tumi Runs SA',
    creatorHandle: 'tumiruns_sa',
    creatorAvatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 40m',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=700&auto=format&fit=crop&q=80',
    viewers: 1760,
    tipsRaisedZAR: 3300,
    description: 'Runner-specific knee durability, pacing splits, and nutrition strategy live with hydration pack drops.',
  },
  {
    id: 'streamer-sport-derby',
    title: 'Alexandra 5-a-Side Street Football Night League Live',
    eyebrow: 'Sports & Fitness · Live Matches · Local Leagues',
    formats: ['Live Now', 'Sports & Fitness'],
    primaryCategory: 'sports_fitness',
    subTags: ['Live Matches', 'Local Leagues'],
    streamFormat: 'LIVE',
    creatorName: 'Kasi Pitch TV',
    creatorHandle: 'kasipitch_tv',
    creatorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '1:05:12',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=700&auto=format&fit=crop&q=80',
    viewers: 4480,
    tipsRaisedZAR: 7100,
    description: 'Live touchline broadcast from Alex with real-time commentary, player-of-the-match tips, and jersey drops.',
  },
  {
    id: 'streamer-sport-gear',
    title: 'Pro Running Shoes, Supplements & Gym Apparel Flash Drop',
    eyebrow: 'Sports & Fitness · Training Gear',
    formats: ['Live Now', 'Upcoming', 'Sports & Fitness'],
    primaryCategory: 'sports_fitness',
    subTags: ['Training / Workouts', 'Bootcamps'],
    streamFormat: 'DROP',
    creatorName: 'Pulse Athletics ZA',
    creatorHandle: 'pulse_athletics',
    creatorAvatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '33:50',
    isLive: true,
    isUpcoming: true,
    startsInLabel: 'Starts in 01h 45m',
    imageUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=700&auto=format&fit=crop&q=80',
    viewers: 1620,
    tipsRaisedZAR: 2800,
    description: 'Carbon-plate trainers, creatine stacks, and compression kits tested live on camera at warehouse pricing.',
  },
  // Additional Home & Lifestyle shows
  {
    id: 'streamer-home-braai',
    title: 'Heritage Fire & Wood-Smoked Brisket Braai Masterclass',
    eyebrow: 'Home & Lifestyle · Food & Cooking',
    formats: ['Live Now', 'Classes', 'Home & Lifestyle'],
    primaryCategory: 'home_lifestyle',
    subTags: ['Food & Cooking'],
    streamFormat: 'CLASS',
    creatorName: 'Braai Boss Pieter',
    creatorHandle: 'braaiboss_za',
    creatorAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 55m',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=700&auto=format&fit=crop&q=80',
    viewers: 3290,
    tipsRaisedZAR: 6350,
    description: 'Live hardwood fire control, spice rub ratios, and cast-iron potjie workshop with rub starter packs.',
  },
  {
    id: 'streamer-home-ceramics',
    title: 'Soy Candle Pouring & Minimalist Home Ceramics DIY',
    eyebrow: 'Home & Lifestyle · DIY · Crafts',
    formats: ['Live Now', 'Classes', 'Home & Lifestyle'],
    primaryCategory: 'home_lifestyle',
    subTags: ['DIY', 'Crafts'],
    streamFormat: 'CLASS',
    creatorName: 'Karabo Studio',
    creatorHandle: 'karabo_home',
    creatorAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 45m',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?w=700&auto=format&fit=crop&q=80',
    viewers: 1850,
    tipsRaisedZAR: 3400,
    description: 'Hands-on botanical candle & ceramic vessel class — grab a complete studio DIY kit shipped via PUDO.',
  },
  {
    id: 'streamer-home-spaza',
    title: 'Artisan Coffee Roasts, Honey & Pantry Essentials Drop',
    eyebrow: 'Home & Lifestyle · Spaza/Essentials',
    formats: ['Live Now', 'Home & Lifestyle'],
    primaryCategory: 'home_lifestyle',
    subTags: ['Spaza/Essentials'],
    streamFormat: 'DROP',
    creatorName: 'Mzanzi Pantry Co.',
    creatorHandle: 'mzanzipantry',
    creatorAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '29:45',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=700&auto=format&fit=crop&q=80',
    viewers: 1540,
    tipsRaisedZAR: 2600,
    description: 'Small-batch KZN coffee beans, raw fynbos honey, and gourmet pantry bundles dropping fresh from the roastery.',
  },
  // Additional Music & Faith shows
  {
    id: 'streamer-music-prod',
    title: 'Amapiano Log-Drum & Private School Piano FL Studio Class',
    eyebrow: 'Music & Faith · Music Production',
    formats: ['Live Now', 'Classes', 'Music & Faith'],
    primaryCategory: 'music_faith',
    subTags: ['Music Production'],
    streamFormat: 'CLASS',
    creatorName: 'Mdu Beats Studio',
    creatorHandle: 'mdubeats_sa',
    creatorAvatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 60m',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=700&auto=format&fit=crop&q=80',
    viewers: 4120,
    tipsRaisedZAR: 8750,
    description: 'Step-by-step bassline sound design, chord progressions, and mix-bus masterclass with downloadable sample packs.',
  },
  {
    id: 'streamer-music-choir',
    title: 'Gospel Choir Harmonies & Live Vocal Technique Session',
    eyebrow: 'Music & Faith · Vocal/Choir Practice',
    formats: ['Live Now', 'Classes', 'Music & Faith'],
    primaryCategory: 'music_faith',
    subTags: ['Vocal/Choir Practice'],
    streamFormat: 'CLASS',
    creatorName: 'Nokuthula Voices',
    creatorHandle: 'nokuthula_choir',
    creatorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 45m',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=700&auto=format&fit=crop&q=80',
    viewers: 2860,
    tipsRaisedZAR: 5900,
    description: 'Interactive breath-control warmups, 4-part soprano/alto/tenor harmonies, and live vocal coaching.',
  },
  {
    id: 'streamer-music-faith',
    title: 'Midweek Word, Purpose & Interactive Bible Study Live',
    eyebrow: 'Music & Faith · Bible Study / Teachings',
    formats: ['Live Now', 'Classes', 'Music & Faith'],
    primaryCategory: 'music_faith',
    subTags: ['Bible Study / Teachings'],
    streamFormat: 'CLASS',
    creatorName: 'Pastor Sizwe Live',
    creatorHandle: 'pastorsizwe_za',
    creatorAvatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: 'CLASS · 50m',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1504052434569-70ad5836ab65?w=700&auto=format&fit=crop&q=80',
    viewers: 3670,
    tipsRaisedZAR: 7300,
    description: 'Interactive scripture study, downloadable devotionals, and live community prayer & Q&A.',
  },
  {
    id: 'streamer-music-afrohouse',
    title: 'Camps Bay Sunset Afro-House Vinyl & Acoustic Live Set',
    eyebrow: 'Music & Faith · Concerts · DJ Sets',
    formats: ['Live Now', 'Upcoming', 'Music & Faith'],
    primaryCategory: 'music_faith',
    subTags: ['DJ Sets', 'Concerts'],
    streamFormat: 'LIVE',
    creatorName: 'Sasha Soul CPT',
    creatorHandle: 'sashasoul_cpt',
    creatorAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '1:08:22',
    isLive: true,
    isUpcoming: true,
    startsInLabel: 'Starts in 02h 45m',
    imageUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=700&auto=format&fit=crop&q=80',
    viewers: 5940,
    tipsRaisedZAR: 11200,
    description: 'Golden-hour Afro-House and soulful percussion streamed live from the Atlantic Seaboard.',
  },
  // Additional Events & Nightlife shows (strictly LIVE / DROP / AUCTION — no CLASS per taxonomy)
  {
    id: 'streamer-events-braam',
    title: 'Braamfontein First Thursdays Pop-Up Street Market Live',
    eyebrow: 'Events & Nightlife · Pop-Ups · Markets',
    formats: ['Live Now', 'Events & Nightlife'],
    primaryCategory: 'events_nightlife',
    subTags: ['Pop-Ups', 'Markets'],
    streamFormat: 'LIVE',
    creatorName: 'Braam Collective',
    creatorHandle: 'braam_collective',
    creatorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '58:14',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=700&auto=format&fit=crop&q=80',
    viewers: 4210,
    tipsRaisedZAR: 6850,
    description: 'Walking live through Joburg’s hottest First Thursdays stalls — shop limited pop-up merch directly from the stream.',
  },
  {
    id: 'streamer-events-comedy',
    title: 'Melville Rooftop Stand-Up Comedy & Crowd Work Live',
    eyebrow: 'Events & Nightlife · Comedy',
    formats: ['Live Now', 'Events & Nightlife'],
    primaryCategory: 'events_nightlife',
    subTags: ['Comedy'],
    streamFormat: 'LIVE',
    creatorName: 'Kagiso Laughs',
    creatorHandle: 'kagisolaughs_sa',
    creatorAvatar: 'https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '46:30',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1527224857830-43a7acc85260?w=700&auto=format&fit=crop&q=80',
    viewers: 3890,
    tipsRaisedZAR: 5700,
    description: 'Uncut South African stand-up showcase live from Melville with VIP show ticket drops and chat shoutouts.',
  },
  {
    id: 'streamer-events-festival',
    title: 'Durban Summer Festival Backstage & VIP Wristband Drop',
    eyebrow: 'Events & Nightlife · Festivals · Launch Parties',
    formats: ['Live Now', 'Upcoming', 'Events & Nightlife'],
    primaryCategory: 'events_nightlife',
    subTags: ['Festivals', 'Launch Parties'],
    streamFormat: 'DROP',
    creatorName: 'Durban Wave Live',
    creatorHandle: 'durbanwave_live',
    creatorAvatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '1:02:05',
    isLive: true,
    isUpcoming: true,
    startsInLabel: 'Starts in 05h 00m',
    imageUrl: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=700&auto=format&fit=crop&q=80',
    viewers: 6150,
    tipsRaisedZAR: 10400,
    description: 'Backstage artist interviews, main-stage soundchecks, and limited VIP access passes dropping live.',
  },
  {
    id: 'streamer-events-launch',
    title: 'Sandton Secret Sneaker & Capsule Launch Party Auction',
    eyebrow: 'Events & Nightlife · Launch Parties · Pop-Ups',
    formats: ['Live Now', 'Events & Nightlife'],
    primaryCategory: 'events_nightlife',
    subTags: ['Launch Parties', 'Pop-Ups'],
    streamFormat: 'AUCTION',
    creatorName: 'JHB Night Vault',
    creatorHandle: 'jhb_nightvault',
    creatorAvatar: 'https://images.unsplash.com/photo-1531384441138-2736e62e0919?w=240&auto=format&fit=crop&q=80',
    verified: true,
    duration: '39:18',
    isLive: true,
    imageUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=700&auto=format&fit=crop&q=80',
    viewers: 3420,
    tipsRaisedZAR: 6100,
    description: 'Exclusive capsule launch afterparty streaming live from Sandton with numbered 1-of-1 collab auctions.',
  },
];

const SHOWCASE_LIVE_STREAMS: LiveStream[] = [
  {
    id: 'showcase-live-education',
    title: 'Matric Maths & Physical Sciences Exam Prep',
    streamTitle: 'MATRIC MATHS BOOTCAMP',
    creatorName: 'Dr. Thandi Mokoena',
    creatorAvatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=240&auto=format&fit=crop&q=80',
    category: 'Education',
    macroCategory: 'spark',
    primaryCategory: 'education',
    subTags: ['Tutoring & Exam Prep'],
    streamFormat: 'CLASS',
    thumbnailUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=700&auto=format&fit=crop&q=80',
    viewerCount: 3120,
    isLive: true,
    inventory: [
      {
        id: 'item-matric-seat',
        title: 'Matric Paper 1 Live Seat + Formula PDF Pack',
        price: 180,
        category: 'Education',
        macroCategory: 'spark',
        type: 'Digital',
        listingType: 'sell-only',
        imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=500&auto=format&fit=crop&q=80',
        description: 'Interactive live class seat with downloadable revision notes & 1-on-1 Q&A follow-up.',
      },
    ],
    currentItem: {
      id: 'item-matric-seat',
      title: 'Matric Paper 1 Live Seat + Formula PDF Pack',
      startingBid: 180,
      currentBid: 180,
      highestBidder: '@lerato_pta',
      timerSeconds: 45,
      isSold: false,
      listingType: 'sell-only',
      price: 180,
      isDigital: true,
      imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=500&auto=format&fit=crop&q=80',
      description: 'Interactive live class seat with downloadable revision notes & 1-on-1 Q&A follow-up.',
    },
  },
  {
    id: 'showcase-live-sneakers',
    title: 'Grail Sneaker Vault Live',
    streamTitle: 'GRAIL SNEAKER VAULT',
    creatorName: 'Lwazi Drops',
    creatorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop&q=80',
    category: 'Fashion & Beauty',
    macroCategory: 'market_live',
    primaryCategory: 'fashion_beauty',
    subTags: ['Sneakers'],
    streamFormat: 'AUCTION',
    thumbnailUrl: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=700&auto=format&fit=crop&q=80',
    viewerCount: 3840,
    isLive: true,
    inventory: [
      {
        id: 'item-grail-aj1',
        title: 'Air Jordan 1 Retro Chicago (UK 9)',
        price: 4850,
        category: 'Fashion & Kicks',
        macroCategory: 'market_live',
        type: 'Physical',
        listingType: 'auction',
        imageUrl: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=500&auto=format&fit=crop&q=80',
        description: 'Deadstock pair live on camera · Escrow protected & nationwide PUDO delivery.',
      },
      {
        id: 'item-dunk-panda',
        title: 'Nike Dunk Low Panda (UK 8)',
        price: 2150,
        category: 'Fashion & Kicks',
        macroCategory: 'market_live',
        type: 'Physical',
        listingType: 'auction',
        imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&auto=format&fit=crop&q=80',
        description: 'Box-fresh Dunk Low queued next — bidding unlocks once host places on display.',
      },
      {
        id: 'item-shell-jacket',
        title: 'Archive Technical Shell Jacket (L)',
        price: 2890,
        category: 'Fashion & Kicks',
        macroCategory: 'market_live',
        type: 'Physical',
        listingType: 'auction',
        imageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500&auto=format&fit=crop&q=80',
        description: 'Waterproof seam-sealed technical outerwear queued for later in the live room.',
      },
    ],
    currentItem: {
      id: 'item-grail-aj1',
      title: 'Air Jordan 1 Retro Chicago (UK 9)',
      startingBid: 2200,
      currentBid: 4850,
      highestBidder: '@kagiso_jhb',
      timerSeconds: 42,
      isSold: false,
      imageUrl: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=500&auto=format&fit=crop&q=80',
      description: 'Deadstock pair live on camera · Escrow protected & nationwide PUDO delivery.',
    },
  },
  {
    id: 'showcase-live-beadwork',
    title: 'Ndebele Beadwork Studio Live',
    streamTitle: 'BEADWORK STUDIO LIVE',
    creatorName: 'Zanele Art',
    creatorAvatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=240&auto=format&fit=crop&q=80',
    category: 'Art & Jewelry',
    macroCategory: 'spark',
    thumbnailUrl: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=700&auto=format&fit=crop&q=80',
    viewerCount: 2410,
    isLive: true,
    inventory: [
      {
        id: 'item-ndebele-art',
        title: 'Hand-Beaded Statement Piece',
        price: 1450,
        category: 'Art & Jewelry',
        macroCategory: 'spark',
        type: 'Physical',
        listingType: 'auction',
        imageUrl: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=500&auto=format&fit=crop&q=80',
        description: 'One-of-one handcrafted Johannesburg studio piece with certificate of authenticity.',
      },
      {
        id: 'item-woven-cuff',
        title: 'Geometric Woven Copper Cuff',
        price: 890,
        category: 'Art & Jewelry',
        macroCategory: 'spark',
        type: 'Physical',
        listingType: 'auction',
        imageUrl: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=500&auto=format&fit=crop&q=80',
        description: 'Queued next — artisan cuff inspected live once current piece sells.',
      },
    ],
    currentItem: {
      id: 'item-ndebele-art',
      title: 'Hand-Beaded Statement Piece',
      startingBid: 850,
      currentBid: 1450,
      highestBidder: '@lerato_cpt',
      timerSeconds: 28,
      isSold: false,
      imageUrl: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=500&auto=format&fit=crop&q=80',
      description: 'One-of-one handcrafted Johannesburg studio piece with certificate of authenticity.',
    },
  },
  {
    id: 'showcase-live-tech',
    title: 'Cape Town Flagship Tech Drop',
    streamTitle: 'FLAGSHIP TECH DROP',
    creatorName: 'Kagiso Tech',
    creatorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=240&auto=format&fit=crop&q=80',
    category: 'Tech',
    macroCategory: 'tech',
    thumbnailUrl: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=700&auto=format&fit=crop&q=80',
    viewerCount: 1920,
    isLive: true,
    inventory: [
      {
        id: 'item-iphone15',
        title: 'iPhone 15 Pro 256GB Titanium',
        price: 14500,
        category: 'Tech',
        macroCategory: 'tech',
        type: 'Physical',
        listingType: 'auction',
        imageUrl: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=500&auto=format&fit=crop&q=80',
        description: '98% battery health, unlocked ICASA unit inspected live on camera.',
      },
      {
        id: 'item-sony-xm5',
        title: 'Sony WH-1000XM5 Studio Matte',
        price: 5400,
        category: 'Tech',
        macroCategory: 'tech',
        type: 'Physical',
        listingType: 'auction',
        imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&auto=format&fit=crop&q=80',
        description: 'Queued next — complete with carry case and warranty slip.',
      },
    ],
    currentItem: {
      id: 'item-iphone15',
      title: 'iPhone 15 Pro 256GB Titanium',
      startingBid: 11000,
      currentBid: 14500,
      highestBidder: '@sipho_dbn',
      timerSeconds: 55,
      isSold: false,
      imageUrl: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=500&auto=format&fit=crop&q=80',
      description: '98% battery health, unlocked ICASA unit inspected live on camera.',
    },
  },
  {
    id: 'showcase-live-vault',
    title: 'Vintage Timepieces & Grails',
    streamTitle: 'VINTAGE WATCH VAULT',
    creatorName: 'Sipho Vault',
    creatorAvatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=240&auto=format&fit=crop&q=80',
    category: 'Collectibles',
    macroCategory: 'vault',
    thumbnailUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&auto=format&fit=crop&q=80',
    viewerCount: 1580,
    isLive: true,
    inventory: [
      {
        id: 'item-seiko-chrono',
        title: '1988 Seiko Chronograph Mint',
        price: 6400,
        category: 'Collectibles',
        macroCategory: 'vault',
        type: 'Physical',
        listingType: 'auction',
        imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop&q=80',
        description: 'Serviced mechanical chronograph with verified escrow inspection window.',
      },
      {
        id: 'item-psa10-slab',
        title: 'PSA 10 Holo Collector Slab',
        price: 9750,
        category: 'Collectibles',
        macroCategory: 'vault',
        type: 'Physical',
        listingType: 'auction',
        imageUrl: 'https://images.unsplash.com/photo-1613771404784-3a5686aa2be3?w=500&auto=format&fit=crop&q=80',
        description: 'Queued next — gem-mint slab stored in UV-protected sleeve.',
      },
    ],
    currentItem: {
      id: 'item-seiko-chrono',
      title: '1988 Seiko Chronograph Mint',
      startingBid: 4500,
      currentBid: 6400,
      highestBidder: '@naledi_pta',
      timerSeconds: 36,
      isSold: false,
      imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop&q=80',
      description: 'Serviced mechanical chronograph with verified escrow inspection window.',
    },
  },
];

const SHOWCASE_FLASH_DROPS: TimedAuctionListing[] = [
  {
    id: 'showcase-flash-1',
    title: 'Archive Technical Shell Jacket — Obsidian',
    description: '24-hour locked Flash Drop · Waterproof seam-sealed archive shell in size L.',
    startingBidZAR: 1800,
    currentBidZAR: 2890,
    highestBidder: '@thabo_jhb',
    bidsCount: 14,
    startTime: new Date().toISOString(),
    endTime: new Date(Date.now() + 18 * 3600 * 1000).toISOString(),
    timeLeftFormatted: '18h 24m left',
    isEnded: false,
    isSold: false,
    imageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=700&auto=format&fit=crop&q=80',
    macroCategory: 'market_live',
    category: 'Fashion & Kicks',
    subcategory: 'Streetwear',
    sellerId: 'naledi_archive',
    sellerName: 'Naledi Archive',
    sellerHandle: '@naledi_archive',
    sellerAvatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=240&auto=format&fit=crop&q=80',
    sellerRating: 4.9,
    condition: 'Mint',
  },
  {
    id: 'showcase-flash-2',
    title: 'PSA 10 Charizard Holo Grail Slab',
    description: '24-hour Flash Drop · Graded gem-mint collector slab with insured overnight courier.',
    startingBidZAR: 7500,
    currentBidZAR: 9750,
    highestBidder: '@lwazi_cpt',
    bidsCount: 21,
    startTime: new Date().toISOString(),
    endTime: new Date(Date.now() + 11 * 3600 * 1000).toISOString(),
    timeLeftFormatted: '11h 08m left',
    isEnded: false,
    isSold: false,
    imageUrl: 'https://images.unsplash.com/photo-1613771404784-3a5686aa2be3?w=700&auto=format&fit=crop&q=80',
    macroCategory: 'vault',
    category: 'Collectibles',
    subcategory: 'Trading Cards',
    sellerId: 'sipho_vault',
    sellerName: 'Sipho Vault',
    sellerHandle: '@sipho_vault',
    sellerAvatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=240&auto=format&fit=crop&q=80',
    sellerRating: 5.0,
    condition: 'PSA 10',
  },
  {
    id: 'showcase-flash-3',
    title: 'Brembo Performance Caliper Kit — Matte Black',
    description: '24-hour Motors Flash Drop · Verified OEM take-off kit inspected by Blaka Motors.',
    startingBidZAR: 6200,
    currentBidZAR: 8900,
    highestBidder: '@kagiso_jhb',
    bidsCount: 9,
    startTime: new Date().toISOString(),
    endTime: new Date(Date.now() + 6 * 3600 * 1000).toISOString(),
    timeLeftFormatted: '06h 41m left',
    isEnded: false,
    isSold: false,
    imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=700&auto=format&fit=crop&q=80',
    macroCategory: 'motors',
    category: 'Motors',
    subcategory: 'Performance Parts',
    sellerId: 'thabo_motors',
    sellerName: 'Thabo Motors',
    sellerHandle: '@thabo_motors',
    sellerAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=240&auto=format&fit=crop&q=80',
    sellerRating: 4.8,
    condition: 'Like New',
  },
];

export default function WebStreamingShell({
  enabled = true,
  children,
  activeTab,
  onChangeTab,
  activeAppView = 'home',
  externalContent,
  onBack,
  focusedLiveStreamId,
  onClearFocusedLiveStream,
  initialMacroCategory,
  onClearInitialMacroCategory,
  streams,
  timedAuctions,
  currentUser,
  role,
  onNavigateStorefront,
  onRouteToCheckout,
  onNavigate,
  onOpenBecomeSellerModal,
  onOpenLogin,
  onOpenSignup,
  onSignOut,
  showToast,
}: WebStreamingShellProps) {
  const [isNavCollapsed, setIsNavCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [selectedMacro, setSelectedMacro] = useState<string>('all');
  const [feedMode, setFeedMode] = useState<'all' | 'live' | 'flash_drop'>('all');
  const [isMuted, setIsMuted] = useState(true);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [savedShortIds, setSavedShortIds] = useState<Record<string, boolean>>({});
  const [reminderIds, setReminderIds] = useState<Record<string, boolean>>({});
  const [followedCreators, setFollowedCreators] = useState<string[]>(['lwazi_cpt', 'zanele_art']);
  const [activeFeedIndex, setActiveFeedIndex] = useState(0);
  const [profileSubTab, setProfileSubTab] = useState<'activity' | 'purchases' | 'collections'>('activity');
  const [activeStory, setActiveStory] = useState<ShortStoryItem | null>(null);
  const [storyReply, setStoryReply] = useState('');

  // Unified Main Live Screen State (Image 1 + ALL Image 2 live bidding, live chat, and queue features!)
  const [joinedLiveIds, setJoinedLiveIds] = useState<Record<string, boolean>>({});
  const [liveBidPrices, setLiveBidPrices] = useState<Record<string, number>>({});
  const [liveHighestBidders, setLiveHighestBidders] = useState<Record<string, string>>({});
  const [liveCustomBidInput, setLiveCustomBidInput] = useState('');
  const [desktopSidePanel, setDesktopSidePanel] = useState<'closed' | 'chat' | 'queue'>('closed');
  const [mobileOverlayPanel, setMobileOverlayPanel] = useState<'closed' | 'chat' | 'queue'>('closed');
  const [liveChatMessages, setLiveChatMessages] = useState<
    Record<string, { id: string; user: string; text: string; isBid?: boolean }[]>
  >({});
  const [liveChatInput, setLiveChatInput] = useState('');
  const [quickViewItem, setQuickViewItem] = useState<FeedCardItem | null>(null);
  const [inspectedQueueItem, setInspectedQueueItem] = useState<QueuePreviewItem | null>(null);
  const [tickNow, setTickNow] = useState(0);

  // Streamers Tab State (Sidebar Categories + Hero Carousel + Bento + Fullscreen Video + Paid Tickets + ZAR Tipping)
  const [streamerSubTab, setStreamerSubTab] = useState<StreamerFilterTab>('Live Now');
  const [streamerSearch, setStreamerSearch] = useState('');
  const [streamerHeroIndex, setStreamerHeroIndex] = useState(0);
  const [showAllRecommendedShows, setShowAllRecommendedShows] = useState(false);
  const streamerStoriesRef = useRef<HTMLDivElement | null>(null);
  const [customStreamerShows, setCustomStreamerShows] = useState<StreamerShowItem[]>([]);
  const [setupPaidEntryEnabled, setSetupPaidEntryEnabled] = useState(true);
  const [setupTicketPriceZAR, setSetupTicketPriceZAR] = useState('120');
  const [setupTicketPerks, setSetupTicketPerks] = useState('Live interactive class access + downloadable notes & Q&A');
  const [unlockedTicketIds, setUnlockedTicketIds] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('blaka_unlocked_stream_tickets_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [ticketPriceOverrides, setTicketPriceOverrides] = useState<Record<string, number>>({});
  const [isEditingShowTicket, setIsEditingShowTicket] = useState(false);
  const [editShowTicketInput, setEditShowTicketInput] = useState('');
  const [isStreamSetupModalOpen, setIsStreamSetupModalOpen] = useState(false);
  const [setupStreamTitle, setSetupStreamTitle] = useState('');
  const [setupPrimaryCategory, setSetupPrimaryCategory] = useState<PrimaryCategoryId>('education');
  const [setupSubTags, setSetupSubTags] = useState<string[]>(['tutoring_exam_prep']);
  const [setupFormat, setSetupFormat] = useState<StreamFormatTag>('CLASS');
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [watchLaterIds, setWatchLaterIds] = useState<Record<string, boolean>>({});
  const [activeStreamerShow, setActiveStreamerShow] = useState<StreamerShowItem | null>(null);
  const [isStreamerFullscreen, setIsStreamerFullscreen] = useState(false);
  const [tipAmountZAR, setTipAmountZAR] = useState<number>(50);
  const [customTipInput, setCustomTipInput] = useState('');
  const [tipNoteInput, setTipNoteInput] = useState('');
  const [streamerTipTotals, setStreamerTipTotals] = useState<Record<string, number>>({});
  const [streamerChatLog, setStreamerChatLog] = useState<
    Record<string, { id: string; user: string; text: string; tipZAR?: number }[]>
  >({});

  // In-Stream Merch / Brand Products State (Sellers can add merch & set ZAR price; Buyers can buy!)
  const [showMerchMap, setShowMerchMap] = useState<Record<string, StreamerMerchProduct[]>>({
    'streamer-1': [
      {
        id: 'merch-jhb-hoodie',
        title: 'Joburg Unfiltered Heavyweight Hoodie',
        priceZAR: 950,
        imageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=300&auto=format&fit=crop&q=80',
      },
    ],
    'streamer-2': [
      {
        id: 'merch-vinyl-tee',
        title: 'Maboneng Vinyl Press Oversized Tee',
        priceZAR: 550,
        imageUrl: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=300&auto=format&fit=crop&q=80',
      },
    ],
    'streamer-3': [
      {
        id: 'merch-lwazi-cap',
        title: 'Lwazi Drops Embroidered Studio Cap',
        priceZAR: 420,
        imageUrl: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=300&auto=format&fit=crop&q=80',
      },
    ],
  });
  const [isAddingShowMerch, setIsAddingShowMerch] = useState(false);
  const [newMerchTitle, setNewMerchTitle] = useState('');
  const [newMerchPrice, setNewMerchPrice] = useState('');

  // Unified Account & Settings Modals (Per user spec: Become a Seller, Account, and Settings are modals!)
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [settingsCourier, setSettingsCourier] = useState(currentUser.preferredCourier || 'PUDO Smart Locker');
  const [settingsNotifications, setSettingsNotifications] = useState(currentUser.notificationsEnabled ?? true);
  const [settingsQuietMode, setSettingsQuietMode] = useState(false);

  const feedScrollRef = useRef<HTMLDivElement | null>(null);
  const streamerVideoStageRef = useRef<HTMLDivElement | null>(null);

  // Live 1-second ticker for Upcoming drop countdowns & live room auction timers
  useEffect(() => {
    const id = window.setInterval(() => setTickNow((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (initialMacroCategory) {
      setSelectedMacro(initialMacroCategory);
      onClearInitialMacroCategory?.();
    }
  }, [initialMacroCategory, onClearInitialMacroCategory]);

  const isAuthenticated = Boolean(
    role !== 'unauthenticated' &&
      currentUser?.id &&
      currentUser.id.trim().length > 0 &&
      currentUser.handle &&
      currentUser.handle !== '@guest'
  );
  const isVerifiedSeller = role === 'seller' || Boolean(currentUser?.isSeller);
  const canHostShow = isVerifiedSeller || role === 'admin';
  const slotContent = externalContent ?? (activeAppView !== 'home' ? children : undefined);
  const isHomeShell = activeAppView === 'home' && !slotContent;

  const navigateShellTab = (tab: WebStreamingTab) => {
    onChangeTab(tab);
    if (activeAppView !== 'home') {
      onNavigate('home');
    }
  };

  // Merge real Neon DB streams & timed auctions with curated SA showcase rooms
  const effectiveStreams = useMemo<LiveStream[]>(() => {
    const normalizedDb = (streams || []).map((s, idx) => {
      const fallback = SHOWCASE_LIVE_STREAMS[idx % SHOWCASE_LIVE_STREAMS.length];
      return {
        ...s,
        title: cleanDisplayTitle(s.title, fallback.title || 'Live Auction Room'),
        streamTitle: cleanDisplayTitle(s.streamTitle || s.title, fallback.streamTitle || 'LIVE DROP'),
        creatorAvatar: safeImage(s.creatorAvatar, fallback.creatorAvatar),
        thumbnailUrl: safeImage(s.thumbnailUrl || s.currentItem?.imageUrl, fallback.thumbnailUrl),
        inventory: s.inventory && s.inventory.length > 0 ? s.inventory : fallback.inventory,
        currentItem: s.currentItem
          ? {
              ...s.currentItem,
              title: cleanDisplayTitle(s.currentItem.title, fallback.currentItem.title),
              imageUrl: safeImage(s.currentItem.imageUrl, fallback.currentItem.imageUrl),
            }
          : fallback.currentItem,
      };
    });

    if (normalizedDb.length >= 4) return normalizedDb;
    const existingIds = new Set(normalizedDb.map((s) => s.id));
    const additions = SHOWCASE_LIVE_STREAMS.filter((s) => !existingIds.has(s.id));
    return [...normalizedDb, ...additions];
  }, [streams]);

  const effectiveFlashDrops = useMemo<TimedAuctionListing[]>(() => {
    const normalizedDb = (timedAuctions || []).map((ta, idx) => {
      const fallback = SHOWCASE_FLASH_DROPS[idx % SHOWCASE_FLASH_DROPS.length];
      return {
        ...ta,
        title: cleanDisplayTitle(ta.title, fallback.title),
        imageUrl: safeImage(ta.imageUrl, fallback.imageUrl),
        sellerAvatar: safeImage(ta.sellerAvatar, fallback.sellerAvatar),
      };
    });

    if (normalizedDb.length >= 3) return normalizedDb;
    const existingIds = new Set(normalizedDb.map((t) => t.id));
    const additions = SHOWCASE_FLASH_DROPS.filter((t) => !existingIds.has(t.id));
    return [...normalizedDb, ...additions];
  }, [timedAuctions]);

  // Build 4 MIXED VERTICAL FEED CARD FORMATS:
  // 1. Live Stream Preview (with inline Join Live bidding + Queue/Chat side panel)
  // 2. Shoppable Blaka Shorts (Pre-Recorded 24/7 Buy Now / Place Bid + Save/Wishlist)
  // 3. Upcoming Drop Countdown Cards (live timer + Notify Me)
  // 4. Auction Highlight / "Sold!" Clips (SOLD FOR R 9 750 + Follow Seller / See Similar)
  const feedItems = useMemo<FeedCardItem[]>(() => {
    const liveCards: FeedCardItem[] = effectiveStreams.map((s, idx) => {
      const handle = s.creatorName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      const showcaseVideo =
        idx === 0
          ? `${R2_SHOWCASE_BASE}/Man_showcasing_vintage_sneakers___cd29e42f_1080p_fffd4692.mp4`
          : idx === 1
            ? `${R2_SHOWCASE_BASE}/Artist_displaying_beaded_artwork_845621c6_1080p_267a32f7.mp4`
            : undefined;

      const currentId = s.currentItem?.id || `cur-${s.id}`;
      const currentEntry: QueuePreviewItem = {
        id: currentId,
        title: s.currentItem?.title || s.title || 'Featured Live Lot',
        priceZAR: s.currentItem?.currentBid || s.currentItem?.price || s.currentItem?.startingBid || 1450,
        imageUrl: safeImage(s.currentItem?.imageUrl || s.thumbnailUrl, DEFAULT_PRODUCT_IMAGE),
        description:
          s.currentItem?.description ||
          'Currently on display — join live to bid or buy now.',
        isCurrent: true,
        positionLabel: 'On Display Now',
        listingType: s.currentItem?.listingType || 'auction',
      };

      const queuedRest: QueuePreviewItem[] = (s.inventory || [])
        .filter((inv) => inv.id !== currentId)
        .map((inv, qIdx) => ({
          id: inv.id,
          title: cleanDisplayTitle(inv.title, `Queued Lot #${qIdx + 2}`),
          priceZAR: inv.price || inv.startingBidZAR || 950,
          imageUrl: safeImage(inv.imageUrl, DEFAULT_PRODUCT_IMAGE),
          description:
            inv.description || 'Queued by seller — view-only until brought on display.',
          isCurrent: false,
          positionLabel: qIdx === 0 ? 'Up Next · View Only' : `Queue #${qIdx + 2} · View Only`,
          listingType: inv.listingType,
        }));

      return {
        id: `live-${s.id}`,
        kind: 'live',
        title: s.streamTitle || s.title || s.currentItem?.title || 'Live Auction Room',
        caption:
          s.currentItem?.description ||
          `Live ZAR auction in ${s.category} · Escrow protected & nationwide PUDO shipping.`,
        productTitle: currentEntry.title,
        priceZAR: currentEntry.priceZAR,
        productImage: currentEntry.imageUrl,
        mediaImage: safeImage(s.thumbnailUrl || s.currentItem?.imageUrl, DEFAULT_PRODUCT_IMAGE),
        videoUrl: showcaseVideo,
        creatorName: s.creatorName,
        creatorHandle: `@${handle}`,
        creatorAvatar: safeImage(s.creatorAvatar, DEFAULT_AVATAR),
        viewerCount: s.viewerCount || 420 + idx * 180,
        category: s.category || 'Fashion & Kicks',
        macroCategory: s.macroCategory || 'market_live',
        badgeLabel: 'ON DISPLAY · LIVE',
        timeMeta: 'LIVE NOW',
        ctaLabel: 'Join Live',
        ctaMode: 'join_live',
        highestBidder: s.currentItem?.highestBidder || '@kagiso_jhb',
        queueItems: [currentEntry, ...queuedRest],
        stream: s,
      };
    });

    // 2. Shoppable Blaka Shorts (Pre-recorded 15-30s selling static inventory 24/7)
    const shoppableShortCards: FeedCardItem[] = [
      {
        id: 'short-naledi-jacket',
        kind: 'short',
        title: 'Archive Technical Shell — 24/7 Shoppable Short',
        caption: 'Seam-sealed weatherproof outer shell close-up. Size L, deadstock archive condition — ships via PUDO.',
        productTitle: 'Archive Technical Shell Jacket',
        priceZAR: 2890,
        productImage: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500&auto=format&fit=crop&q=80',
        mediaImage: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format&fit=crop&q=80',
        creatorName: 'Naledi Archive',
        creatorHandle: '@naledi_archive',
        creatorAvatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=240&auto=format&fit=crop&q=80',
        viewerCount: 1680,
        category: 'Fashion & Kicks',
        macroCategory: 'market_live',
        badgeLabel: 'SHOPPABLE SHORT',
        timeMeta: '0:24 · 24/7 DROP',
        ctaLabel: 'Place Bid',
        ctaMode: 'place_bid',
        queueItems: [],
        timedAuction: effectiveFlashDrops[0],
      },
      {
        id: 'short-thabo-brembo',
        kind: 'short',
        title: 'Brembo Performance Caliper Test & Unboxing',
        caption: 'Genuine OEM take-off performance set inspected by Blaka Motors. Ready to ship nationwide today.',
        productTitle: 'Brembo Caliper Kit — Matte Black',
        priceZAR: 8900,
        productImage: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=500&auto=format&fit=crop&q=80',
        mediaImage: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800&auto=format&fit=crop&q=80',
        creatorName: 'Thabo Motors',
        creatorHandle: '@thabo_motors',
        creatorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=240&auto=format&fit=crop&q=80',
        viewerCount: 1290,
        category: 'Motors',
        macroCategory: 'motors',
        badgeLabel: 'SHOPPABLE SHORT',
        timeMeta: '0:19 · BUY NOW',
        ctaLabel: 'Buy Now',
        ctaMode: 'buy_now',
        queueItems: [],
      },
    ];

    // 3. Upcoming Drop Countdown Cards
    const upcomingDropCards: FeedCardItem[] = [
      {
        id: 'upcoming-friday-grails',
        kind: 'upcoming',
        title: 'Friday Night R50 Start Sneaker & Streetwear Mega Raid',
        caption: '40+ deadstock pairs, archive outerwear, and surprise grail drops. Tap Notify Me so you never miss Lot #1.',
        productTitle: 'Friday Grail Raid (40+ Lots)',
        priceZAR: 50,
        productImage: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&auto=format&fit=crop&q=80',
        mediaImage: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80',
        creatorName: 'Lwazi Drops',
        creatorHandle: '@lwazi_cpt',
        creatorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop&q=80',
        viewerCount: 2310,
        category: 'Fashion & Kicks',
        macroCategory: 'market_live',
        badgeLabel: 'UPCOMING DROP',
        timeMeta: 'REMINDER',
        ctaLabel: 'Notify Me',
        ctaMode: 'notify_me',
        countdownSeconds: 2 * 3600 + 15 * 60 + 42,
        queueItems: [],
      },
    ];

    // 4. Auction Highlight / "Sold!" FOMO Clips
    const soldHighlightCards: FeedCardItem[] = [
      {
        id: 'sold-psa10-charizard',
        kind: 'sold_clip',
        title: 'Final-Second Bidding War — PSA 10 Charizard Holo!',
        caption: '18 bids in the last 10 seconds before the gavel dropped at R 9 750. Follow @sipho_vault for the next card break.',
        productTitle: 'PSA 10 Charizard Holo Grail Slab',
        priceZAR: 9750,
        soldPriceZAR: 9750,
        productImage: 'https://images.unsplash.com/photo-1613771404784-3a5686aa2be3?w=500&auto=format&fit=crop&q=80',
        mediaImage: 'https://images.unsplash.com/photo-1613771404784-3a5686aa2be3?w=800&auto=format&fit=crop&q=80',
        creatorName: 'Sipho Vault',
        creatorHandle: '@sipho_vault',
        creatorAvatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=240&auto=format&fit=crop&q=80',
        viewerCount: 6840,
        category: 'Collectibles',
        macroCategory: 'vault',
        badgeLabel: 'SOLD FOR R 9 750',
        timeMeta: 'HIGHLIGHT CLIP',
        ctaLabel: 'Follow Seller',
        ctaMode: 'sold',
        queueItems: [],
      },
    ];

    // Interleave all 4 card formats cleanly so users experience every format while scrolling!
    const combined: FeedCardItem[] = [];
    if (liveCards[0]) combined.push(liveCards[0]);
    if (shoppableShortCards[0]) combined.push(shoppableShortCards[0]);
    if (liveCards[1]) combined.push(liveCards[1]);
    if (upcomingDropCards[0]) combined.push(upcomingDropCards[0]);
    if (soldHighlightCards[0]) combined.push(soldHighlightCards[0]);
    if (liveCards[2]) combined.push(liveCards[2]);
    if (shoppableShortCards[1]) combined.push(shoppableShortCards[1]);
    for (let i = 3; i < liveCards.length; i++) {
      combined.push(liveCards[i]);
    }

    const q = searchQuery.trim().toLowerCase();
    return combined.filter((item) => {
      if (feedMode === 'live' && item.kind !== 'live') return false;
      if (feedMode === 'flash_drop' && item.kind !== 'short' && item.kind !== 'upcoming') {
        return false;
      }
      if (selectedMacro !== 'all' && item.macroCategory !== selectedMacro) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.productTitle.toLowerCase().includes(q) &&
        !item.creatorName.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [effectiveStreams, effectiveFlashDrops, feedMode, selectedMacro, searchQuery]);

  // If user clicked a specific live stream from Shop / Favourites / Shorts, scroll Feed directly to it and join live!
  useEffect(() => {
    if (!focusedLiveStreamId || activeTab !== 'feed') return;
    const targetFeedId = `live-${focusedLiveStreamId}`;
    const idx = feedItems.findIndex((f) => f.id === targetFeedId || f.stream?.id === focusedLiveStreamId);
    if (idx >= 0) {
      setActiveFeedIndex(idx);
      const targetCard = feedItems[idx];
      if (isAuthenticated) {
        setJoinedLiveIds((prev) => ({ ...prev, [targetCard.id]: true }));
        setDesktopSidePanel('chat');
      } else {
        setDesktopSidePanel('closed');
      }
      window.setTimeout(() => {
        const el = feedScrollRef.current;
        if (el) el.scrollTo({ top: idx * el.clientHeight, behavior: 'smooth' });
      }, 60);
    }
    onClearFocusedLiveStream?.();
  }, [focusedLiveStreamId, activeTab, feedItems, onClearFocusedLiveStream]);

  const activeFeedCard = feedItems[activeFeedIndex] || feedItems[0] || null;

  // Shop page filtered data (Canonical 7 Primary Categories pill bar)
  const mapLegacyMacroToPrimary = (raw?: string, categoryText?: string): PrimaryCategoryId => {
    const val = `${raw || ''} ${categoryText || ''}`.toLowerCase();
    if (val.includes('education') || val.includes('matric') || val.includes('tutor') || val.includes('coding') || val.includes('class')) return 'education';
    if (val.includes('sport') || val.includes('fitness') || val.includes('workout') || val.includes('bootcamp')) return 'sports_fitness';
    if (val.includes('tech') || val.includes('gaming') || val.includes('phone') || val.includes('motor') || val.includes('audio')) return 'tech_gaming';
    if (val.includes('home') || val.includes('lifestyle') || val.includes('art') || val.includes('spark') || val.includes('bead') || val.includes('craft') || val.includes('cook')) return 'home_lifestyle';
    if (val.includes('music') || val.includes('faith') || val.includes('gospel') || val.includes('dj')) return 'music_faith';
    if (val.includes('event') || val.includes('nightlife') || val.includes('comedy') || val.includes('festival')) return 'events_nightlife';
    return 'fashion_beauty';
  };

  const filteredShopShorts = useMemo(() => {
    if (selectedMacro === 'all') return SHOP_SHORTS;
    const exact = SHOP_SHORTS.filter(
      (s) => s.macroCategory === selectedMacro || mapLegacyMacroToPrimary(s.macroCategory, s.sublabel) === selectedMacro
    );
    return exact.length > 0 ? exact : SHOP_SHORTS;
  }, [selectedMacro]);

  const filteredShopFlashDrops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return effectiveFlashDrops.filter((ta) => {
      if (
        selectedMacro !== 'all' &&
        ta.macroCategory !== selectedMacro &&
        mapLegacyMacroToPrimary(ta.macroCategory, ta.category || ta.title) !== selectedMacro
      ) {
        return false;
      }
      if (
        q &&
        !ta.title.toLowerCase().includes(q) &&
        !(ta.sellerHandle || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [effectiveFlashDrops, selectedMacro, searchQuery]);

  const shopLiveStreams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return effectiveStreams.filter((s) => {
      if (
        selectedMacro !== 'all' &&
        s.primaryCategory !== selectedMacro &&
        (s.macroCategory || 'market_live') !== selectedMacro &&
        mapLegacyMacroToPrimary(s.macroCategory, `${s.category || ''} ${s.title || ''}`) !== selectedMacro
      ) {
        return false;
      }
      if (
        q &&
        !(s.streamTitle || s.title || '').toLowerCase().includes(q) &&
        !s.creatorName.toLowerCase().includes(q) &&
        !(s.category || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [effectiveStreams, selectedMacro, searchQuery]);

  const favouriteCreators = useMemo(() => {
    const seen = new Set<string>();
    const list: { id: string; name: string; handle: string; avatar: string; isLive: boolean; stream?: LiveStream }[] = [];
    for (const s of effectiveStreams) {
      const handle = s.creatorName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      if (seen.has(handle)) continue;
      seen.add(handle);
      list.push({
        id: s.id,
        name: s.creatorName,
        handle,
        avatar: safeImage(s.creatorAvatar, DEFAULT_AVATAR),
        isLive: true,
        stream: s,
      });
    }
    for (const st of SHOP_SHORTS) {
      const handle = st.handle.toLowerCase();
      if (seen.has(handle)) continue;
      seen.add(handle);
      list.push({
        id: st.id,
        name: st.name,
        handle,
        avatar: st.imageUrl,
        isLive: false,
      });
    }
    return list.slice(0, 10);
  }, [effectiveStreams]);

  const allStreamerShows = useMemo(
    () => [...customStreamerShows, ...STREAMER_SHOWS],
    [customStreamerShows]
  );

  const getEffectiveTicketPrice = (show: StreamerShowItem): number => {
    if (ticketPriceOverrides[show.id] !== undefined) {
      return Math.max(0, ticketPriceOverrides[show.id]);
    }
    if (typeof show.ticketPriceZAR === 'number') {
      return Math.max(0, show.ticketPriceZAR);
    }
    return show.streamFormat === 'CLASS' ? 95 : 0;
  };

  const handleUnlockStreamerTicket = (show: StreamerShowItem, viaCheckout = false) => {
    const price = getEffectiveTicketPrice(show);
    if (price <= 0) return;
    if (!requireAuthForMoneyAction(`pay ${formatZAR(price)} to join this stream`)) return;

    if (viaCheckout) {
      setIsStreamerFullscreen(false);
      setActiveStreamerShow(null);
      onRouteToCheckout({
        streamId: show.id,
        title: `Live Stream Pass: ${show.title}`,
        price,
        sellerName: show.creatorName,
        sellerHandle: `@${show.creatorHandle}`,
        imageUrl: show.imageUrl,
        isDigital: true,
      });
      return;
    }

    setUnlockedTicketIds((prev) => {
      const next = { ...prev, [show.id]: true };
      try {
        localStorage.setItem('blaka_unlocked_stream_tickets_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    setStreamerTipTotals((prev) => ({
      ...prev,
      [show.id]: (prev[show.id] ?? show.tipsRaisedZAR) + price,
    }));
    const viewerHandle = currentUser.handle?.startsWith('@')
      ? currentUser.handle
      : `@${currentUser.handle || 'buyer'}`;
    setStreamerChatLog((prev) => ({
      ...prev,
      [show.id]: [
        ...(prev[show.id] || [
          {
            id: 'seed-1',
            user: '@kagiso_jhb',
            text: 'This session is pure value! Big love from Sandton 🔥',
            tipZAR: 100,
          },
          {
            id: 'seed-2',
            user: '@lerato_cpt',
            text: 'Tuning in live every week 🙌',
          },
        ]),
        {
          id: `ticket-${Date.now()}`,
          user: viewerHandle,
          text: `Unlocked paid class pass (${formatZAR(price)}) — ready to watch live!`,
          tipZAR: price,
        },
      ],
    }));
    showToast(`Ticket unlocked (${formatZAR(price)})! Enjoy "${show.title}" live.`, 'confirmation_number');
  };

  // Streamers grid filtered by Left Sidebar Top Categories + Global Navbar Search
  const filteredStreamerShows = useMemo(() => {
    const q = (streamerSearch.trim() || searchQuery.trim()).toLowerCase();
    return allStreamerShows.filter((show) => {
      if (!show.formats.includes(streamerSubTab)) return false;
      if (
        q &&
        !show.title.toLowerCase().includes(q) &&
        !show.creatorName.toLowerCase().includes(q) &&
        !show.creatorHandle.toLowerCase().includes(q) &&
        !show.eyebrow.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allStreamerShows, streamerSubTab, streamerSearch, searchQuery]);

  // Require login helper for Paying, Buying, Bidding, and Donating/Tipping (App must know who is acting!)
  const requireAuthForMoneyAction = (actionLabel: string): boolean => {
    if (isAuthenticated) return true;
    showToast(`Please log in to ${actionLabel} so Blaka knows who is placing this action.`, 'lock');
    onOpenLogin();
    return false;
  };

  const toggleLike = (id: string, label?: string) => {
    const next = !likedIds[id];
    setLikedIds((prev) => ({ ...prev, [id]: next }));
    if (next && label) showToast(`Saved "${label}" to Collections`, 'favorite');
  };

  const toggleSaveShort = (id: string, label: string) => {
    const next = !savedShortIds[id];
    setSavedShortIds((prev) => ({ ...prev, [id]: next }));
    showToast(next ? `Saved "${label}" to Wishlist` : 'Removed from Wishlist', 'bookmark');
  };

  const toggleReminder = (id: string, title: string) => {
    const next = !reminderIds[id];
    setReminderIds((prev) => ({ ...prev, [id]: next }));
    showToast(
      next ? `Reminder set! We'll alert you before "${title}" goes live.` : 'Reminder removed',
      'notifications_active'
    );
  };

  const toggleFollow = (handle: string) => {
    const clean = handle.replace(/^@/, '');
    const exists = followedCreators.includes(clean);
    setFollowedCreators((prev) =>
      exists ? prev.filter((h) => h !== clean) : [clean, ...prev]
    );
    showToast(
      exists ? `Unfollowed @${clean}` : `Following @${clean}`,
      exists ? 'person_remove' : 'person_add'
    );
  };

  const handleJoinLiveInline = (item: FeedCardItem) => {
    if (!requireAuthForMoneyAction('join the live auction & chat room')) return;
    setJoinedLiveIds((prev) => ({ ...prev, [item.id]: true }));
    setDesktopSidePanel('chat');
    showToast(`Joined ${item.creatorHandle}'s live room — bidding & chat active!`, 'live_tv');
  };

  const handlePlaceInlineLiveBid = (item: FeedCardItem, incrementOrCustom: number, isAbsolute = false) => {
    if (!requireAuthForMoneyAction('place a live bid')) return;
    const currentPrice = liveBidPrices[item.id] ?? item.priceZAR;
    const nextAmount = isAbsolute ? Math.round(incrementOrCustom) : currentPrice + incrementOrCustom;
    if (!Number.isFinite(nextAmount) || nextAmount <= currentPrice) {
      showToast(`Bid must exceed current bid of ${formatZAR(currentPrice)}`, 'gavel');
      return;
    }
    const bidderHandle = currentUser.handle.startsWith('@')
      ? currentUser.handle
      : `@${currentUser.handle}`;

    setLiveBidPrices((prev) => ({ ...prev, [item.id]: nextAmount }));
    setLiveHighestBidders((prev) => ({ ...prev, [item.id]: bidderHandle }));
    setLiveCustomBidInput('');
    setLiveChatMessages((prev) => {
      const existing = prev[item.id] || [
        { id: 's1', user: '@kagiso_jhb', text: 'Fire drop! Condition looks mint 🔥' },
        { id: 's2', user: '@lerato_cpt', text: 'Watching live from Cape Town!' },
      ];
      return {
        ...prev,
        [item.id]: [
          ...existing,
          {
            id: `bid-${Date.now()}`,
            user: bidderHandle,
            text: `Placed live bid of ${formatZAR(nextAmount)} on ${item.productTitle}`,
            isBid: true,
          },
        ],
      };
    });
    showToast(`Bid of ${formatZAR(nextAmount)} placed on "${item.productTitle}"!`, 'gavel');
  };

  const handleSendInlineLiveChat = (item: FeedCardItem, e: React.FormEvent) => {
    e.preventDefault();
    if (!liveChatInput.trim()) return;
    if (!requireAuthForMoneyAction('chat in live auctions')) return;
    const sender = currentUser.handle.startsWith('@') ? currentUser.handle : `@${currentUser.handle}`;
    const text = liveChatInput.trim();
    setLiveChatMessages((prev) => {
      const existing = prev[item.id] || [
        { id: 's1', user: '@kagiso_jhb', text: 'Fire drop! Condition looks mint 🔥' },
        { id: 's2', user: '@lerato_cpt', text: 'Watching live from Cape Town!' },
      ];
      return {
        ...prev,
        [item.id]: [...existing, { id: `msg-${Date.now()}`, user: sender, text }],
      };
    });
    setLiveChatInput('');
  };

  const handleBuyCurrentOrShort = (item: FeedCardItem) => {
    if (!requireAuthForMoneyAction('buy or check out')) return;
    const finalPrice = liveBidPrices[item.id] ?? item.priceZAR;
    onRouteToCheckout({
      itemId: item.id,
      streamId: item.stream?.id,
      title: item.productTitle,
      price: finalPrice,
      sellerName: item.creatorName,
      sellerHandle: item.creatorHandle,
      imageUrl: item.productImage,
    });
  };

  const handleSendStreamerTip = (show: StreamerShowItem) => {
    if (!requireAuthForMoneyAction('pay, donate, or tip creators')) return;
    const parsedCustom = Number(customTipInput);
    const amount =
      customTipInput.trim() && Number.isFinite(parsedCustom) && parsedCustom >= 10
        ? Math.round(parsedCustom)
        : tipAmountZAR;
    const senderHandle = currentUser.handle.startsWith('@')
      ? currentUser.handle
      : `@${currentUser.handle}`;
    const note = tipNoteInput.trim() || `Supported @${show.creatorHandle} with ${formatZAR(amount)}!`;

    setStreamerTipTotals((prev) => ({
      ...prev,
      [show.id]: (prev[show.id] ?? show.tipsRaisedZAR) + amount,
    }));
    setStreamerChatLog((prev) => {
      const existing = prev[show.id] || [
        {
          id: 'seed-1',
          user: '@kagiso_jhb',
          text: 'This episode is pure fire! Big love from Sandton 🔥',
          tipZAR: 100,
        },
        {
          id: 'seed-2',
          user: '@lerato_cpt',
          text: 'Tuning in live every week 🙌',
        },
      ];
      return {
        ...prev,
        [show.id]: [
          ...existing,
          {
            id: `tip-${Date.now()}`,
            user: senderHandle,
            text: note,
            tipZAR: amount,
          },
        ],
      };
    });
    setCustomTipInput('');
    setTipNoteInput('');
    showToast(`Sent ${formatZAR(amount)} donation to @${show.creatorHandle}!`, 'volunteer_activism');
  };

  const toggleWatchLater = (show: StreamerShowItem) => {
    const next = !watchLaterIds[show.id];
    setWatchLaterIds((prev) => ({ ...prev, [show.id]: next }));
    showToast(
      next ? `Saved "${show.title}" to Watch Later` : 'Removed from Watch Later',
      'bookmark'
    );
  };

  const toggleStreamerFullscreen = () => {
    const next = !isStreamerFullscreen;
    setIsStreamerFullscreen(next);
    const el = streamerVideoStageRef.current;
    if (next && el && typeof el.requestFullscreen === 'function') {
      el.requestFullscreen().catch(() => {});
    } else if (!next && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsStreamerFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const scrollFeedBy = (delta: number) => {
    const el = feedScrollRef.current;
    if (!el) return;
    const nextIdx = Math.max(0, Math.min(feedItems.length - 1, activeFeedIndex + delta));
    setActiveFeedIndex(nextIdx);
    const cardHeight = el.clientHeight;
    el.scrollTo({ top: nextIdx * cardHeight, behavior: 'smooth' });
  };

  useEffect(() => {
    if (!isHomeShell || activeTab !== 'feed') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollFeedBy(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollFeedBy(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isHomeShell, activeTab, activeFeedIndex, feedItems.length]);

  const savedCollections = useMemo(() => {
    return feedItems
      .filter((f) => likedIds[f.id] || savedShortIds[f.id])
      .map((f) => ({
        id: f.id,
        title: f.productTitle,
        price: liveBidPrices[f.id] ?? f.priceZAR,
        imageUrl: f.productImage,
        sellerHandle: f.creatorHandle.replace(/^@/, ''),
      }));
  }, [feedItems, likedIds, savedShortIds, liveBidPrices]);

  const secondaryPageTitle = useMemo(() => {
    if (activeAppView === 'timed-auctions') return '24h Flash Drops';
    if (activeAppView === 'seller-onboarding') return 'Become a Seller';
    if (activeAppView === 'seller-dashboard' || activeAppView === 'seller-studio') return 'Seller Studio';
    if (activeAppView === 'seller-inventory') return 'Seller Inventory';
    if (activeAppView === 'seller-add-item') return 'List New Drop';
    if (activeAppView === 'seller-orders') return 'Seller Orders';
    if (activeAppView === 'seller-analytics') return 'Store Analytics';
    if (activeAppView === 'seller-storefront-builder') return 'Storefront Builder';
    if (activeAppView === 'checkout') return 'Escrow Checkout';
    if (activeAppView === 'orders' || activeAppView === 'purchases') return 'Orders & Escrow';
    if (activeAppView === 'account-settings') return 'Account Settings';
    if (activeAppView === 'inbox') return 'Messages';
    if (activeAppView === 'profile') return 'My Account';
    return 'Blaka Live';
  }, [activeAppView]);

  if (!enabled) {
    return <>{children}</>;
  }

  // Helper to render the Live Chat & Queue Panel (used in both Desktop Right Side Panel AND Mobile Overlay Drawer)
  const renderLiveSidePanelContent = (
    card: FeedCardItem,
    mode: 'chat' | 'queue',
    onSwitchMode: (m: 'chat' | 'queue') => void,
    onClose: () => void
  ) => {
    const msgs = liveChatMessages[card.id] || [
      { id: 's1', user: '@kagiso_jhb', text: 'Fire drop! Condition looks mint 🔥' },
      { id: 's2', user: '@lerato_cpt', text: 'Watching live from Cape Town!' },
    ];
    return (
      <div className="h-full w-full min-w-0 flex flex-col bg-[#0B0B0E] text-white">
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 bg-white/[0.05] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => onSwitchMode('chat')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors cursor-pointer ${
                mode === 'chat' ? 'bg-[#CCFF00] text-[#0A0A0A]' : 'text-white/70 hover:text-white'
              }`}
            >
              Live Chat
            </button>
            <button
              type="button"
              onClick={() => {
                onSwitchMode('queue');
                setInspectedQueueItem(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors cursor-pointer ${
                mode === 'queue' ? 'bg-[#CCFF00] text-[#0A0A0A]' : 'text-white/70 hover:text-white'
              }`}
            >
              Queue ({card.queueItems.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/15 flex items-center justify-center text-white cursor-pointer"
            aria-label="Close panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'chat' ? (
          <>
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              <div className="rounded-xl bg-[#8941FF]/15 border border-[#8941FF]/40 px-3 py-2 text-[11px] text-white/90 flex items-center gap-2">
                <BlakaMascot name="bubble" color="#CCFF00" eyeColor="#000000" size={16} />
                <span>
                  <span className="font-black text-[#CCFF00]">Live Room:</span> {card.creatorHandle} ·{' '}
                  {card.title}
                </span>
              </div>
              {msgs.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl px-3 py-2 text-xs break-words [overflow-wrap:anywhere] ${
                    m.isBid
                      ? 'bg-[#162713] border border-[#CCFF00]/45'
                      : 'bg-white/[0.04] border border-white/[0.06]'
                  }`}
                >
                  <span className="font-black text-[#CCFF00] mr-1.5">{m.user}</span>
                  <span className="text-white/85 break-words [overflow-wrap:anywhere]">{m.text}</span>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => handleSendInlineLiveChat(card, e)}
              className="p-3 border-t border-white/10 flex items-center gap-2 shrink-0 bg-[#08080A]"
            >
              <input
                type="text"
                value={liveChatInput}
                onChange={(e) => setLiveChatInput(e.target.value)}
                placeholder={isAuthenticated ? 'Say something live...' : 'Log in to chat & bid...'}
                className="flex-1 h-10 px-3.5 rounded-xl bg-[#16161A] border border-white/15 focus:border-[#CCFF00] text-xs text-white placeholder:text-white/45 outline-none"
              />
              <button
                type="submit"
                className="w-10 h-10 rounded-xl bg-[#CCFF00] hover:bg-[#D9FF40] text-[#0A0A0A] flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            <p className="text-[11px] text-white/55">
              Only the <strong className="text-[#CCFF00]">On Display</strong> item can be bought or bid on. Queued items are view-only.
            </p>
            {inspectedQueueItem ? (
              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={() => setInspectedQueueItem(null)}
                  className="text-xs font-bold text-[#CCFF00] flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Queue</span>
                </button>
                <img
                  src={inspectedQueueItem.imageUrl}
                  alt={inspectedQueueItem.title}
                  className="w-full h-44 object-cover rounded-2xl bg-black/40"
                />
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-black text-white/80 uppercase">
                    <Lock className="w-3 h-3 text-amber-300" />
                    {inspectedQueueItem.positionLabel}
                  </span>
                  <h4 className="text-sm font-black text-white">{inspectedQueueItem.title}</h4>
                  <p className="text-sm font-black text-[#CCFF00]">
                    {formatZAR(inspectedQueueItem.priceZAR)}
                  </p>
                </div>
                <p className="text-xs text-white/70 leading-relaxed">
                  {inspectedQueueItem.description}
                </p>
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] font-bold text-amber-200 flex items-center gap-2">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Bidding &amp; buying unlock once the host places this item on display.</span>
                </div>
              </div>
            ) : (
              card.queueItems.map((qItem) => (
                <div
                  key={qItem.id}
                  onClick={() => {
                    if (!qItem.isCurrent) setInspectedQueueItem(qItem);
                  }}
                  className={`p-3 rounded-2xl border flex items-center gap-3 transition-colors ${
                    qItem.isCurrent
                      ? 'bg-[#152113] border-[#CCFF00]'
                      : 'bg-[#141418] border-white/10 hover:border-white/25 cursor-pointer'
                  }`}
                >
                  <img
                    src={qItem.imageUrl}
                    alt={qItem.title}
                    className="w-12 h-12 rounded-xl object-cover shrink-0 bg-black/40"
                  />
                  <div className="flex-1 min-w-0">
                    <span
                      className={`inline-block text-[9px] font-black uppercase px-2 py-0.5 rounded-md mb-1 ${
                        qItem.isCurrent
                          ? 'bg-[#CCFF00] text-[#0A0A0A]'
                          : 'bg-white/10 text-white/70'
                      }`}
                    >
                      {qItem.positionLabel}
                    </span>
                    <p className="text-xs font-extrabold text-white truncate">{qItem.title}</p>
                    <p className="text-xs font-black text-[#CCFF00]">
                      {formatZAR(qItem.isCurrent ? liveBidPrices[card.id] ?? qItem.priceZAR : qItem.priceZAR)}
                    </p>
                  </div>
                  {qItem.isCurrent ? (
                    <button
                      type="button"
                      onClick={() => handlePlaceInlineLiveBid(card, 50)}
                      className="px-3 py-1.5 rounded-xl bg-[#CCFF00] text-[#0A0A0A] text-[10px] font-black shrink-0 cursor-pointer"
                    >
                      Bid +R50
                    </button>
                  ) : (
                    <span className="px-2 py-1 rounded-lg bg-white/[0.06] border border-white/10 text-[10px] font-bold text-white/60 inline-flex items-center gap-1 shrink-0">
                      <Lock className="w-3 h-3" />
                      <span>View</span>
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-[100dvh] w-full bg-[#000000] text-white flex flex-col overflow-hidden antialiased">
      {/* =================================================================== */}
      {/* TOP PURE-BLACK STREAMING HEADER                                     */}
      {/* =================================================================== */}
      <header className="h-14 sm:h-16 px-3 sm:px-5 bg-[#000000] border-b border-white/[0.07] flex items-center justify-between gap-2.5 shrink-0 z-40">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsNavCollapsed((c) => !c)}
            className="hidden md:flex w-9 h-9 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] items-center justify-center text-white/80 hover:text-[#CCFF00] transition-colors cursor-pointer"
            title={isNavCollapsed ? 'Expand navigation' : 'Collapse navigation'}
            aria-label={isNavCollapsed ? 'Expand navigation' : 'Collapse navigation'}
          >
            {isNavCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          {!isHomeShell && onBack && (
            <button
              type="button"
              onClick={onBack}
              className="md:hidden w-8 h-8 rounded-full bg-white/[0.08] flex items-center justify-center text-white cursor-pointer"
              aria-label="Go back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="flex items-center shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
            title="Blaka Landing"
          >
            <BlakaSingleColorLogo color="#CCFF00" eyeColor="#000000" size="md" showDot={false} />
          </button>
        </div>

        {/* Center: Dark Pill Search Input */}
        <div className="hidden md:flex flex-1 max-w-md mx-3">
          <div className="relative w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!isHomeShell) {
                  onChangeTab('shop');
                  onNavigate('home');
                }
              }}
              placeholder="Search live auctions, creators, or drops..."
              className="w-full min-h-[40px] py-2 pl-4 pr-10 rounded-full bg-[#151518] border border-white/10 focus:border-[#CCFF00] text-sm text-white placeholder:text-white/40 outline-none transition-colors"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <Search className="w-4 h-4 text-[#CCFF00]/80 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            )}
          </div>
        </div>

        {/* Right: Become a Seller / Seller Studio + Login / Account */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (isVerifiedSeller) {
                onNavigate('seller-dashboard');
              } else if (onOpenBecomeSellerModal) {
                onOpenBecomeSellerModal();
              } else {
                onNavigate('seller-onboarding');
              }
            }}
            className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#8941FF] hover:bg-[#9D5EFF] text-[#FFFFFF] text-[11px] sm:text-xs font-black transition-all active:scale-95 cursor-pointer whitespace-nowrap shadow-[0_0_20px_rgba(137,65,255,0.35)]"
          >
            {isVerifiedSeller ? 'Seller Studio' : 'Become a Seller'}
          </button>

          <button
            type="button"
            onClick={() => setShowMobileSearch((v) => !v)}
            className="md:hidden w-8 h-8 rounded-full flex items-center justify-center text-[#CCFF00] hover:bg-white/10 cursor-pointer"
            aria-label="Search"
          >
            <Search className="w-4 h-4" />
          </button>

          {!isAuthenticated ? (
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-3.5 sm:px-4 py-1.5 rounded-full border border-[#CCFF00] text-[#CCFF00] hover:bg-[#CCFF00] hover:text-[#0A0A0A] text-[11px] sm:text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap"
            >
              Login
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsAccountModalOpen(true)}
              className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-[#151518] border border-white/15 hover:border-[#CCFF00] transition-colors cursor-pointer"
            >
              <span className="w-6 h-6 rounded-full bg-[#CCFF00] text-[#0A0A0A] text-[11px] font-black flex items-center justify-center">
                {(currentUser.handle || currentUser.name || 'B').replace(/^@/, '').charAt(0).toUpperCase()}
              </span>
              <span className="hidden sm:inline text-xs font-bold text-white max-w-[100px] truncate">
                {currentUser.handle.startsWith('@') ? currentUser.handle : `@${currentUser.handle}`}
              </span>
            </button>
          )}
        </div>
      </header>

      {/* Expandable Mobile Search Bar */}
      {showMobileSearch && (
        <div className="md:hidden px-3 py-2 bg-[#0B0B0D] border-b border-white/10 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-[#CCFF00] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!isHomeShell) {
                  onChangeTab('shop');
                  onNavigate('home');
                }
              }}
              placeholder="Search live rooms, drops, sellers..."
              className="w-full h-9 pl-9 pr-9 rounded-full bg-[#18181B] border border-white/15 focus:border-[#CCFF00] text-xs text-white placeholder:text-white/45 outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* BODY: COLLAPSIBLE LEFT SIDEBAR + ACTIVE STREAMING WORKSPACE         */}
      {/* =================================================================== */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* COLLAPSIBLE DESKTOP LEFT SIDEBAR */}
        <aside
          className={`hidden md:flex shrink-0 bg-[#000000] border-r border-white/[0.07] flex-col justify-between py-4 transition-all duration-200 ${
            isNavCollapsed ? 'w-[72px] px-2 items-center' : 'w-[208px] px-3'
          }`}
        >
          <nav className={`space-y-1.5 ${isNavCollapsed ? 'w-full flex flex-col items-center' : 'w-full'}`}>
            {[
              {
                id: 'feed' as const,
                label: 'Feed',
                icon: Film,
                active: isHomeShell && activeTab === 'feed',
                onClick: () => navigateShellTab('feed'),
              },
              {
                id: 'streamers' as const,
                label: 'Streamers',
                icon: Radio,
                active: isHomeShell && activeTab === 'streamers',
                onClick: () => navigateShellTab('streamers'),
              },
              {
                id: 'shop' as const,
                label: 'Shop',
                icon: ShoppingBag,
                active: isHomeShell && activeTab === 'shop',
                onClick: () => navigateShellTab('shop'),
              },
            ].map((nav) => {
              const Icon = nav.icon;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={nav.onClick}
                  title={nav.label}
                  className={`flex items-center rounded-xl text-sm font-bold transition-all cursor-pointer ${
                    isNavCollapsed ? 'w-11 h-11 justify-center' : 'w-full gap-3.5 px-3.5 py-2.5'
                  } ${
                    nav.active
                      ? 'text-[#CCFF00] bg-[#CCFF00]/12'
                      : 'text-white/80 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon className={`w-5 h-5 shrink-0 ${nav.active ? 'text-[#CCFF00]' : 'text-white/75'}`} />
                  {!isNavCollapsed && <span className="truncate">{nav.label}</span>}
                </button>
              );
            })}

            {(isVerifiedSeller || role === 'admin') && (
              <div className={`pt-3 mt-3 border-t border-white/[0.07] space-y-1 ${isNavCollapsed ? 'w-full flex flex-col items-center' : 'w-full'}`}>
                {isVerifiedSeller && (
                  <button
                    type="button"
                    onClick={() => onNavigate('seller-dashboard')}
                    title="Seller Studio"
                    className={`flex items-center rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                      isNavCollapsed ? 'w-11 h-11 justify-center' : 'w-full gap-3.5 px-3.5 py-2.5'
                    } ${
                      activeAppView?.startsWith('seller-')
                        ? 'text-[#CCFF00] bg-[#CCFF00]/12 font-bold'
                        : 'text-white/75 hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    <Store className="w-4 h-4 text-[#CCFF00] shrink-0" />
                    {!isNavCollapsed && <span className="truncate">Seller Studio</span>}
                  </button>
                )}

                {role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('admin-dashboard')}
                    title="Admin Panel"
                    className={`flex items-center rounded-xl text-sm font-bold text-[#CCFF00] bg-[#8941FF]/35 hover:bg-[#8941FF]/60 transition-colors cursor-pointer ${
                      isNavCollapsed ? 'w-11 h-11 justify-center' : 'w-full gap-3.5 px-3.5 py-2.5'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    {!isNavCollapsed && <span className="truncate">Admin Panel</span>}
                  </button>
                )}
              </div>
            )}
          </nav>

          {/* MIDDLE SIDEBAR: Streamers "Favorite streamers" + "Top categories" (Image 4) OR Edge-Peeking Mascots */}
          {isHomeShell && activeTab === 'streamers' && !isNavCollapsed ? (
            <div
              className="flex-1 min-h-0 overflow-y-auto mt-4 pt-4 border-t border-white/[0.07] pr-0.5 space-y-5"
              style={{ scrollbarWidth: 'none' }}
            >
              {/* Seller/Admin-Only Host Show / Paid Class CTA in Sidebar */}
              {canHostShow && (
                <div className="px-1">
                  <button
                    type="button"
                    onClick={() => setIsStreamSetupModalOpen(true)}
                    className="w-full py-2 px-3 rounded-xl bg-[#CCFF00] hover:bg-white text-[#000000] text-xs font-black flex items-center justify-center gap-1.5 shadow-md transition-colors cursor-pointer"
                  >
                    <Radio className="w-3.5 h-3.5" />
                    <span>+ Host Show / Class</span>
                  </button>
                </div>
              )}

              {/* Favorite streamers (5 circular avatars row matching reference #4) */}
              <div className="space-y-2.5 px-1">
                <p className="text-[11px] font-semibold text-[#E4E4E4]/50 tracking-wide">
                  Favorite streamers
                </p>
                <div className="flex items-center justify-between gap-1">
                  {allStreamerShows.slice(0, 5).map((show, idx) => {
                    const ringColors = ['#8941FF', '#CCFF00', '#FF6915', '#FFFFFF', '#8941FF'];
                    return (
                      <button
                        key={show.id}
                        type="button"
                        onClick={() => {
                          setIsStreamerFullscreen(false);
                          setActiveStreamerShow(show);
                        }}
                        title={`${show.creatorName} — ${show.title}`}
                        className="relative w-7 h-7 rounded-full p-[1.5px] shrink-0 transition-transform hover:scale-110 cursor-pointer"
                        style={{ backgroundColor: ringColors[idx % ringColors.length] }}
                      >
                        <img
                          src={show.creatorAvatar}
                          alt={show.creatorName}
                          className="w-full h-full rounded-full object-cover border border-[#000000]"
                        />
                        {show.isLive && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#FF6915] border border-[#000000]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Top categories (clean vertical list moved from Streamers top bar) */}
              <div className="space-y-1 px-1">
                <p className="text-[11px] font-semibold text-[#E4E4E4]/50 tracking-wide pb-1.5">
                  Top categories
                </p>
                {STREAMER_FILTER_TABS.map((tab) => {
                  const active = streamerSubTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        setStreamerSubTab(tab);
                        setStreamerHeroIndex(0);
                      }}
                      className={`w-full flex items-center justify-between text-left px-2 py-1.5 rounded-lg text-[13px] transition-all cursor-pointer ${
                        active
                          ? 'text-[#CCFF00] font-black bg-[#8941FF]/20 border-l-2 border-[#CCFF00]'
                          : 'text-white/85 hover:text-[#CCFF00] hover:bg-white/[0.04] font-semibold'
                      }`}
                    >
                      <span className="truncate">{tab}</span>
                      {active && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Subtle bottom brand mascot accent */}
              <div className="relative h-14 overflow-hidden pointer-events-none select-none -mx-3" aria-hidden="true">
                <div className="absolute -bottom-3 -right-4 -rotate-12 opacity-85">
                  <BlakaMascot name="egg" color="#CCFF00" eyeColor="#000000" size={56} />
                </div>
                <div className="absolute -bottom-3 -left-3 rotate-12 opacity-80">
                  <BlakaMascot name="bubble" color="#8941FF" eyeColor="#FFFFFF" size={48} />
                </div>
              </div>
            </div>
          ) : (
            <div
              className={`relative flex-1 min-h-[180px] overflow-hidden pointer-events-none select-none my-1 ${
                isNavCollapsed ? '-mx-2 w-[calc(100%+16px)]' : '-mx-3 w-[calc(100%+24px)]'
              }`}
              aria-hidden="true"
            >
              {isNavCollapsed ? (
                <>
                  <div className="absolute top-[8%] -left-[18px] rotate-[16deg] opacity-95">
                    <BlakaMascot name="bubble" color="#8941FF" eyeColor="#FFFFFF" size={50} />
                  </div>
                  <div className="absolute top-[40%] -right-[20px] -rotate-[18deg] opacity-95">
                    <BlakaMascot name="egg" color="#CCFF00" eyeColor="#000000" size={54} />
                  </div>
                  <div className="absolute bottom-[6%] -left-[18px] rotate-[14deg] opacity-95">
                    <BlakaMascot name="ghost" color="#FF6915" eyeColor="#000000" size={48} />
                  </div>
                </>
              ) : (
                <>
                  {/* 1. Upper-left edge peeking mascot (below Shop) */}
                  <div className="absolute top-[4%] -left-[34px] rotate-[16deg] opacity-95 animate-blaka-float-a">
                    <BlakaMascot name="bubble" color="#8941FF" eyeColor="#FFFFFF" size={116} />
                  </div>
                  {/* 2. Middle-right edge peeking mascot */}
                  <div className="absolute top-[36%] -right-[36px] -rotate-[18deg] opacity-95 animate-blaka-float-b">
                    <BlakaMascot name="egg" color="#CCFF00" eyeColor="#000000" size={124} />
                  </div>
                  {/* 3. Lower-left edge peeking mascot (above Account) */}
                  <div className="absolute bottom-[3%] -left-[34px] rotate-[14deg] opacity-95 animate-blaka-float-c">
                    <BlakaMascot name="ghost" color="#FF6915" eyeColor="#000000" size={110} />
                  </div>
                </>
              )}
            </div>
          )}

          {/* BOTTOM UTILITY RAIL: Account Modal + Settings Modal */}
          <div className={`space-y-1 pt-3 border-t border-white/[0.07] ${isNavCollapsed ? 'w-full flex flex-col items-center' : 'w-full'}`}>
            <button
              type="button"
              onClick={() => setIsAccountModalOpen(true)}
              title={isAuthenticated ? 'Account' : 'Account / Login'}
              className={`flex items-center rounded-xl text-sm font-bold transition-all cursor-pointer ${
                isNavCollapsed ? 'w-11 h-11 justify-center' : 'w-full gap-3.5 px-3.5 py-2.5'
              } ${
                isAccountModalOpen
                  ? 'text-[#CCFF00] bg-[#CCFF00]/12'
                  : 'text-white/80 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              <User className="w-4 h-4 shrink-0" />
              {!isNavCollapsed && <span className="truncate">Account</span>}
            </button>

            <button
              type="button"
              onClick={() => setIsSettingsModalOpen(true)}
              title="Settings"
              className={`flex items-center rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                isNavCollapsed ? 'w-11 h-11 justify-center' : 'w-full gap-3.5 px-3.5 py-2.5'
              } ${
                isSettingsModalOpen
                  ? 'text-[#CCFF00] bg-[#CCFF00]/12 font-bold'
                  : 'text-white/65 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              {!isNavCollapsed && <span className="truncate">Settings</span>}
            </button>
          </div>
        </aside>

        {/* =============================================================== */}
        {/* MAIN CONTENT AREA                                               */}
        {/* =============================================================== */}
        <div className="flex-1 min-w-0 h-full overflow-hidden relative bg-[#000000]">
          {/* SECONDARY APP PAGES */}
          {!isHomeShell && slotContent && (
            <div className="h-full w-full flex flex-col overflow-hidden bg-[#000000]">
              <div className="hidden md:flex items-center justify-between px-6 py-2.5 border-b border-white/[0.07] bg-[#060608] shrink-0">
                <div className="flex items-center gap-3">
                  {onBack && (
                    <button
                      type="button"
                      onClick={onBack}
                      className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.14] flex items-center justify-center text-white cursor-pointer"
                      aria-label="Back"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  )}
                  <h2 className="text-sm font-black tracking-tight text-white">
                    {secondaryPageTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigateShellTab('feed')}
                  className="text-xs font-bold text-[#CCFF00] hover:underline cursor-pointer"
                >
                  Back to Live Feed →
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto blaka-dark-page-host pb-16 md:pb-6">
                {slotContent}
              </div>
            </div>
          )}

          {/* ============================================================= */}
          {/* TAB 1: UNIFIED MAIN LIVE STREAM & 4-FORMAT VERTICAL FEED      */}
          {/* ============================================================= */}
          {isHomeShell && activeTab === 'feed' && (
            <div className="h-full w-full relative flex items-center justify-center bg-[#000000] pb-14 md:pb-0 px-0 md:px-3 xl:px-5 gap-3 xl:gap-5 overflow-hidden">
              {/* Vertical Reel Container */}
              <div
                className={`relative h-full w-full md:h-[calc(100%-24px)] flex items-center justify-center shrink-0 transition-all ${
                  desktopSidePanel !== 'closed'
                    ? 'md:max-w-[390px] xl:max-w-[450px]'
                    : 'md:max-w-[440px] lg:max-w-[465px]'
                }`}
              >
                {/* Top Floating Feed Mode Pills (Sleek Single-Line Pill Bar with Mini Mascots) */}
                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 p-1 rounded-full bg-black/75 backdrop-blur-xl border border-white/15 max-w-[94%] whitespace-nowrap">
                  {[
                    { id: 'all' as const, label: 'For You', mascot: 'star' as BlakaMascotName, color: '#CCFF00' },
                    { id: 'live' as const, label: 'Live', mascot: 'rocket' as BlakaMascotName, color: '#FF6915' },
                    { id: 'flash_drop' as const, label: 'Drops', mascot: 'spark' as BlakaMascotName, color: '#8941FF' },
                  ].map((pill) => {
                    const active = feedMode === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => {
                          setFeedMode(pill.id);
                          setActiveFeedIndex(0);
                          feedScrollRef.current?.scrollTo({ top: 0 });
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 h-7 rounded-full text-[11px] font-black whitespace-nowrap transition-all cursor-pointer ${
                          active
                            ? 'bg-[#CCFF00] text-[#000000] shadow-sm'
                            : 'text-white/80 hover:text-white'
                        }`}
                      >
                        <BlakaMascot
                          name={pill.mascot}
                          color={active ? '#000000' : pill.color}
                          eyeColor={active ? '#CCFF00' : '#000000'}
                          size={13}
                        />
                        <span>{pill.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Vertical Snap Scroll Track */}
                <div
                  ref={feedScrollRef}
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    if (el.clientHeight > 0) {
                      const idx = Math.round(el.scrollTop / el.clientHeight);
                      if (idx !== activeFeedIndex) {
                        setActiveFeedIndex(idx);
                        setInspectedQueueItem(null);
                      }
                    }
                  }}
                  className="w-full h-full md:rounded-[28px] overflow-y-scroll snap-y snap-mandatory bg-[#09090B] md:border md:border-white/12 md:shadow-[0_24px_80px_rgba(0,0,0,0.9)]"
                  style={{ scrollbarWidth: 'none' }}
                >
                  {feedItems.length === 0 ? (
                    <div className="h-full w-full flex flex-col items-center justify-center p-8 text-center space-y-4">
                      <Radio className="w-10 h-10 text-[#CCFF00]" />
                      <p className="text-base font-bold text-white">No drops match your filter</p>
                      <button
                        type="button"
                        onClick={() => {
                          setFeedMode('all');
                          setSelectedMacro('all');
                          setSearchQuery('');
                        }}
                        className="px-5 py-2.5 rounded-full bg-[#CCFF00] text-[#0A0A0A] text-xs font-black cursor-pointer"
                      >
                        Reset Feed Filters
                      </button>
                    </div>
                  ) : (
                    feedItems.map((item) => {
                      const isLiked = Boolean(likedIds[item.id]);
                      const isSaved = Boolean(savedShortIds[item.id]);
                      const isReminded = Boolean(reminderIds[item.id]);
                      const isJoinedLive = Boolean(joinedLiveIds[item.id]);
                      const cleanHandle = item.creatorHandle.replace(/^@/, '');
                      const isFollowing = followedCreators.includes(cleanHandle);
                      const livePrice = liveBidPrices[item.id] ?? item.priceZAR;
                      const currentLeader = liveHighestBidders[item.id] ?? item.highestBidder ?? '@kagiso_jhb';
                      const liveCountdownRemaining = item.countdownSeconds
                        ? Math.max(0, item.countdownSeconds - tickNow)
                        : 0;
                      const auctionTimerSec = item.kind === 'live' ? Math.max(8, 42 - (tickNow % 34)) : 0;

                      return (
                        <article
                          key={item.id}
                          className="relative w-full h-full snap-start snap-always overflow-hidden bg-[#0A0A0A] shrink-0"
                        >
                          {item.videoUrl ? (
                            <video
                              src={item.videoUrl}
                              poster={item.mediaImage}
                              autoPlay
                              loop
                              muted={isMuted}
                              playsInline
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <img
                              src={item.mediaImage}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          )}

                          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 to-transparent" />
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-black/95 via-black/60 to-transparent" />

                          {/* RIGHT-SIDE VERTICAL ACTION RAIL */}
                          <div className="absolute right-3 bottom-28 sm:bottom-24 z-20 flex flex-col items-center gap-3">
                            {/* Seller Avatar + Follow Badge (Opens Independent Full-View Seller Storefront!) */}
                            <div className="relative mb-1">
                              <button
                                type="button"
                                onClick={() => onNavigateStorefront(cleanHandle)}
                                className="w-11 h-11 rounded-full overflow-hidden border-2 border-white shadow-lg cursor-pointer block"
                                title={`Visit ${item.creatorHandle}'s full storefront`}
                              >
                                <img
                                  src={item.creatorAvatar}
                                  alt={item.creatorName}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleFollow(cleanHandle)}
                                className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-black shadow-md cursor-pointer transition-colors ${
                                  isFollowing
                                    ? 'bg-[#CCFF00] text-[#0A0A0A]'
                                    : 'bg-[#FF6915] text-white'
                                }`}
                                title={isFollowing ? 'Following' : 'Follow creator'}
                              >
                                {isFollowing ? '✓' : '+'}
                              </button>
                            </div>

                            {/* Heart / Like */}
                            <button
                              type="button"
                              onClick={() => toggleLike(item.id, item.productTitle)}
                              className="flex flex-col items-center gap-0.5 cursor-pointer group"
                            >
                              <span
                                className={`w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center transition-transform group-active:scale-90 ${
                                  isLiked
                                    ? 'bg-[#CCFF00]/25 text-[#CCFF00]'
                                    : 'bg-black/45 text-white hover:bg-black/65'
                                }`}
                              >
                                <Heart className={`w-5 h-5 ${isLiked ? 'fill-[#CCFF00]' : ''}`} />
                              </span>
                              <span className="text-[10px] font-bold text-white/90">
                                {formatCompactCount(item.viewerCount + (isLiked ? 1 : 0))}
                              </span>
                            </button>

                            {/* Card-Specific Action: Queue (Live) vs Save/Wishlist (Short) vs Notify (Upcoming) */}
                            {item.kind === 'live' && item.queueItems.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setInspectedQueueItem(null);
                                  if (window.innerWidth >= 1024) {
                                    setDesktopSidePanel((p) => (p === 'queue' ? 'closed' : 'queue'));
                                  } else {
                                    setMobileOverlayPanel('queue');
                                  }
                                }}
                                className="flex flex-col items-center gap-0.5 cursor-pointer group"
                                title="View auction queue"
                              >
                                <span
                                  className={`w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center transition-all group-active:scale-90 ${
                                    desktopSidePanel === 'queue'
                                      ? 'bg-[#CCFF00] text-[#0A0A0A]'
                                      : 'bg-black/45 hover:bg-[#CCFF00]/25 hover:text-[#CCFF00] text-white'
                                  }`}
                                >
                                  <Layers className="w-5 h-5" />
                                </span>
                                <span className="text-[10px] font-bold text-white/90">
                                  Queue ({item.queueItems.length})
                                </span>
                              </button>
                            )}

                            {item.kind === 'short' && (
                              <button
                                type="button"
                                onClick={() => toggleSaveShort(item.id, item.productTitle)}
                                className="flex flex-col items-center gap-0.5 cursor-pointer group"
                                title="Save to Wishlist"
                              >
                                <span
                                  className={`w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center transition-all group-active:scale-90 ${
                                    isSaved
                                      ? 'bg-[#CCFF00] text-[#0A0A0A]'
                                      : 'bg-black/45 hover:bg-black/65 text-white'
                                  }`}
                                >
                                  <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
                                </span>
                                <span className="text-[10px] font-bold text-white/90">
                                  {isSaved ? 'Saved' : 'Save'}
                                </span>
                              </button>
                            )}

                            {/* Live Chat Toggle (Requires Login to Enter Joined Live Chat & Bidding Panel) */}
                            {item.kind === 'live' && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (!requireAuthForMoneyAction('open live auction chat')) return;
                                  if (window.innerWidth >= 1024) {
                                    setDesktopSidePanel((p) => (p === 'chat' ? 'closed' : 'chat'));
                                  } else {
                                    setMobileOverlayPanel('chat');
                                  }
                                }}
                                className="flex flex-col items-center gap-0.5 cursor-pointer group"
                              >
                                <span
                                  className={`w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center transition-transform group-active:scale-90 ${
                                    desktopSidePanel === 'chat'
                                      ? 'bg-[#CCFF00] text-[#0A0A0A]'
                                      : 'bg-black/45 hover:bg-black/65 text-white'
                                  }`}
                                >
                                  <MessageCircle className="w-5 h-5" />
                                </span>
                                <span className="text-[10px] font-bold text-white/90">Chat</span>
                              </button>
                            )}

                            {/* Share (Opens Full Blaka Share Modal: WhatsApp, X, Facebook, Email, Native & Copy Link) */}
                            <button
                              type="button"
                              onClick={() => {
                                const shareUrl = `${window.location.origin}/?share=${encodeURIComponent(item.id)}`;
                                setSharePayload({
                                  title: item.productTitle || item.title,
                                  subtitle: `${item.creatorHandle} · ${item.category}`,
                                  url: shareUrl,
                                  imageUrl: item.productImage || item.mediaImage,
                                  priceLabel: formatZAR(liveBidPrices[item.id] ?? item.priceZAR),
                                });
                              }}
                              className="flex flex-col items-center gap-0.5 cursor-pointer group"
                            >
                              <span className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md flex items-center justify-center text-white transition-transform group-active:scale-90">
                                <Share2 className="w-5 h-5" />
                              </span>
                              <span className="text-[10px] font-bold text-white/90">Share</span>
                            </button>

                            {item.videoUrl && (
                              <button
                                type="button"
                                onClick={() => setIsMuted((m) => !m)}
                                className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md flex items-center justify-center text-white cursor-pointer"
                                aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                              >
                                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setQuickViewItem(item)}
                              className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md flex items-center justify-center text-white cursor-pointer"
                              aria-label="Inspect product"
                            >
                              <MoreHorizontal className="w-5 h-5" />
                            </button>
                          </div>

                          {/* BOTTOM-LEFT BADGES, PRODUCT CARD / INLINE LIVE BIDDING, & CREATOR CAPTION */}
                          <div className="absolute left-3.5 right-16 bottom-4 z-20 space-y-2.5">
                            {/* Top Status Badges */}
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase ${
                                  item.kind === 'sold_clip'
                                    ? 'bg-[#CCFF00] text-[#0A0A0A]'
                                    : item.kind === 'upcoming'
                                      ? 'bg-amber-500/20 border border-amber-400/60 text-amber-300'
                                      : 'bg-black/80 border border-[#CCFF00]/45 text-[#CCFF00]'
                                }`}
                              >
                                {item.kind === 'live' && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00] animate-pulse" />
                                )}
                                {item.kind === 'short' && <Sparkles className="w-3 h-3" />}
                                {item.kind === 'upcoming' && <Clock className="w-3 h-3" />}
                                {item.kind === 'sold_clip' && <Gavel className="w-3 h-3" />}
                                {item.badgeLabel}
                              </span>

                              {item.kind === 'upcoming' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/75 border border-white/15 text-[10px] font-black text-white tabular-nums">
                                  Starts in {formatCountdown(liveCountdownRemaining)}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/65 text-[10px] font-bold text-white/90">
                                  <Eye className="w-3 h-3 text-white/75" />
                                  {formatCompactCount(item.viewerCount)}
                                </span>
                              )}

                              {item.kind === 'live' && item.queueItems.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setInspectedQueueItem(null);
                                    if (window.innerWidth >= 1024) setDesktopSidePanel('queue');
                                    else setMobileOverlayPanel('queue');
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/15 hover:bg-white/25 backdrop-blur-md text-[10px] font-bold text-white cursor-pointer"
                                >
                                  <Layers className="w-3 h-3 text-[#CCFF00]" />
                                  <span>+{item.queueItems.length - 1} in Queue</span>
                                </button>
                              )}
                            </div>

                            {/* INTERACTIVE PRODUCT / ACTION CARD */}
                            {item.kind === 'live' && isJoinedLive ? (
                              /* JOINED LIVE ROOM MODE: FULL LIVE BIDDING RIGHT ON THE MAIN SCREEN (All Image 2 features!) */
                              <div className="p-3 rounded-2xl bg-black/80 backdrop-blur-xl border border-[#CCFF00]/60 max-w-[335px] shadow-2xl space-y-2.5">
                                <div className="flex items-center gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() => setQuickViewItem(item)}
                                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                                  >
                                    <img
                                      src={item.productImage}
                                      alt={item.productTitle}
                                      className="w-11 h-11 rounded-xl object-cover shrink-0 border border-white/15"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs font-black text-white truncate">
                                        {item.productTitle}
                                      </p>
                                      <div className="flex items-center gap-2 mt-0.5">
                                        <span className="text-sm font-black text-[#CCFF00] tabular-nums">
                                          {formatZAR(livePrice)}
                                        </span>
                                        <span className="text-[10px] font-bold text-white/60 truncate">
                                          High: {currentLeader}
                                        </span>
                                      </div>
                                    </div>
                                  </button>
                                  <span className="px-2 py-1 rounded-lg bg-[#CCFF00]/15 border border-[#CCFF00]/40 text-[#CCFF00] text-[10px] font-black tabular-nums shrink-0">
                                    00:{String(auctionTimerSec).padStart(2, '0')}
                                  </span>
                                </div>

                                {/* Instant Live Bid + Custom Bid Bar */}
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handlePlaceInlineLiveBid(item, 50)}
                                    className="flex-1 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#D9FF40] text-[#0A0A0A] text-[11px] font-black cursor-pointer active:scale-95 transition-transform"
                                  >
                                    Bid +R50
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handlePlaceInlineLiveBid(item, 100)}
                                    className="px-3 py-2 rounded-xl bg-white/12 hover:bg-white/20 text-white text-[11px] font-black cursor-pointer"
                                  >
                                    +R100
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleBuyCurrentOrShort(item)}
                                    className="px-3 py-2 rounded-xl bg-[#8941FF] hover:bg-[#9D5EFF] border border-[#CCFF00]/40 text-[#CCFF00] text-[11px] font-black cursor-pointer"
                                    title="Buy current displayed item now"
                                  >
                                    Buy
                                  </button>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    min={livePrice + 50}
                                    value={liveCustomBidInput}
                                    onChange={(e) => setLiveCustomBidInput(e.target.value)}
                                    placeholder={`Custom > ${formatZAR(livePrice)}`}
                                    className="flex-1 h-8 px-2.5 rounded-lg bg-white/[0.07] border border-white/15 focus:border-[#CCFF00] text-[11px] font-bold text-white placeholder:text-white/45 outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handlePlaceInlineLiveBid(item, Number(liveCustomBidInput), true)
                                    }
                                    className="h-8 px-3 rounded-lg bg-white/15 hover:bg-[#CCFF00] hover:text-[#0A0A0A] text-white text-[10px] font-black cursor-pointer transition-colors"
                                  >
                                    Bid
                                  </button>
                                </div>
                              </div>
                            ) : item.kind === 'sold_clip' ? (
                              /* 4. SOLD! HIGHLIGHT FOMO CARD */
                              <div className="p-2.5 rounded-2xl bg-white/12 backdrop-blur-xl border border-[#CCFF00]/45 max-w-[325px] shadow-2xl space-y-2">
                                <button
                                  type="button"
                                  onClick={() => setQuickViewItem(item)}
                                  className="flex items-center gap-2.5 w-full text-left cursor-pointer"
                                >
                                  <img
                                    src={item.productImage}
                                    alt={item.productTitle}
                                    className="w-11 h-11 rounded-xl object-cover shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-extrabold text-white truncate">
                                      {item.productTitle}
                                    </p>
                                    <p className="text-xs font-black text-[#CCFF00]">
                                      SOLD FOR {formatZAR(item.soldPriceZAR || item.priceZAR)}
                                    </p>
                                  </div>
                                </button>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => toggleFollow(cleanHandle)}
                                    className="flex-1 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#D9FF40] text-[#0A0A0A] text-[11px] font-black cursor-pointer"
                                  >
                                    {isFollowing ? 'Following Seller ✓' : 'Follow Seller'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedMacro(item.macroCategory);
                                      navigateShellTab('shop');
                                    }}
                                    className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold cursor-pointer"
                                  >
                                    See Similar
                                  </button>
                                </div>
                              </div>
                            ) : (
                              /* 1. LIVE PREVIEW · 2. SHOPPABLE SHORT · 3. UPCOMING DROP CARD */
                              <div className="flex items-center gap-2.5 p-2 rounded-2xl bg-white/15 backdrop-blur-xl border border-white/20 max-w-[325px] shadow-2xl">
                                {/* Tapping thumbnail/title/price opens Quick-View Product Drawer over video! */}
                                <button
                                  type="button"
                                  onClick={() => setQuickViewItem(item)}
                                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer group"
                                  title="Tap to inspect item details"
                                >
                                  <img
                                    src={item.productImage}
                                    alt={item.productTitle}
                                    className="w-12 h-12 rounded-xl object-cover shrink-0 bg-black/40 group-hover:scale-105 transition-transform"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-extrabold text-white truncate">
                                      {item.productTitle}
                                    </p>
                                    <p className="text-xs font-black text-[#CCFF00]">
                                      {item.kind === 'upcoming'
                                        ? `Starts at ${formatZAR(item.priceZAR)}`
                                        : formatZAR(livePrice)}
                                    </p>
                                  </div>
                                </button>

                                {item.ctaMode === 'join_live' && (
                                  <button
                                    type="button"
                                    onClick={() => handleJoinLiveInline(item)}
                                    className="px-3 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#D9FF40] text-[#0A0A0A] text-[11px] font-black shrink-0 cursor-pointer active:scale-95 transition-transform"
                                  >
                                    Join Live
                                  </button>
                                )}

                                {item.ctaMode === 'buy_now' && (
                                  <button
                                    type="button"
                                    onClick={() => handleBuyCurrentOrShort(item)}
                                    className="px-3 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#D9FF40] text-[#0A0A0A] text-[11px] font-black shrink-0 cursor-pointer active:scale-95 transition-transform"
                                  >
                                    Buy Now
                                  </button>
                                )}

                                {item.ctaMode === 'place_bid' && (
                                  <button
                                    type="button"
                                    onClick={() => setQuickViewItem(item)}
                                    className="px-3 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#D9FF40] text-[#0A0A0A] text-[11px] font-black shrink-0 cursor-pointer active:scale-95 transition-transform"
                                  >
                                    Place Bid
                                  </button>
                                )}

                                {item.ctaMode === 'notify_me' && (
                                  <button
                                    type="button"
                                    onClick={() => toggleReminder(item.id, item.title)}
                                    className={`px-3 py-2 rounded-xl text-[11px] font-black shrink-0 cursor-pointer inline-flex items-center gap-1 transition-all ${
                                      isReminded
                                        ? 'bg-white/20 text-[#CCFF00] border border-[#CCFF00]/50'
                                        : 'bg-[#CCFF00] hover:bg-[#D9FF40] text-[#0A0A0A]'
                                    }`}
                                  >
                                    {isReminded ? (
                                      <>
                                        <BellRing className="w-3.5 h-3.5" />
                                        <span>Saved</span>
                                      </>
                                    ) : (
                                      <>
                                        <Bell className="w-3.5 h-3.5" />
                                        <span>Notify Me</span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                            )}

                            {/* Creator Handle + Caption */}
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => onNavigateStorefront(cleanHandle)}
                                  className="text-sm font-black text-white hover:text-[#CCFF00] transition-colors cursor-pointer"
                                >
                                  {item.creatorHandle}
                                </button>
                                <span className="text-[11px] font-medium text-white/60">
                                  {item.timeMeta}
                                </span>
                              </div>
                              <p className="text-xs font-bold text-white/95 line-clamp-1">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-white/70 line-clamp-2 leading-snug">
                                {item.caption}
                              </p>
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>

              {/* DESKTOP RIGHT-HAND SLIDE-OUT LIVE CHAT / QUEUE PANEL (Fills Desktop Whitespace Without Covering Video!) */}
              {desktopSidePanel !== 'closed' && activeFeedCard && activeFeedCard.kind === 'live' && (
                <aside className="hidden lg:flex w-[300px] xl:w-[360px] h-[calc(100%-24px)] rounded-[28px] overflow-hidden border border-white/12 shadow-2xl shrink-0">
                  {renderLiveSidePanelContent(
                    activeFeedCard,
                    desktopSidePanel,
                    (m) => setDesktopSidePanel(m),
                    () => setDesktopSidePanel('closed')
                  )}
                </aside>
              )}

              {/* Desktop Side Up/Down Reel Controls */}
              {feedItems.length > 1 && (
                <div className="hidden lg:flex flex-col items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => scrollFeedBy(-1)}
                    disabled={activeFeedIndex === 0}
                    className="w-11 h-11 rounded-full bg-[#151518] hover:bg-[#222227] disabled:opacity-30 border border-white/15 flex items-center justify-center text-white cursor-pointer transition-colors"
                    aria-label="Previous drop"
                  >
                    <ArrowUp className="w-5 h-5" />
                  </button>
                  <div className="text-[11px] font-black text-white/60 tabular-nums">
                    {activeFeedIndex + 1} / {feedItems.length}
                  </div>
                  <button
                    type="button"
                    onClick={() => scrollFeedBy(1)}
                    disabled={activeFeedIndex >= feedItems.length - 1}
                    className="w-11 h-11 rounded-full bg-[#151518] hover:bg-[#222227] disabled:opacity-30 border border-white/15 flex items-center justify-center text-white cursor-pointer transition-colors"
                    aria-label="Next drop"
                  >
                    <ArrowDown className="w-5 h-5" />
                  </button>
                  <span className="text-[10px] font-semibold text-white/40 text-center max-w-[76px] leading-tight mt-1">
                    Scroll or use ↑ ↓ keys
                  </span>
                </div>
              )}
            </div>
          )}

          {/* ============================================================= */}
          {/* TAB 2: STREAMERS (HERO CAROUSEL + STORIES + BENTO + 4-COL)    */}
          {/* ============================================================= */}
          {isHomeShell && activeTab === 'streamers' && (() => {
            const carouselPool = filteredStreamerShows.length > 0 ? filteredStreamerShows : allStreamerShows;
            const safeHeroIdx = ((streamerHeroIndex % carouselPool.length) + carouselPool.length) % carouselPool.length;
            const heroShow = carouselPool[safeHeroIdx];
            const prevHeroShow = carouselPool[(safeHeroIdx - 1 + carouselPool.length) % carouselPool.length];
            const nextHeroShow = carouselPool[(safeHeroIdx + 1) % carouselPool.length];
            const heroTicketPrice = heroShow ? getEffectiveTicketPrice(heroShow) : 0;
            const heroUnlocked = heroShow ? Boolean(unlockedTicketIds[heroShow.id]) : false;

            // Bento Section (Explore Live Courses & Shows): strictly matching shows for active category
            const bentoLead = filteredStreamerShows[0];
            const bentoGrid4 = filteredStreamerShows.slice(1, 5);

            // Bottom 4-Col Row (Choose The Best One For You) — prioritize category matches, pad to full 4-col row
            const usedIds = new Set([bentoLead?.id, ...bentoGrid4.map((s) => s.id)].filter(Boolean));
            const remainingMatching = filteredStreamerShows.filter((s) => !usedIds.has(s.id));
            const fallbackRecommendations = allStreamerShows.filter(
              (s) => !usedIds.has(s.id) && !remainingMatching.some((r) => r.id === s.id)
            );
            const recPool = [...remainingMatching, ...fallbackRecommendations];
            const recommendedList = showAllRecommendedShows ? recPool : recPool.slice(0, 4);

            const ringGradients = [
              'from-[#8941FF] via-[#FF6915] to-[#CCFF00]',
              'from-[#CCFF00] via-[#8941FF] to-[#FF6915]',
              'from-[#FF6915] via-[#CCFF00] to-[#8941FF]',
            ];

            return (
              <div className="h-full w-full overflow-y-auto bg-[#000000] px-4 sm:px-6 lg:px-7 pt-3 pb-24 md:pb-14">
                <div className="w-full space-y-7">
                  {/* Mobile-only horizontal category selector (desktop categories live in the left sidebar) */}
                  <div
                    className="flex md:hidden items-center gap-2 overflow-x-auto pb-1"
                    style={{ scrollbarWidth: 'none' }}
                  >
                    {canHostShow && (
                      <button
                        type="button"
                        onClick={() => setIsStreamSetupModalOpen(true)}
                        className="px-3 py-1.5 rounded-full bg-[#8941FF] text-white text-xs font-black whitespace-nowrap cursor-pointer shrink-0"
                      >
                        + Host Show
                      </button>
                    )}
                    {STREAMER_FILTER_TABS.map((tab) => {
                      const active = streamerSubTab === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => {
                            setStreamerSubTab(tab);
                            setStreamerHeroIndex(0);
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#CCFF00] text-[#000000]'
                              : 'bg-[#141418] text-white/75 border border-white/10'
                          }`}
                        >
                          {tab}
                        </button>
                      );
                    })}
                  </div>

                  {/* ======================================================= */}
                  {/* 1. FEATURED 3-CARD PEEK HERO CAROUSEL (Reference #2)    */}
                  {/* ======================================================= */}
                  {heroShow && (
                    <section aria-label="Featured live streams" className="relative w-full">
                      <div className="relative flex items-center justify-center gap-4 overflow-hidden">
                        {/* Left Peek Card (Desktop) */}
                        {carouselPool.length > 1 && prevHeroShow && (
                          <button
                            type="button"
                            onClick={() =>
                              setStreamerHeroIndex(
                                (safeHeroIdx - 1 + carouselPool.length) % carouselPool.length
                              )
                            }
                            aria-label={`Previous stream: ${prevHeroShow.title}`}
                            className="hidden lg:block relative w-[12%] h-[320px] xl:h-[360px] rounded-2xl overflow-hidden shrink-0 opacity-45 hover:opacity-75 transition-all cursor-pointer border border-white/10"
                          >
                            <img
                              src={prevHeroShow.imageUrl}
                              alt={prevHeroShow.title}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-black/20" />
                          </button>
                        )}

                        {/* Center Featured Live Hero Card */}
                        <div
                          onClick={() => {
                            setIsStreamerFullscreen(false);
                            setActiveStreamerShow(heroShow);
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              setIsStreamerFullscreen(false);
                              setActiveStreamerShow(heroShow);
                            }
                          }}
                          className="relative flex-1 min-w-0 h-[290px] sm:h-[350px] xl:h-[390px] rounded-3xl overflow-hidden bg-[#121216] border border-white/12 group cursor-pointer shadow-[0_24px_70px_rgba(0,0,0,0.65)]"
                        >
                          <img
                            src={heroShow.imageUrl}
                            alt={heroShow.title}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                          />
                          {/* Cinematic Left-to-Right Scrim */}
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#000000]/92 via-[#000000]/55 to-[#000000]/15" />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#000000]/80 via-transparent to-transparent" />

                          {/* Left Content Stack (Exact Reference #2 Hierarchy) */}
                          <div className="absolute inset-y-0 left-0 w-full sm:w-[72%] lg:w-[62%] p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
                            {/* Top Badge: Orange Live Pill (or Upcoming / Format) */}
                            <div className="flex items-center gap-2">
                              <span
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-black tracking-wide shadow-lg"
                                style={{
                                  backgroundColor: heroShow.isLive ? '#FF6915' : '#525252',
                                  color: '#FFFFFF',
                                }}
                              >
                                <Radio className="w-3.5 h-3.5" />
                                <span>{heroShow.isLive ? 'Live' : 'Upcoming'}</span>
                              </span>
                              <span
                                className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider"
                                style={{
                                  backgroundColor: STREAM_FORMAT_META[heroShow.streamFormat].badgeBg,
                                  color: STREAM_FORMAT_META[heroShow.streamFormat].badgeText,
                                }}
                              >
                                {heroShow.streamFormat}
                              </span>
                              {heroTicketPrice > 0 && (
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shadow ${
                                    heroUnlocked
                                      ? 'bg-[#CCFF00] text-[#000000]'
                                      : 'bg-[#8941FF] text-white'
                                  }`}
                                >
                                  <Ticket className="w-3 h-3" />
                                  <span>
                                    {heroUnlocked ? 'Pass Unlocked' : `Ticket · ${formatZAR(heroTicketPrice)}`}
                                  </span>
                                </span>
                              )}
                            </div>

                            {/* Center: Streamer Avatar + Title + Viewers + Sub-tags */}
                            <div className="space-y-3.5 my-auto">
                              <div className="flex items-center gap-3.5">
                                <img
                                  src={heroShow.creatorAvatar}
                                  alt={heroShow.creatorName}
                                  className="w-12 h-12 rounded-full object-cover ring-2 ring-[#CCFF00]/70 shrink-0 shadow-lg"
                                />
                                <div className="min-w-0">
                                  <h2 className="text-lg sm:text-2xl lg:text-[26px] font-black text-white tracking-tight leading-tight line-clamp-2 drop-shadow">
                                    {heroShow.creatorName}
                                  </h2>
                                  <p className="text-xs sm:text-sm font-semibold text-[#E4E4E4]/85 mt-0.5 truncate">
                                    {getPrimaryCategoryById(heroShow.primaryCategory)?.label || heroShow.eyebrow}{' '}
                                    | {formatCompactCount(heroShow.viewers)} Watching
                                  </p>
                                </div>
                              </div>

                              <p className="text-xs sm:text-sm text-[#E4E4E4]/80 line-clamp-1 max-w-lg">
                                {heroShow.title}
                              </p>

                              {/* Translucent Sub-Tag Pills (Reference #2) */}
                              <div className="flex flex-wrap items-center gap-2">
                                {heroShow.subTags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="px-3.5 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/15 text-[11px] font-bold text-white/95"
                                  >
                                    {tag}
                                  </span>
                                ))}
                                <span className="px-3.5 py-1 rounded-full bg-white/12 backdrop-blur-md border border-white/10 text-[11px] font-bold text-[#CCFF00]">
                                  {heroShow.duration}
                                </span>
                              </div>
                            </div>

                            {/* Bottom CTA: Vibrant "Watch >" or "Join Class · R120 >" Button */}
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setIsStreamerFullscreen(false);
                                  setActiveStreamerShow(heroShow);
                                }}
                                className="px-5 py-2.5 rounded-xl bg-[#8941FF] hover:bg-[#CCFF00] text-white hover:text-[#000000] text-sm font-black inline-flex items-center gap-1.5 shadow-xl transition-all active:scale-95 cursor-pointer"
                              >
                                {heroTicketPrice > 0 && !heroUnlocked && (
                                  <Ticket className="w-4 h-4" />
                                )}
                                <span>
                                  {heroTicketPrice > 0 && !heroUnlocked
                                    ? `Join · ${formatZAR(heroTicketPrice)}`
                                    : 'Watch'}
                                </span>
                                <ChevronRight className="w-4 h-4" />
                              </button>

                              {/* Carousel Dot Indicators */}
                              {carouselPool.length > 1 && (
                                <div className="hidden sm:flex items-center gap-1.5 ml-2">
                                  {carouselPool.slice(0, 6).map((cItem, cIdx) => (
                                    <button
                                      key={cItem.id}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setStreamerHeroIndex(cIdx);
                                      }}
                                      aria-label={`View featured show ${cIdx + 1}`}
                                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                        safeHeroIdx === cIdx
                                          ? 'w-6 bg-[#CCFF00]'
                                          : 'w-1.5 bg-white/30 hover:bg-white/60'
                                      }`}
                                    />
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right Peek Card (Desktop) */}
                        {carouselPool.length > 1 && nextHeroShow && (
                          <button
                            type="button"
                            onClick={() =>
                              setStreamerHeroIndex((safeHeroIdx + 1) % carouselPool.length)
                            }
                            aria-label={`Next stream: ${nextHeroShow.title}`}
                            className="hidden lg:block relative w-[12%] h-[320px] xl:h-[360px] rounded-2xl overflow-hidden shrink-0 opacity-45 hover:opacity-75 transition-all cursor-pointer border border-white/10"
                          >
                            <img
                              src={nextHeroShow.imageUrl}
                              alt={nextHeroShow.title}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-l from-black/75 via-black/40 to-black/20" />
                          </button>
                        )}
                      </div>

                      {/* Floating Circular Left & Right Carousel Navigation Arrows */}
                      {carouselPool.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setStreamerHeroIndex(
                                (safeHeroIdx - 1 + carouselPool.length) % carouselPool.length
                              )
                            }
                            aria-label="Previous featured stream"
                            className="absolute left-2 sm:left-3 lg:left-[6%] top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#000000]/85 hover:bg-[#CCFF00] text-white hover:text-[#000000] border border-white/20 shadow-2xl flex items-center justify-center transition-all cursor-pointer"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setStreamerHeroIndex((safeHeroIdx + 1) % carouselPool.length)
                            }
                            aria-label="Next featured stream"
                            className="absolute right-2 sm:right-3 lg:right-[6%] top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#000000]/85 hover:bg-[#CCFF00] text-white hover:text-[#000000] border border-white/20 shadow-2xl flex items-center justify-center transition-all cursor-pointer"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                        </>
                      )}
                    </section>
                  )}

                  {/* ======================================================= */}
                  {/* 2. CIRCULAR STREAMER AVATARS STRIP (Reference #3 Top)   */}
                  {/* ======================================================= */}
                  <section aria-label="Live creators strip" className="relative">
                    <div
                      ref={streamerStoriesRef}
                      className="flex items-start gap-4 sm:gap-5 overflow-x-auto pb-1 pr-10 scroll-smooth"
                      style={{ scrollbarWidth: 'none' }}
                    >
                      {allStreamerShows.map((show, idx) => {
                        const nameParts = show.creatorName.split(' ');
                        const firstLine = nameParts[0] || show.creatorHandle;
                        const secondLine = nameParts.slice(1).join(' ') || `@${show.creatorHandle}`;
                        return (
                          <button
                            key={`avatar-strip-${show.id}`}
                            type="button"
                            onClick={() => {
                              setIsStreamerFullscreen(false);
                              setActiveStreamerShow(show);
                            }}
                            className="flex flex-col items-center gap-2 shrink-0 w-[68px] sm:w-[74px] group cursor-pointer"
                          >
                            <div
                              className={`relative w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-full p-[2.5px] bg-gradient-to-tr ${ringGradients[idx % ringGradients.length]} group-hover:scale-105 transition-transform shadow-lg`}
                            >
                              <div className="w-full h-full rounded-full p-[2px] bg-[#000000]">
                                <img
                                  src={show.creatorAvatar}
                                  alt={show.creatorName}
                                  className="w-full h-full rounded-full object-cover"
                                />
                              </div>
                              {show.isLive && (
                                <span className="absolute -bottom-0.5 right-0.5 w-3 h-3 rounded-full bg-[#CCFF00] border-2 border-[#000000]" />
                              )}
                            </div>
                            <span className="text-[11px] font-semibold text-[#E4E4E4]/85 group-hover:text-[#CCFF00] leading-tight text-center transition-colors line-clamp-2">
                              {firstLine}
                              <br />
                              <span className="text-[#E4E4E4]/60 group-hover:text-white/90">
                                {secondLine}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        streamerStoriesRef.current?.scrollBy({ left: 320, behavior: 'smooth' });
                      }}
                      aria-label="Scroll streamers right"
                      className="hidden sm:flex absolute right-0 top-4 w-8 h-8 rounded-full bg-[#1C1C22] hover:bg-[#CCFF00] text-white hover:text-[#000000] border border-white/15 items-center justify-center shadow-xl transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </section>

                  {/* ======================================================= */}
                  {/* 3. EXPLORE LIVE COURSES & SHOWS BENTO (Reference #3)    */}
                  {/* ======================================================= */}
                  {filteredStreamerShows.length === 0 ? (
                    <div className="rounded-2xl bg-[#0E0E11] border border-white/10 p-10 text-center space-y-3">
                      <Radio className="w-8 h-8 text-[#CCFF00] mx-auto" />
                      <p className="text-sm font-bold text-white">
                        No shows currently match &ldquo;{streamerSearch || streamerSubTab}&rdquo;
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setStreamerSubTab('Live Now');
                          setStreamerSearch('');
                          setStreamerHeroIndex(0);
                        }}
                        className="px-4 py-2 rounded-full bg-[#CCFF00] text-[#000000] text-xs font-black cursor-pointer"
                      >
                        Show Live Now
                      </button>
                    </div>
                  ) : (
                    <>
                      <section className="space-y-4">
                        <div className="flex items-center justify-between gap-4">
                          <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                            {streamerSubTab === 'Live Now'
                              ? 'Explore Live Courses & Shows'
                              : `Explore ${streamerSubTab}`}
                          </h3>
                          <button
                            type="button"
                            onClick={() => {
                              setStreamerSubTab(streamerSubTab === 'Classes' ? 'Live Now' : 'Classes');
                              setStreamerHeroIndex(0);
                            }}
                            className="text-xs font-bold text-[#FF6915] hover:text-[#CCFF00] transition-colors cursor-pointer"
                          >
                            See More
                          </button>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                          {/* Left Large Feature Card (col-span-6) */}
                          {bentoLead && (
                            <article
                              onClick={() => {
                                setIsStreamerFullscreen(false);
                                setActiveStreamerShow(bentoLead);
                              }}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  setIsStreamerFullscreen(false);
                                  setActiveStreamerShow(bentoLead);
                                }
                              }}
                              className={`${bentoGrid4.length === 0 ? 'lg:col-span-12' : 'lg:col-span-6'} relative min-h-[260px] sm:min-h-[330px] lg:h-[360px] rounded-2xl overflow-hidden bg-[#121216] border border-white/[0.08] hover:border-[#CCFF00]/60 group cursor-pointer shadow-2xl transition-all`}
                            >
                              <img
                                src={bentoLead.imageUrl}
                                alt={bentoLead.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                              />
                              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/25" />

                              {/* Top-Left: Paid Ticket Badge (for Paid Classes/Gym Sessions) */}
                              {getEffectiveTicketPrice(bentoLead) > 0 && (
                                <div className="absolute top-3.5 left-3.5">
                                  <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider shadow-md ${
                                      unlockedTicketIds[bentoLead.id]
                                        ? 'bg-[#CCFF00] text-[#000000]'
                                        : 'bg-[#8941FF] text-white'
                                    }`}
                                  >
                                    <Ticket className="w-3 h-3" />
                                    <span>
                                      {unlockedTicketIds[bentoLead.id]
                                        ? 'Pass Unlocked'
                                        : `Paid Pass · ${formatZAR(getEffectiveTicketPrice(bentoLead))}`}
                                    </span>
                                  </span>
                                </div>
                              )}

                              {/* Top-Right: White Live Broadcast Icon + Dark Frosted Duration Pill */}
                              <div className="absolute top-3.5 right-3.5 flex items-center gap-2">
                                <span className="w-8 h-7 rounded-md bg-white text-[#8941FF] flex items-center justify-center shadow-md">
                                  <Radio className="w-4 h-4" />
                                </span>
                                <span className="px-2.5 h-7 rounded-md bg-black/70 backdrop-blur-md border border-white/10 text-white text-xs font-bold inline-flex items-center gap-1.5 tabular-nums">
                                  <Clock className="w-3.5 h-3.5 text-[#CCFF00]" />
                                  <span>{bentoLead.duration}</span>
                                </span>
                              </div>

                              {/* Bottom-Left: Avatar + Title + Creator | Bottom-Right: Viewer Pill */}
                              <div className="absolute bottom-4 inset-x-4 flex items-end justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <img
                                    src={bentoLead.creatorAvatar}
                                    alt={bentoLead.creatorName}
                                    className="w-10 h-10 rounded-full object-cover ring-2 ring-white/40 shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <h4 className="text-sm sm:text-base font-black text-white leading-snug line-clamp-1 drop-shadow">
                                      {bentoLead.title}
                                    </h4>
                                    <p className="text-xs font-medium text-[#E4E4E4]/75 truncate">
                                      {bentoLead.creatorName}
                                    </p>
                                  </div>
                                </div>

                                <span className="px-2.5 py-1 rounded-md bg-black/65 backdrop-blur-md border border-white/10 text-xs font-bold text-white inline-flex items-center gap-1.5 shrink-0 tabular-nums">
                                  <Eye className="w-3.5 h-3.5 text-[#CCFF00]" />
                                  <span>{formatCompactCount(bentoLead.viewers)}</span>
                                </span>
                              </div>
                            </article>
                          )}

                          {/* Right 2x2 Bento Grid (col-span-6) — auto-fills full height when 1-2 items match */}
                          {bentoGrid4.length > 0 && (
                            <div
                              className={`lg:col-span-6 grid gap-4 ${
                                bentoGrid4.length === 1
                                  ? 'grid-cols-1'
                                  : bentoGrid4.length === 2
                                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-rows-1'
                                    : 'grid-cols-1 sm:grid-cols-2'
                              }`}
                            >
                              {bentoGrid4.map((show) => {
                                const isSaved = Boolean(watchLaterIds[show.id]);
                                const cardHeightClass =
                                  bentoGrid4.length <= 2
                                    ? 'h-[200px] lg:h-[360px]'
                                    : 'h-[172px]';
                                return (
                                  <article
                                    key={`bento-${show.id}`}
                                    onClick={() => {
                                      setIsStreamerFullscreen(false);
                                      setActiveStreamerShow(show);
                                    }}
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        setIsStreamerFullscreen(false);
                                        setActiveStreamerShow(show);
                                      }
                                    }}
                                    className={`relative ${cardHeightClass} rounded-2xl overflow-hidden bg-[#121216] border border-white/[0.08] hover:border-[#CCFF00]/60 group cursor-pointer shadow-xl transition-all`}
                                  >
                                  <img
                                    src={show.imageUrl}
                                    alt={show.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                                  />
                                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/20" />

                                  {/* Top-Left Paid Ticket Pill on Bento Cards */}
                                  {getEffectiveTicketPrice(show) > 0 && (
                                    <div className="absolute top-3 left-3">
                                      <span
                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider shadow ${
                                          unlockedTicketIds[show.id]
                                            ? 'bg-[#CCFF00] text-[#000000]'
                                            : 'bg-[#8941FF] text-white'
                                        }`}
                                      >
                                        <Ticket className="w-2.5 h-2.5" />
                                        <span>
                                          {unlockedTicketIds[show.id]
                                            ? 'Unlocked'
                                            : formatZAR(getEffectiveTicketPrice(show))}
                                        </span>
                                      </span>
                                    </div>
                                  )}

                                  {/* Top-Right: Crisp White Broadcast Icon Badge + Bookmark on hover */}
                                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleWatchLater(show);
                                      }}
                                      title={isSaved ? 'Saved' : 'Watch Later'}
                                      className={`w-7 h-6 rounded-md flex items-center justify-center transition-all cursor-pointer ${
                                        isSaved
                                          ? 'bg-[#CCFF00] text-[#000000]'
                                          : 'bg-black/60 text-white/80 opacity-0 group-hover:opacity-100 hover:text-[#CCFF00]'
                                      }`}
                                    >
                                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                                    </button>
                                    <span className="w-7 h-6 rounded-md bg-white text-[#FF6915] flex items-center justify-center shadow">
                                      <Radio className="w-3.5 h-3.5" />
                                    </span>
                                  </div>

                                  {/* Bottom-Left: Avatar + 1-Line Title + Creator */}
                                  <div className="absolute bottom-3 inset-x-3 flex items-center gap-2.5">
                                    <img
                                      src={show.creatorAvatar}
                                      alt={show.creatorName}
                                      className="w-8 h-8 rounded-full object-cover ring-1 ring-white/40 shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <h4 className="text-xs sm:text-[13px] font-extrabold text-white leading-tight truncate drop-shadow">
                                        {show.title}
                                      </h4>
                                      <p className="text-[11px] font-medium text-[#E4E4E4]/75 truncate">
                                        {show.creatorName}
                                      </p>
                                    </div>
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                          )}
                        </div>
                      </section>

                      {/* ======================================================= */}
                      {/* 4. CHOOSE THE BEST ONE FOR YOU (4-Col Row, Ref #3 Bot)  */}
                      {/* ======================================================= */}
                      <section className="space-y-4 pt-3 border-t border-white/[0.08]">
                        <div className="flex items-center justify-between gap-4">
                          <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                            Choose The Best One For You
                          </h3>
                          <button
                            type="button"
                            onClick={() => setShowAllRecommendedShows((v) => !v)}
                            className="text-xs font-bold text-[#FF6915] hover:text-[#CCFF00] transition-colors cursor-pointer"
                          >
                            {showAllRecommendedShows ? 'Show Less' : 'See More'}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                          {recommendedList.map((show) => {
                            const isSaved = Boolean(watchLaterIds[show.id]);
                            const isReminded = Boolean(reminderIds[show.id]);
                            return (
                              <article
                                key={`rec-${show.id}`}
                                onClick={() => {
                                  setIsStreamerFullscreen(false);
                                  setActiveStreamerShow(show);
                                }}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    setIsStreamerFullscreen(false);
                                    setActiveStreamerShow(show);
                                  }
                                }}
                                className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-[#121216] border border-white/[0.08] hover:border-[#CCFF00]/60 group cursor-pointer shadow-xl transition-all"
                              >
                                <img
                                  src={show.imageUrl}
                                  alt={show.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                                />
                                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/92 via-black/25 to-black/20" />

                                {/* Top-Left Subtle Format Tag + Optional Paid Pass Price */}
                                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                                  <span
                                    className="px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider shadow"
                                    style={{
                                      backgroundColor: STREAM_FORMAT_META[show.streamFormat].badgeBg,
                                      color: STREAM_FORMAT_META[show.streamFormat].badgeText,
                                    }}
                                  >
                                    {show.streamFormat}
                                  </span>
                                  {getEffectiveTicketPrice(show) > 0 && (
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider shadow ${
                                        unlockedTicketIds[show.id]
                                          ? 'bg-[#CCFF00] text-[#000000]'
                                          : 'bg-[#8941FF] text-white'
                                      }`}
                                    >
                                      <Ticket className="w-2.5 h-2.5" />
                                      <span>
                                        {unlockedTicketIds[show.id]
                                          ? 'Unlocked'
                                          : formatZAR(getEffectiveTicketPrice(show))}
                                      </span>
                                    </span>
                                  )}
                                </div>

                                {/* Top-Right Hover Save */}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleWatchLater(show);
                                  }}
                                  title={isSaved ? 'Saved' : 'Watch Later'}
                                  className={`absolute top-2.5 right-2.5 w-7 h-7 rounded-full backdrop-blur-md flex items-center justify-center transition-all cursor-pointer ${
                                    isSaved
                                      ? 'bg-[#CCFF00] text-[#000000]'
                                      : 'bg-black/55 text-white/80 opacity-0 group-hover:opacity-100 hover:text-[#CCFF00]'
                                  }`}
                                >
                                  <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                                </button>

                                {/* Bottom Row: Avatar + Title + Creator + Optional Notify */}
                                <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <img
                                      src={show.creatorAvatar}
                                      alt={show.creatorName}
                                      className="w-7 h-7 rounded-full object-cover ring-1 ring-white/40 shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <h4 className="text-xs font-extrabold text-white leading-tight truncate drop-shadow">
                                        {show.title}
                                      </h4>
                                      <p className="text-[11px] font-medium text-[#E4E4E4]/75 truncate">
                                        {show.creatorName}
                                      </p>
                                    </div>
                                  </div>

                                  {show.isUpcoming && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleReminder(show.id, show.title);
                                      }}
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                                        isReminded
                                          ? 'bg-[#CCFF00] text-[#000000]'
                                          : 'bg-white/15 hover:bg-[#CCFF00] hover:text-[#000000] text-white'
                                      }`}
                                    >
                                      <Bell className="w-2.5 h-2.5" />
                                      <span>{isReminded ? 'Set' : 'Notify'}</span>
                                    </button>
                                  )}
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </section>
                    </>
                  )}
                </div>
              </div>
            );
          })()}

          {/* ============================================================= */}
          {/* TAB 3: SHOP (PRODUCT-DRIVEN PILLS + FLASH DROPS + LIVE ROOMS) */}
          {/* ============================================================= */}
          {isHomeShell && activeTab === 'shop' && (
            <div className="h-full w-full overflow-y-auto bg-[#000000] px-4 sm:px-7 pt-4 pb-24 md:pb-12">
              <div className="max-w-6xl mx-auto space-y-8">
                {/* Product-Driven Shop Pill Bar: All · Fashion & Kicks · Tech · Collectibles · Art & Jewelry · Motors · Clearout */}
                <div
                  className="flex items-center gap-2 overflow-x-auto pb-1"
                  style={{ scrollbarWidth: 'none' }}
                >
                  {SHOP_CATEGORY_PILLS.map((cat) => {
                    const active = selectedMacro === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedMacro(cat.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#1D2206] border-[#CCFF00] text-[#FFFFFF]'
                            : 'bg-[#141416] border-[#525252]/40 text-[#E4E4E4] hover:text-white hover:border-[#8941FF]'
                        }`}
                      >
                        <BlakaMascot
                          name={cat.mascot}
                          color={active ? '#CCFF00' : cat.mascotColor}
                          eyeColor="#000000"
                          size={15}
                        />
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* SECTION 1: BLAKA SHORTS */}
                <section className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
                      Blaka <span className="font-normal text-white/65">shorts</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigateShellTab('feed')}
                      className="text-xs font-bold text-white/55 hover:text-[#CCFF00] flex items-center gap-1 cursor-pointer"
                    >
                      <span>Watch Feed</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div
                    className="flex items-center gap-3 overflow-x-auto pb-1"
                    style={{ scrollbarWidth: 'none' }}
                  >
                    {filteredShopShorts.map((short) => (
                      <button
                        key={short.id}
                        type="button"
                        onClick={() => setActiveStory(short)}
                        className="relative w-[96px] h-[126px] sm:w-[122px] sm:h-[158px] rounded-[22px] overflow-hidden shrink-0 group cursor-pointer bg-[#141416] border border-white/10 hover:border-[#CCFF00]/60 transition-colors"
                      >
                        <img
                          src={short.imageUrl}
                          alt={short.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/75" />
                        <span
                          className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase tracking-wider ${
                            short.isLiveNow
                              ? 'bg-[#FF6915] text-[#FFFFFF]'
                              : 'bg-[#000000]/80 border border-[#CCFF00]/60 text-[#CCFF00]'
                          }`}
                        >
                          {short.isLiveNow ? '● LIVE' : 'SOON'}
                        </span>
                        <span className="absolute left-2 bottom-2 px-2.5 py-0.5 rounded-full bg-white text-[#0A0A0A] text-[10px] sm:text-[11px] font-black shadow-md">
                          {short.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>

                {/* SECTION 2: POPULAR VIDEOS & FLASH DROPS */}
                <section className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
                      Popular <span className="font-normal text-white/65">videos &amp; flash drops</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigate('timed-auctions')}
                      className="text-xs font-bold text-[#CCFF00] hover:underline cursor-pointer"
                    >
                      All Flash Drops →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {(filteredShopFlashDrops.length > 0 ? filteredShopFlashDrops : effectiveFlashDrops)
                      .slice(0, 6)
                      .map((ta, idx) => (
                        <button
                          key={ta.id}
                          type="button"
                          onClick={() => onNavigate('timed-auctions')}
                          className="relative h-44 sm:h-48 rounded-[24px] overflow-hidden bg-[#141416] border border-white/10 hover:border-[#CCFF00]/50 group cursor-pointer text-left transition-colors"
                        >
                          <img
                            src={ta.imageUrl}
                            alt={ta.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/30" />

                          <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md text-[10px] font-bold text-white">
                            <Clock className="w-3 h-3 text-[#CCFF00]" />
                            {ta.timeLeftFormatted || `0:${24 + idx * 11}`}
                          </span>

                          <div className="absolute bottom-3.5 inset-x-3.5 flex items-end justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-black text-white truncate">{ta.title}</p>
                              <p className="text-[11px] text-white/65 truncate">
                                @{ta.sellerHandle?.replace(/^@/, '') || 'blaka_drop'} · {ta.bidsCount || 0} bids
                              </p>
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-[#CCFF00] text-[#0A0A0A] text-[11px] font-black shrink-0">
                              {formatZAR(ta.currentBidZAR || ta.startingBidZAR)}
                            </span>
                          </div>
                        </button>
                      ))}
                  </div>
                </section>

                {/* SECTION 3: YOUR FAVOURITES */}
                <section className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
                      Your <span className="font-normal text-white/65">favourites</span>
                    </h2>
                    <span className="text-xs font-semibold text-white/45">
                      {followedCreators.length} following
                    </span>
                  </div>

                  <div
                    className="flex items-center gap-4 overflow-x-auto pb-1"
                    style={{ scrollbarWidth: 'none' }}
                  >
                    {favouriteCreators.map((creator) => (
                      <button
                        key={creator.id}
                        type="button"
                        onClick={() => onNavigateStorefront(creator.handle)}
                        className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer"
                        title={`Visit ${creator.name}'s independent storefront`}
                      >
                        <div
                          className={`p-[2.5px] rounded-full ${
                            creator.isLive
                              ? 'bg-gradient-to-tr from-[#CCFF00] via-[#22C55E] to-[#FF6915]'
                              : 'bg-white/15'
                          }`}
                        >
                          <img
                            src={creator.avatar}
                            alt={creator.name}
                            className="w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full object-cover border-2 border-black group-hover:scale-105 transition-transform"
                          />
                        </div>
                        <span className="text-[11px] font-bold text-white/80 group-hover:text-[#CCFF00] max-w-[74px] truncate">
                          {creator.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>

                {/* SECTION 4: SELLERS ON LIVE (Clicking opens right in the unified Main Live Stream Screen!) */}
                <section className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
                      Sellers <span className="font-normal text-white/65">on live</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setFeedMode('live');
                        navigateShellTab('feed');
                      }}
                      className="text-xs font-bold text-[#CCFF00] hover:underline cursor-pointer"
                    >
                      Swipe Live Feed →
                    </button>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                    {(shopLiveStreams.length > 0 ? shopLiveStreams : effectiveStreams).map(
                      (stream, idx) => (
                        <button
                          key={stream.id}
                          type="button"
                          onClick={() => {
                            const targetIdx = feedItems.findIndex((f) => f.stream?.id === stream.id);
                            if (targetIdx >= 0) {
                              const card = feedItems[targetIdx];
                              setActiveFeedIndex(targetIdx);
                              if (isAuthenticated) {
                                setJoinedLiveIds((prev) => ({ ...prev, [card.id]: true }));
                                setDesktopSidePanel('chat');
                              } else {
                                setDesktopSidePanel('closed');
                              }
                              navigateShellTab('feed');
                              window.setTimeout(() => {
                                const el = feedScrollRef.current;
                                if (el) el.scrollTo({ top: targetIdx * el.clientHeight, behavior: 'smooth' });
                              }, 60);
                            } else {
                              navigateShellTab('feed');
                            }
                          }}
                          className="relative aspect-[3/4] rounded-[26px] overflow-hidden bg-[#141416] border border-white/10 group cursor-pointer text-left shadow-2xl"
                        >
                          <img
                            src={safeImage(stream.thumbnailUrl || stream.currentItem?.imageUrl, DEFAULT_PRODUCT_IMAGE)}
                            alt={stream.streamTitle || stream.title || stream.creatorName}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/92" />

                          <div className="absolute top-3 inset-x-3 flex items-center justify-between">
                            <span
                              className="px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase shadow-md"
                              style={{
                                backgroundColor:
                                  stream.streamFormat
                                    ? STREAM_FORMAT_META[stream.streamFormat].badgeBg
                                    : '#FF6915',
                                color:
                                  stream.streamFormat
                                    ? STREAM_FORMAT_META[stream.streamFormat].badgeText
                                    : '#FFFFFF',
                              }}
                            >
                              {stream.streamFormat || 'LIVE'}
                            </span>
                            <span className="text-xs font-extrabold text-white/95 drop-shadow">
                              {formatCompactCount(stream.viewerCount || 1240 + idx * 620)}
                            </span>
                          </div>

                          <div className="absolute bottom-3.5 inset-x-3.5 space-y-2">
                            <h3 className="text-base sm:text-lg font-black uppercase tracking-tight leading-[1.02] text-white line-clamp-2 drop-shadow">
                              {stream.streamTitle || stream.title || stream.currentItem?.title}
                            </h3>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <img
                                  src={stream.creatorAvatar}
                                  alt={stream.creatorName}
                                  className="w-5 h-5 rounded-full object-cover border border-white/40 shrink-0"
                                />
                                <span className="text-[11px] font-semibold text-white/80 truncate">
                                  {stream.creatorName} · {idx + 2}m
                                </span>
                              </div>
                              <span className="text-[11px] font-black text-[#CCFF00] shrink-0">
                                {formatZAR(
                                  stream.currentItem?.currentBid ||
                                    stream.currentItem?.startingBid ||
                                    1200
                                )}
                              </span>
                            </div>
                          </div>
                        </button>
                      )
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* ============================================================= */}
          {/* TAB 4: ACCOUNT / MY ACTIVITY                                  */}
          {/* ============================================================= */}
          {isHomeShell && activeTab === 'profile' && (
            <div className="h-full w-full overflow-y-auto bg-[#000000] px-4 sm:px-7 pt-5 pb-24 md:pb-12">
              <div className="max-w-3xl mx-auto space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-14 h-14 rounded-full bg-[#19191C] border border-white/10 flex items-center justify-center overflow-hidden">
                      {isAuthenticated && currentUser.avatar ? (
                        <img
                          src={currentUser.avatar}
                          alt={currentUser.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <BlakaMascot name="crown" color="#CCFF00" eyeColor="#000000" size={28} />
                      )}
                    </div>
                    <div>
                      {isAuthenticated ? (
                        <>
                          <h1 className="text-lg font-black text-white">{currentUser.name}</h1>
                          <p className="text-xs font-bold text-[#CCFF00]">
                            {currentUser.handle.startsWith('@')
                              ? currentUser.handle
                              : `@${currentUser.handle}`}
                          </p>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={onOpenLogin}
                          className="text-lg font-black text-[#CCFF00] hover:underline cursor-pointer flex items-center gap-2"
                        >
                          <span>Login</span>
                          <LogIn className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isAuthenticated ? (
                      <button
                        type="button"
                        onClick={onOpenSignup}
                        className="px-4 py-2 rounded-full bg-[#CCFF00] text-[#0A0A0A] text-xs font-black cursor-pointer"
                      >
                        Create Account
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate(isVerifiedSeller ? 'seller-dashboard' : 'seller-onboarding')
                          }
                          className="px-3.5 py-2 rounded-full bg-[#CCFF00] text-[#0A0A0A] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Store className="w-3.5 h-3.5" />
                          <span>{isVerifiedSeller ? 'Seller Studio' : 'Become a Seller'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={onSignOut}
                          className="px-3.5 py-2 rounded-full bg-[#161618] border border-white/15 text-xs font-bold text-white/80 hover:text-white cursor-pointer"
                        >
                          Sign Out
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 border-b border-white/10">
                  {[
                    { id: 'activity' as const, label: 'My Activity' },
                    { id: 'purchases' as const, label: 'Purchases' },
                    { id: 'collections' as const, label: 'Collections' },
                  ].map((tab) => {
                    const active = profileSubTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setProfileSubTab(tab.id)}
                        className={`pb-3 text-xs sm:text-sm font-black transition-colors relative cursor-pointer ${
                          active ? 'text-[#CCFF00]' : 'text-white/75 hover:text-white'
                        }`}
                      >
                        {tab.label}
                        {active && (
                          <span className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[#CCFF00] rounded-full" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {profileSubTab === 'activity' && (
                  <div className="space-y-7">
                    <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
                      {[
                        { label: 'FOLLOWERS', value: isAuthenticated ? 12 : 0 },
                        { label: 'FOLLOWING', value: followedCreators.length },
                        { label: 'REMINDERS', value: Object.values(reminderIds).filter(Boolean).length },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded-xl bg-[#161619] border border-white/[0.07] p-3.5 sm:p-4"
                        >
                          <p className="text-[10px] font-bold tracking-wider text-white/50 uppercase">
                            {stat.label}
                          </p>
                          <p className="text-xl sm:text-2xl font-black text-white mt-1 tabular-nums">
                            {stat.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <h2 className="text-base font-black text-white">
                        My Badges ({isAuthenticated ? 1 : 0})
                      </h2>
                      {isAuthenticated ? (
                        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#8941FF]/35 border border-[#CCFF00]/40 text-xs font-bold text-[#CCFF00]">
                          <ShieldCheck className="w-4 h-4" />
                          <span>Verified Blaka ZAR Member</span>
                        </div>
                      ) : (
                        <p className="text-xs text-white/45">There&apos;s nothing here right now</p>
                      )}
                    </div>

                    <div className="space-y-3">
                      <h2 className="text-base font-black text-white">
                        Following ({followedCreators.length})
                      </h2>
                      <div className="flex flex-wrap gap-2">
                        {followedCreators.map((handle) => (
                          <button
                            key={handle}
                            type="button"
                            onClick={() => onNavigateStorefront(handle)}
                            className="px-3.5 py-2 rounded-full bg-[#161619] border border-white/10 hover:border-[#CCFF00] text-xs font-bold text-white cursor-pointer"
                          >
                            @{handle}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {profileSubTab === 'purchases' && (
                  <div className="rounded-2xl bg-[#141416] border border-white/[0.08] p-6 text-center space-y-3">
                    <ShoppingBag className="w-8 h-8 text-[#CCFF00] mx-auto" />
                    <h3 className="text-base font-black text-white">
                      {currentUser.itemsWonCount > 0
                        ? `${currentUser.itemsWonCount} Escrow-Protected Orders`
                        : 'No purchases yet'}
                    </h3>
                    <p className="text-xs text-white/55 max-w-sm mx-auto">
                      Every winning live bid and Flash Drop purchase is protected by Blaka ZAR Escrow until delivered via PUDO or Courier Guy.
                    </p>
                    <div className="flex items-center justify-center gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => navigateShellTab('feed')}
                        className="px-4 py-2 rounded-full bg-[#CCFF00] text-[#0A0A0A] text-xs font-black cursor-pointer"
                      >
                        Browse Live Feed
                      </button>
                      {isAuthenticated && (
                        <button
                          type="button"
                          onClick={() => onNavigate('orders')}
                          className="px-4 py-2 rounded-full bg-white/10 text-white text-xs font-bold cursor-pointer"
                        >
                          View Order History
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {profileSubTab === 'collections' && (
                  <div className="space-y-3">
                    {savedCollections.length === 0 ? (
                      <div className="rounded-2xl bg-[#141416] border border-white/[0.08] p-6 text-center space-y-2">
                        <Bookmark className="w-7 h-7 text-[#CCFF00] mx-auto" />
                        <p className="text-sm font-bold text-white">No saved items yet</p>
                        <p className="text-xs text-white/50">
                          Tap the heart or Save icon on any drop to build your wishlist.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {savedCollections.map((saved) => (
                          <div
                            key={saved.id}
                            className="rounded-2xl overflow-hidden bg-[#141416] border border-white/10"
                          >
                            <img
                              src={saved.imageUrl}
                              alt={saved.title}
                              className="w-full aspect-square object-cover"
                            />
                            <div className="p-2.5">
                              <p className="text-xs font-bold text-white truncate">{saved.title}</p>
                              <p className="text-xs font-black text-[#CCFF00] mt-0.5">
                                {formatZAR(saved.price)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =================================================================== */}
      {/* MOBILE BOTTOM NAVIGATION BAR                                        */}
      {/* =================================================================== */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#000000]/95 backdrop-blur-xl border-t border-white/10 grid grid-cols-4 pb-[max(env(safe-area-inset-bottom),0px)]">
        {[
          {
            id: 'feed',
            label: 'Feed',
            icon: Film,
            active: isHomeShell && activeTab === 'feed',
            onClick: () => navigateShellTab('feed'),
          },
          {
            id: 'streamers',
            label: 'Streamers',
            icon: Radio,
            active: isHomeShell && activeTab === 'streamers',
            onClick: () => navigateShellTab('streamers'),
          },
          {
            id: 'shop',
            label: 'Shop',
            icon: ShoppingBag,
            active: isHomeShell && activeTab === 'shop',
            onClick: () => navigateShellTab('shop'),
          },
          {
            id: 'profile',
            label: 'Account',
            icon: User,
            active: isAccountModalOpen,
            onClick: () => setIsAccountModalOpen(true),
          },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onClick}
              className={`relative flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                tab.active ? 'text-[#CCFF00]' : 'text-white/55 hover:text-white/85'
              }`}
            >
              {tab.active && (
                <span className="absolute top-0 inset-x-3 h-[2.5px] bg-[#CCFF00] rounded-full" />
              )}
              <Icon className="w-5 h-5" />
              <span className={`text-[10px] ${tab.active ? 'font-black' : 'font-semibold'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* =================================================================== */}
      {/* MOBILE LIVE CHAT & QUEUE DRAWER (< lg viewports)                    */}
      {/* =================================================================== */}
      {mobileOverlayPanel !== 'closed' && activeFeedCard && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end justify-center"
          onClick={() => setMobileOverlayPanel('closed')}
        >
          <div
            className="w-full max-w-md h-[76dvh] rounded-t-3xl overflow-hidden border-t border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            {renderLiveSidePanelContent(
              activeFeedCard,
              mobileOverlayPanel,
              (m) => setMobileOverlayPanel(m),
              () => setMobileOverlayPanel('closed')
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* QUICK-VIEW PRODUCT & BID SHEET (Tap Product Card Over Video!)       */}
      {/* =================================================================== */}
      {quickViewItem && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setQuickViewItem(null)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#101014] border border-white/15 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-56 w-full bg-black">
              <img
                src={quickViewItem.productImage}
                alt={quickViewItem.productTitle}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setQuickViewItem(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-black/80 text-[#CCFF00] text-[10px] font-black uppercase">
                {quickViewItem.badgeLabel}
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-1">
                <h3 className="text-lg font-black text-white leading-snug">
                  {quickViewItem.productTitle}
                </h3>
                <div className="flex items-center justify-between">
                  <p className="text-xl font-black text-[#CCFF00]">
                    {formatZAR(liveBidPrices[quickViewItem.id] ?? quickViewItem.priceZAR)}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const handle = quickViewItem.creatorHandle.replace(/^@/, '');
                      setQuickViewItem(null);
                      onNavigateStorefront(handle);
                    }}
                    className="text-xs font-bold text-white/75 hover:text-[#CCFF00] cursor-pointer"
                  >
                    Visit {quickViewItem.creatorHandle} Store →
                  </button>
                </div>
              </div>

              <p className="text-xs text-white/70 leading-relaxed">{quickViewItem.caption}</p>

              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#8941FF]/20 border border-[#8941FF]/45 text-[11px] font-bold text-[#E4E4E4]">
                <BlakaMascot name="shield" color="#CCFF00" eyeColor="#000000" size={18} />
                <span>Blaka ZAR Escrow Protected · PUDO &amp; The Courier Guy</span>
              </div>

              {quickViewItem.kind === 'sold_clip' ? (
                <button
                  type="button"
                  onClick={() => {
                    const cat = quickViewItem.macroCategory;
                    setQuickViewItem(null);
                    setSelectedMacro(cat);
                    navigateShellTab('shop');
                  }}
                  className="w-full h-11 rounded-xl bg-[#CCFF00] text-[#0A0A0A] text-xs font-black cursor-pointer"
                >
                  See Similar Collectibles in Shop →
                </button>
              ) : quickViewItem.kind === 'upcoming' ? (
                <button
                  type="button"
                  onClick={() => {
                    toggleReminder(quickViewItem.id, quickViewItem.title);
                    setQuickViewItem(null);
                  }}
                  className="w-full h-11 rounded-xl bg-[#CCFF00] text-[#0A0A0A] text-xs font-black inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  <span>Set Drop Reminder</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = quickViewItem;
                      setQuickViewItem(null);
                      handlePlaceInlineLiveBid(target, 50);
                    }}
                    className="flex-1 h-11 rounded-xl bg-[#CCFF00] hover:bg-[#D9FF40] text-[#0A0A0A] text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Gavel className="w-4 h-4" />
                    <span>
                      {isAuthenticated ? 'Bid +R50 Now' : 'Log in to Bid'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = quickViewItem;
                      setQuickViewItem(null);
                      handleBuyCurrentOrShort(target);
                    }}
                    className="px-4 h-11 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Flame className="w-4 h-4 text-[#CCFF00]" />
                    <span>Buy Now</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* FULL-SCREEN BLAKA SHORT / STORY MODAL                               */}
      {/* =================================================================== */}
      {activeStory && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-0 sm:p-6">
          <div className="relative w-full h-full sm:max-w-[400px] sm:h-[720px] sm:rounded-[34px] overflow-hidden bg-[#0A0A0A] border border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.95)] flex flex-col justify-between">
            {activeStory.videoUrl ? (
              <video
                src={activeStory.videoUrl}
                poster={activeStory.imageUrl}
                autoPlay
                loop
                muted={isMuted}
                playsInline
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <img
                src={activeStory.imageUrl}
                alt={activeStory.headline}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/65 via-transparent to-black/90" />

            <div className="relative z-10 p-4 space-y-3">
              <div className="grid grid-cols-3 gap-1.5">
                <span className="h-0.5 rounded-full bg-white" />
                <span className="h-0.5 rounded-full bg-white/40" />
                <span className="h-0.5 rounded-full bg-white/25" />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img
                    src={activeStory.imageUrl}
                    alt={activeStory.name}
                    className="w-8 h-8 rounded-full object-cover border border-white/50"
                  />
                  <div className="text-left">
                    <p className="text-xs font-black text-white">
                      {activeStory.handle}{' '}
                      <span className="font-normal text-white/65">· {activeStory.timeAgo}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveStory(null)}
                  className="w-8 h-8 rounded-full bg-black/50 flex items-center justify-center text-white hover:bg-black/80 cursor-pointer"
                  aria-label="Close short"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative z-10 p-5 space-y-4">
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="flex items-center -space-x-2">
                  {SHOP_SHORTS.slice(0, 3).map((s) => (
                    <img
                      key={s.id}
                      src={s.imageUrl}
                      alt={s.name}
                      className="w-9 h-9 rounded-full object-cover border-2 border-black"
                    />
                  ))}
                </div>
                <h3 className="text-3xl font-black uppercase tracking-tight leading-[0.95] text-white drop-shadow-lg">
                  {activeStory.headline}
                </h3>
                <p className="text-xs font-bold text-white/80">{activeStory.sublabel}</p>
                {activeStory.isLiveNow ? (
                  <button
                    type="button"
                    onClick={() => {
                      const targetStream = effectiveStreams[activeStory.streamIndex] || effectiveStreams[0];
                      setActiveStory(null);
                      if (targetStream) {
                        const idx = feedItems.findIndex((f) => f.stream?.id === targetStream.id);
                        if (idx >= 0) {
                          setActiveFeedIndex(idx);
                          setJoinedLiveIds((prev) => ({ ...prev, [feedItems[idx].id]: true }));
                          setDesktopSidePanel('chat');
                        }
                      }
                      navigateShellTab('feed');
                    }}
                    className="mt-1 px-5 py-2.5 rounded-full bg-[#CCFF00] hover:bg-white text-[#000000] text-xs font-black cursor-pointer active:scale-95 inline-flex items-center gap-1.5"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#FF6915] animate-pulse" />
                    <span>Stream Started — Join Live →</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleReminder(activeStory.id, activeStory.headline)}
                    className={`mt-1 px-5 py-2.5 rounded-full text-xs font-black cursor-pointer active:scale-95 inline-flex items-center gap-1.5 ${
                      reminderIds[activeStory.id]
                        ? 'bg-[#8941FF] text-[#FFFFFF]'
                        : 'bg-[#CCFF00] hover:bg-white text-[#000000]'
                    }`}
                  >
                    {reminderIds[activeStory.id] ? (
                      <>
                        <BellRing className="w-3.5 h-3.5" />
                        <span>Reminder Set ✓ ({activeStory.startsInLabel})</span>
                      </>
                    ) : (
                      <>
                        <Bell className="w-3.5 h-3.5" />
                        <span>Notify Me · {activeStory.startsInLabel || 'Upcoming Stream'}</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!storyReply.trim()) return;
                  if (!requireAuthForMoneyAction('send messages to creators')) return;
                  showToast(`Sent message to @${activeStory.handle}`, 'send');
                  setStoryReply('');
                }}
                className="flex items-center gap-2.5"
              >
                <input
                  type="text"
                  value={storyReply}
                  onChange={(e) => setStoryReply(e.target.value)}
                  placeholder="Send message"
                  className="flex-1 h-10 px-4 rounded-full bg-black/55 backdrop-blur-md border border-white/25 text-xs text-white placeholder:text-white/60 outline-none focus:border-[#CCFF00]"
                />
                <button
                  type="button"
                  onClick={() => toggleLike(activeStory.id, activeStory.headline)}
                  className="w-10 h-10 rounded-full bg-black/55 border border-white/20 flex items-center justify-center text-white hover:text-[#CCFF00] cursor-pointer"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      likedIds[activeStory.id] ? 'fill-[#CCFF00] text-[#CCFF00]' : ''
                    }`}
                  />
                </button>
                <button
                  type="submit"
                  className="w-10 h-10 rounded-full bg-[#CCFF00] text-[#0A0A0A] flex items-center justify-center cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* STREAMER LIVE SHOW WATCH ROOM (100% FULL SCREEN + PAID TICKET GATE) */}
      {/* =================================================================== */}
      {activeStreamerShow && (() => {
        const activeTicketPrice = getEffectiveTicketPrice(activeStreamerShow);
        const isOwnHostedShow =
          isAuthenticated &&
          currentUser.handle.replace(/^@/, '').toLowerCase() ===
            activeStreamerShow.creatorHandle.toLowerCase();
        const hasTicketPass =
          activeTicketPrice <= 0 ||
          Boolean(unlockedTicketIds[activeStreamerShow.id]) ||
          isOwnHostedShow ||
          role === 'admin';
        const isTicketGated = activeTicketPrice > 0 && !hasTicketPass;

        return (
          <div
            className="fixed inset-0 z-50 w-screen h-[100dvh] bg-[#000000] flex flex-col md:flex-row overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left / Center: Full-Height Edge-to-Edge Video Stage */}
            <div
              ref={streamerVideoStageRef}
              className={`relative bg-black overflow-hidden ${
                isStreamerFullscreen
                  ? 'w-full h-full'
                  : 'flex-1 min-w-0 h-[44dvh] md:h-full'
              }`}
            >
              {activeStreamerShow.videoUrl && !isTicketGated ? (
                <video
                  src={activeStreamerShow.videoUrl}
                  poster={activeStreamerShow.imageUrl}
                  autoPlay
                  loop
                  muted={isMuted}
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={activeStreamerShow.imageUrl}
                  alt={activeStreamerShow.title}
                  className={`w-full h-full object-cover transition-all duration-500 ${
                    isTicketGated ? 'blur-xl scale-105 brightness-[0.35]' : ''
                  }`}
                />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/90" />

              {/* Top Controls: Back/Close, LIVE, Viewers, Ticket Status, Mute, Pure Fullscreen */}
              <div className="absolute top-4 inset-x-4 sm:inset-x-6 flex items-center justify-between gap-2 z-30">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setIsStreamerFullscreen(false);
                      setIsEditingShowTicket(false);
                      setActiveStreamerShow(null);
                    }}
                    className="w-9 h-9 rounded-full bg-black/70 hover:bg-[#CCFF00] text-white hover:text-[#000000] border border-white/15 flex items-center justify-center cursor-pointer transition-colors"
                    aria-label="Back to Streamers"
                    title="Back to Streamers"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  {activeStreamerShow.isLive && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#CCFF00] text-[#0A0A0A] text-[10px] font-black uppercase">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0A0A0A] animate-pulse" />
                      LIVE
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/65 border border-white/10 text-[11px] font-bold text-white">
                    <Eye className="w-3.5 h-3.5 text-[#CCFF00]" />
                    {formatCompactCount(activeStreamerShow.viewers)}
                  </span>
                  {activeTicketPrice > 0 && (
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                        hasTicketPass
                          ? 'bg-[#CCFF00] text-[#000000]'
                          : 'bg-[#8941FF] text-white'
                      }`}
                    >
                      <Ticket className="w-3 h-3" />
                      <span>
                        {hasTicketPass
                          ? `Pass Active · ${formatZAR(activeTicketPrice)}`
                          : `Paid Entry · ${formatZAR(activeTicketPrice)}`}
                      </span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {activeStreamerShow.videoUrl && !isTicketGated && (
                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      className="w-9 h-9 rounded-full bg-black/70 hover:bg-black text-white border border-white/15 flex items-center justify-center cursor-pointer"
                      aria-label={isMuted ? 'Unmute' : 'Mute'}
                    >
                      {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={toggleStreamerFullscreen}
                    className="px-3 h-9 rounded-full bg-black/70 hover:bg-[#CCFF00] hover:text-[#0A0A0A] text-white border border-white/15 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    aria-label={isStreamerFullscreen ? 'Show side panel' : 'Expand video only'}
                    title={isStreamerFullscreen ? 'Show chat & tools' : 'Expand video to 100% cinema view'}
                  >
                    {isStreamerFullscreen ? (
                      <>
                        <Minimize2 className="w-3.5 h-3.5" />
                        <span>Show Panel</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Cinema Mode</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsStreamerFullscreen(false);
                      setIsEditingShowTicket(false);
                      setActiveStreamerShow(null);
                    }}
                    className={`${isStreamerFullscreen ? 'flex' : 'md:hidden flex'} w-9 h-9 rounded-full bg-black/70 text-white border border-white/15 items-center justify-center cursor-pointer`}
                    aria-label="Close show"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* PAY-TO-JOIN TICKET GATE OVERLAY (Classes, Gym Sessions, Workshops) */}
              {isTicketGated && (
                <div className="absolute inset-0 z-20 flex items-center justify-center p-4 sm:p-8">
                  <div className="w-full max-w-md rounded-3xl bg-[#0B0B10]/95 backdrop-blur-xl border border-[#CCFF00]/40 p-6 sm:p-7 shadow-[0_30px_90px_rgba(0,0,0,0.9)] space-y-5 text-center">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#8941FF]/25 border border-[#8941FF]/60 text-[#CCFF00] text-[11px] font-black uppercase tracking-wider">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Paid Live {activeStreamerShow.streamFormat} · Ticket Required</span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-lg sm:text-xl font-black text-white leading-tight">
                        {activeStreamerShow.title}
                      </h3>
                      <p className="text-xs text-[#E4E4E4]/75 leading-relaxed">
                        {activeStreamerShow.ticketPerks ||
                          'Unlock full live interactive video access, real-time Q&A with the host, and session perks.'}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#14141B] border border-white/10 p-4 flex items-center justify-between gap-3 text-left">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={activeStreamerShow.creatorAvatar}
                          alt={activeStreamerShow.creatorName}
                          className="w-10 h-10 rounded-full object-cover border border-[#CCFF00]/50 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-black text-white truncate">
                            {activeStreamerShow.creatorName}
                          </p>
                          <p className="text-[11px] text-[#E4E4E4]/60 truncate">
                            One-time ticket pass · Instant entry
                          </p>
                        </div>
                      </div>
                      <span className="text-2xl font-black text-[#CCFF00] tabular-nums shrink-0">
                        {formatZAR(activeTicketPrice)}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => handleUnlockStreamerTicket(activeStreamerShow, false)}
                        className="w-full py-3.5 px-5 rounded-2xl bg-[#CCFF00] hover:bg-white text-[#000000] text-xs sm:text-sm font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-xl transition-all active:scale-95 cursor-pointer"
                      >
                        {isAuthenticated ? (
                          <Ticket className="w-4 h-4" />
                        ) : (
                          <Lock className="w-4 h-4" />
                        )}
                        <span>
                          {isAuthenticated
                            ? `Pay ${formatZAR(activeTicketPrice)} to Join & Watch Live`
                            : `Log in to Pay ${formatZAR(activeTicketPrice)} & Join`}
                        </span>
                      </button>

                      {isAuthenticated && (
                        <button
                          type="button"
                          onClick={() => handleUnlockStreamerTicket(activeStreamerShow, true)}
                          className="w-full py-2.5 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-bold text-[#E4E4E4] cursor-pointer transition-colors"
                        >
                          Pay via Full Card / EFT Checkout
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom Info Overlay (hidden while gated to keep center card clean) */}
              {!isTicketGated && (
                <div className="absolute bottom-5 inset-x-5 sm:inset-x-7 space-y-2 z-20 max-w-2xl">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#8941FF]/85 border border-[#CCFF00]/50 text-[#CCFF00] text-[11px] font-black">
                    <Coins className="w-3.5 h-3.5" />
                    <span>
                      {formatZAR(
                        streamerTipTotals[activeStreamerShow.id] ?? activeStreamerShow.tipsRaisedZAR
                      )}{' '}
                      supported by fans
                    </span>
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-white leading-snug drop-shadow">
                    {activeStreamerShow.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-white/80 line-clamp-2 max-w-xl">
                    {activeStreamerShow.description}
                  </p>
                </div>
              )}
            </div>

            {/* Right: Full-Height Docked Creator, Paid Pass Control, Chat, Merch & Tipping Rail */}
            {!isStreamerFullscreen && (
              <div className="w-full md:w-[390px] lg:w-[430px] shrink-0 h-[56dvh] md:h-full flex flex-col min-h-0 bg-[#0D0D11] border-t md:border-t-0 md:border-l border-white/10">
                <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={activeStreamerShow.creatorAvatar}
                      alt={activeStreamerShow.creatorName}
                      className="w-10 h-10 rounded-full object-cover border border-white/25 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <p className="text-sm font-black text-white truncate">
                          {activeStreamerShow.creatorName}
                        </p>
                        {activeStreamerShow.verified && (
                          <BadgeCheck className="w-4 h-4 text-[#CCFF00] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-white/55 truncate">
                        @{activeStreamerShow.creatorHandle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleFollow(activeStreamerShow.creatorHandle)}
                      className={`px-3 py-1.5 rounded-full text-xs font-black cursor-pointer transition-colors ${
                        followedCreators.includes(activeStreamerShow.creatorHandle)
                          ? 'bg-white/10 text-[#CCFF00] border border-[#CCFF00]/40'
                          : 'bg-[#CCFF00] text-[#0A0A0A]'
                      }`}
                    >
                      {followedCreators.includes(activeStreamerShow.creatorHandle)
                        ? 'Following'
                        : 'Follow'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWatchLater(activeStreamerShow)}
                      className={`w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer ${
                        watchLaterIds[activeStreamerShow.id]
                          ? 'bg-[#CCFF00] text-[#0A0A0A] border-[#CCFF00]'
                          : 'bg-white/[0.06] text-white border-white/15'
                      }`}
                      title="Watch Later"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsStreamerFullscreen(false);
                        setIsEditingShowTicket(false);
                        setActiveStreamerShow(null);
                      }}
                      className="hidden md:flex w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/15 text-white items-center justify-center cursor-pointer"
                      aria-label="Close show"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Host / Admin Live Paid-Access Control Bar */}
                {canHostShow && (
                  <div className="px-5 py-2.5 border-b border-white/10 bg-[#121218] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-white/85">
                      <Ticket className="w-3.5 h-3.5 text-[#CCFF00]" />
                      <span>
                        Host Access:{' '}
                        <strong className="text-[#CCFF00]">
                          {activeTicketPrice > 0
                            ? `Paid Entry (${formatZAR(activeTicketPrice)})`
                            : 'Free to Watch'}
                        </strong>
                      </span>
                    </div>
                    {!isEditingShowTicket ? (
                      <button
                        type="button"
                        onClick={() => {
                          setEditShowTicketInput(String(activeTicketPrice || 120));
                          setIsEditingShowTicket(true);
                        }}
                        className="px-2.5 py-1 rounded-full bg-[#8941FF] hover:bg-[#9D5EFF] text-white text-[10px] font-black cursor-pointer"
                      >
                        {activeTicketPrice > 0 ? 'Edit Ticket Price' : 'Enable Paid Entry'}
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          value={editShowTicketInput}
                          onChange={(e) => setEditShowTicketInput(e.target.value)}
                          placeholder="ZAR (0 = Free)"
                          className="w-24 h-7 px-2 rounded-lg bg-[#0A0A0E] border border-white/20 focus:border-[#CCFF00] text-[11px] font-bold text-[#CCFF00] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = Math.max(0, Math.round(Number(editShowTicketInput) || 0));
                            setTicketPriceOverrides((prev) => ({
                              ...prev,
                              [activeStreamerShow.id]: val,
                            }));
                            setIsEditingShowTicket(false);
                            showToast(
                              val > 0
                                ? `Paid entry set to ${formatZAR(val)} for viewers.`
                                : 'Stream set to Free to Watch.',
                              'confirmation_number'
                            );
                          }}
                          className="h-7 px-2.5 rounded-lg bg-[#CCFF00] text-[#000000] text-[10px] font-black cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingShowTicket(false)}
                          className="h-7 px-2 rounded-lg bg-white/10 text-white text-[10px] font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Live Fan Chat & Super-Tip Stream */}
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5">
                  <div className="rounded-xl bg-[#8941FF]/15 border border-[#8941FF]/35 p-3 text-xs text-[#E4E4E4] flex items-start gap-2.5">
                    <BlakaMascot name="spark" color="#FF6915" eyeColor="#000000" size={18} className="mt-0.5" />
                    <span>
                      <span className="font-black text-[#CCFF00]">Blaka Creator Support:</span> 100%
                      transparent ZAR tips &amp; donations go directly to{' '}
                      <strong className="text-white">@{activeStreamerShow.creatorHandle}</strong> via
                      Blaka Payouts.
                    </span>
                  </div>

                  {(streamerChatLog[activeStreamerShow.id] || [
                    {
                      id: 'seed-1',
                      user: '@kagiso_jhb',
                      text: 'This episode is pure fire! Big love from Sandton 🔥',
                      tipZAR: 100,
                    },
                    {
                      id: 'seed-2',
                      user: '@lerato_cpt',
                      text: 'Tuning in live every week 🙌',
                    },
                  ]).map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl px-3.5 py-2.5 text-xs ${
                        msg.tipZAR
                          ? 'bg-[#162713] border border-[#CCFF00]/50'
                          : 'bg-white/[0.04] border border-white/[0.06]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="font-black text-white">{msg.user}</span>
                        {msg.tipZAR && (
                          <span className="px-2 py-0.5 rounded-full bg-[#CCFF00] text-[#0A0A0A] text-[10px] font-black">
                            +{formatZAR(msg.tipZAR)} Tip
                          </span>
                        )}
                      </div>
                      <p className="text-white/80 leading-snug break-words [overflow-wrap:anywhere]">{msg.text}</p>
                    </div>
                  ))}
                </div>

                {/* Show Merch & Products For Sale (Sellers can add merch & set price; Buyers can buy!) */}
                <div className="px-4 py-3 border-t border-white/10 bg-[#0B0B0F] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-[#CCFF00] flex items-center gap-1.5">
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Show Merch &amp; Products</span>
                    </span>
                    {canHostShow && (
                      <button
                        type="button"
                        onClick={() => setIsAddingShowMerch((v) => !v)}
                        className="px-2.5 py-1 rounded-full bg-[#8941FF] hover:bg-[#9D5EFF] text-white text-[10px] font-black cursor-pointer"
                      >
                        {isAddingShowMerch ? 'Cancel' : '+ Add Merch'}
                      </button>
                    )}
                  </div>

                  {canHostShow && isAddingShowMerch && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={newMerchTitle}
                        onChange={(e) => setNewMerchTitle(e.target.value)}
                        placeholder="Merch / product title"
                        className="flex-1 h-8 px-2.5 rounded-lg bg-[#16161C] border border-white/15 focus:border-[#CCFF00] text-xs text-white placeholder:text-white/40 outline-none"
                      />
                      <input
                        type="number"
                        min={10}
                        value={newMerchPrice}
                        onChange={(e) => setNewMerchPrice(e.target.value)}
                        placeholder="ZAR"
                        className="w-20 h-8 px-2.5 rounded-lg bg-[#16161C] border border-white/15 focus:border-[#CCFF00] text-xs font-bold text-[#CCFF00] placeholder:text-white/40 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const priceNum = Number(newMerchPrice);
                          if (!newMerchTitle.trim() || !Number.isFinite(priceNum) || priceNum < 10) {
                            showToast('Enter merch title and a valid ZAR price (min R10).', 'info');
                            return;
                          }
                          const newItem: StreamerMerchProduct = {
                            id: `merch-${Date.now()}`,
                            title: newMerchTitle.trim(),
                            priceZAR: Math.round(priceNum),
                            imageUrl: activeStreamerShow.imageUrl,
                          };
                          setShowMerchMap((prev) => ({
                            ...prev,
                            [activeStreamerShow.id]: [newItem, ...(prev[activeStreamerShow.id] || [])],
                          }));
                          setNewMerchTitle('');
                          setNewMerchPrice('');
                          setIsAddingShowMerch(false);
                          showToast(`Added "${newItem.title}" (${formatZAR(newItem.priceZAR)}) to show!`, 'shopping_bag');
                        }}
                        className="h-8 px-3 rounded-lg bg-[#CCFF00] text-[#000000] text-[11px] font-black cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  )}

                  {(showMerchMap[activeStreamerShow.id] || []).length === 0 ? (
                    <p className="text-[11px] text-white/45">
                      No brand merch pinned to this show yet.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-28 overflow-y-auto">
                      {(showMerchMap[activeStreamerShow.id] || []).map((merch) => (
                        <div
                          key={merch.id}
                          className="flex items-center gap-2.5 p-2 rounded-xl bg-[#14141A] border border-white/10"
                        >
                          <img
                            src={merch.imageUrl}
                            alt={merch.title}
                            className="w-9 h-9 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-white truncate">{merch.title}</p>
                            <p className="text-xs font-black text-[#CCFF00]">
                              {formatZAR(merch.priceZAR)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (!requireAuthForMoneyAction('buy creator merch')) return;
                              const targetShow = activeStreamerShow;
                              setActiveStreamerShow(null);
                              onRouteToCheckout({
                                itemId: merch.id,
                                title: merch.title,
                                price: merch.priceZAR,
                                sellerName: targetShow.creatorName,
                                sellerHandle: `@${targetShow.creatorHandle}`,
                                imageUrl: merch.imageUrl,
                              });
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#CCFF00] hover:bg-white text-[#000000] text-[10px] font-black shrink-0 cursor-pointer"
                          >
                            {isAuthenticated ? 'Buy Now' : 'Log in'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Login-Gated ZAR Tip / Donation Composer */}
                <div className="p-4 border-t border-white/10 bg-[#08080A] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-white flex items-center gap-1.5">
                      <Coins className="w-4 h-4 text-[#CCFF00]" />
                      <span>Pay / Donate to Creator (ZAR)</span>
                    </span>
                    <span className="text-[10px] font-bold text-white/45">
                      {isAuthenticated ? 'Instant In-App Tip' : 'Login Required'}
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    {[20, 50, 100, 250, 500].map((amt) => {
                      const selected = !customTipInput && tipAmountZAR === amt;
                      return (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => {
                            setTipAmountZAR(amt);
                            setCustomTipInput('');
                          }}
                          className={`py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                            selected
                              ? 'bg-[#CCFF00] text-[#0A0A0A] border-[#CCFF00]'
                              : 'bg-[#151519] text-white/85 border-white/10 hover:border-[#CCFF00]/50'
                          }`}
                        >
                          R {amt}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={10}
                      value={customTipInput}
                      onChange={(e) => setCustomTipInput(e.target.value)}
                      placeholder="Custom R"
                      className="w-24 h-10 px-3 rounded-xl bg-[#151519] border border-white/15 focus:border-[#CCFF00] text-xs font-black text-[#CCFF00] placeholder:text-white/40 outline-none"
                    />
                    <input
                      type="text"
                      value={tipNoteInput}
                      onChange={(e) => setTipNoteInput(e.target.value)}
                      placeholder="Add a shoutout message (optional)..."
                      className="flex-1 h-10 px-3.5 rounded-xl bg-[#151519] border border-white/15 focus:border-[#CCFF00] text-xs text-white placeholder:text-white/40 outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSendStreamerTip(activeStreamerShow)}
                    className="w-full h-11 rounded-xl bg-[#CCFF00] hover:bg-[#D9FF40] active:scale-[0.99] text-[#0A0A0A] text-xs font-black inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-all"
                  >
                    {isAuthenticated ? (
                      <>
                        <Coins className="w-4 h-4" />
                        <span>
                          Donate{' '}
                          {formatZAR(
                            customTipInput.trim() && Number(customTipInput) >= 10
                              ? Number(customTipInput)
                              : tipAmountZAR
                          )}{' '}
                          to @{activeStreamerShow.creatorHandle}
                        </span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>
                          Log in to Donate{' '}
                          {formatZAR(
                            customTipInput.trim() && Number(customTipInput) >= 10
                              ? Number(customTipInput)
                              : tipAmountZAR
                          )}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* =================================================================== */}
      {/* ACCOUNT MODAL (Opened from Sidebar / Mobile Bottom Nav / Top Pill)  */}
      {/* =================================================================== */}
      {isAccountModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
          onClick={() => setIsAccountModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[86dvh] rounded-3xl bg-[#0D0D12] border border-[#525252]/60 shadow-[0_32px_90px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BlakaMascot name="crown" color="#CCFF00" eyeColor="#000000" size={24} />
                <h2 className="text-base font-black text-white">Account &amp; Activity</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsAccountModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                aria-label="Close account modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-full bg-[#18181F] border border-[#CCFF00]/40 flex items-center justify-center overflow-hidden">
                    {isAuthenticated && currentUser.avatar ? (
                      <img src={currentUser.avatar} alt={currentUser.name} className="w-full h-full object-cover" />
                    ) : (
                      <BlakaMascot name="star" color="#CCFF00" eyeColor="#000000" size={28} />
                    )}
                  </div>
                  <div>
                    {isAuthenticated ? (
                      <>
                        <h3 className="text-lg font-black text-white">{currentUser.name}</h3>
                        <p className="text-xs font-bold text-[#CCFF00]">
                          {currentUser.handle.startsWith('@') ? currentUser.handle : `@${currentUser.handle}`}
                        </p>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setIsAccountModalOpen(false);
                          onOpenLogin();
                        }}
                        className="text-lg font-black text-[#CCFF00] hover:underline cursor-pointer flex items-center gap-2"
                      >
                        <span>Login to Blaka</span>
                        <LogIn className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {!isAuthenticated ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIsAccountModalOpen(false);
                        onOpenSignup();
                      }}
                      className="px-4 py-2 rounded-full bg-[#CCFF00] text-[#000000] text-xs font-black cursor-pointer"
                    >
                      Create Account
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAccountModalOpen(false);
                          if (isVerifiedSeller) onNavigate('seller-dashboard');
                          else if (onOpenBecomeSellerModal) onOpenBecomeSellerModal();
                          else onNavigate('seller-onboarding');
                        }}
                        className="px-3.5 py-2 rounded-full bg-[#8941FF] text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Store className="w-3.5 h-3.5" />
                        <span>{isVerifiedSeller ? 'Seller Studio' : 'Become a Seller'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAccountModalOpen(false);
                          onSignOut();
                        }}
                        className="px-3.5 py-2 rounded-full bg-[#18181F] border border-white/15 text-xs font-bold text-white/80 hover:text-white cursor-pointer"
                      >
                        Sign Out
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 border-b border-white/10">
                {[
                  { id: 'activity' as const, label: 'My Activity' },
                  { id: 'purchases' as const, label: 'Purchases' },
                  { id: 'collections' as const, label: 'Collections' },
                ].map((tab) => {
                  const active = profileSubTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setProfileSubTab(tab.id)}
                      className={`pb-3 text-xs sm:text-sm font-black transition-colors relative cursor-pointer ${
                        active ? 'text-[#CCFF00]' : 'text-white/70 hover:text-white'
                      }`}
                    >
                      {tab.label}
                      {active && (
                        <span className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[#CCFF00] rounded-full" />
                      )}
                    </button>
                  );
                })}
              </div>

              {profileSubTab === 'activity' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: 'FOLLOWERS', value: isAuthenticated ? 12 : 0 },
                      { label: 'FOLLOWING', value: followedCreators.length },
                      { label: 'REMINDERS', value: Object.values(reminderIds).filter(Boolean).length },
                    ].map((stat) => (
                      <div key={stat.label} className="rounded-xl bg-[#16161C] border border-white/10 p-3.5">
                        <p className="text-[10px] font-bold tracking-wider text-white/50 uppercase">{stat.label}</p>
                        <p className="text-xl font-black text-white mt-1 tabular-nums">{stat.value}</p>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2.5">
                    <h4 className="text-sm font-black text-white">Following ({followedCreators.length})</h4>
                    <div className="flex flex-wrap gap-2">
                      {followedCreators.map((handle) => (
                        <button
                          key={handle}
                          type="button"
                          onClick={() => {
                            setIsAccountModalOpen(false);
                            onNavigateStorefront(handle);
                          }}
                          className="px-3.5 py-1.5 rounded-full bg-[#16161C] border border-white/10 hover:border-[#CCFF00] text-xs font-bold text-white cursor-pointer"
                        >
                          @{handle}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {profileSubTab === 'purchases' && (
                <div className="rounded-2xl bg-[#14141A] border border-white/10 p-6 text-center space-y-3">
                  <BlakaMascot name="shield" color="#CCFF00" eyeColor="#000000" size={34} />
                  <h4 className="text-sm font-black text-white">
                    {currentUser.itemsWonCount > 0 ? `${currentUser.itemsWonCount} Escrow-Protected Orders` : 'No purchases yet'}
                  </h4>
                  <p className="text-xs text-white/60">
                    Every winning bid and purchase is protected by Blaka ZAR Escrow until delivered.
                  </p>
                </div>
              )}

              {profileSubTab === 'collections' && (
                savedCollections.length === 0 ? (
                  <div className="rounded-2xl bg-[#14141A] border border-white/10 p-6 text-center space-y-2">
                    <BlakaMascot name="ghost" color="#8941FF" eyeColor="#FFFFFF" size={32} />
                    <p className="text-sm font-bold text-white">No saved drops yet</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {savedCollections.map((saved) => (
                      <div key={saved.id} className="rounded-2xl overflow-hidden bg-[#16161C] border border-white/10">
                        <img src={saved.imageUrl} alt={saved.title} className="w-full aspect-square object-cover" />
                        <div className="p-2.5">
                          <p className="text-xs font-bold text-white truncate">{saved.title}</p>
                          <p className="text-xs font-black text-[#CCFF00] mt-0.5">{formatZAR(saved.price)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SETTINGS MODAL (Opened from Bottom-Left Settings Button!)           */}
      {/* =================================================================== */}
      {isSettingsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
          onClick={() => setIsSettingsModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-[#0D0D12] border border-[#525252]/60 shadow-[0_32px_90px_rgba(0,0,0,0.95)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BlakaMascot name="spark" color="#FF6915" eyeColor="#000000" size={22} />
                <h2 className="text-base font-black text-white">Account Settings</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                aria-label="Close settings modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#E4E4E4]">Preferred SA Courier</label>
                <select
                  value={settingsCourier}
                  onChange={(e) => setSettingsCourier(e.target.value)}
                  className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#18181F] border border-white/15 focus:border-[#CCFF00] text-xs font-bold text-white outline-none"
                >
                  <option value="PUDO Smart Locker">PUDO Smart Locker (Nationwide)</option>
                  <option value="The Courier Guy">The Courier Guy (Door-to-Door)</option>
                </select>
              </div>

              <div className="space-y-3">
                <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#16161C] border border-white/10 cursor-pointer">
                  <div>
                    <p className="text-xs font-black text-white">Drop &amp; Bid Alerts</p>
                    <p className="text-[11px] text-white/55">Notify me when followed hosts go live or outbid occurs</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settingsNotifications}
                    onChange={(e) => setSettingsNotifications(e.target.checked)}
                    className="accent-[#CCFF00] w-4 h-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#16161C] border border-white/10 cursor-pointer">
                  <div>
                    <p className="text-xs font-black text-white">Quiet Mode</p>
                    <p className="text-[11px] text-white/55">Pause non-essential Flash Drop push notifications</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settingsQuietMode}
                    onChange={(e) => setSettingsQuietMode(e.target.checked)}
                    className="accent-[#CCFF00] w-4 h-4 cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsSettingsModalOpen(false);
                      onSignOut();
                    }}
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-[#FF6915] text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    Sign Out
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setIsSettingsModalOpen(false);
                      onOpenLogin();
                    }}
                    className="px-4 py-2.5 rounded-xl bg-[#8941FF] text-white text-xs font-black cursor-pointer"
                  >
                    Log In
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsSettingsModalOpen(false);
                    showToast('Settings saved!', 'check_circle');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#CCFF00] hover:bg-white text-[#000000] text-xs font-black cursor-pointer"
                >
                  Save Settings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ================================================================= */}
      {/* HOST SHOW / STREAM SETUP MODAL (Enforces Taxonomy & CLASS Rules)  */}
      {/* ================================================================= */}
      {isStreamSetupModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
          onClick={() => setIsStreamSetupModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[88dvh] rounded-3xl bg-[#0D0D12] border border-[#525252]/60 shadow-[0_32px_90px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-[#08080B] shrink-0">
              <div className="flex items-center gap-2.5">
                <BlakaMascot name="spark" color="#CCFF00" eyeColor="#000000" size={24} />
                <div>
                  <h2 className="text-base font-black text-white">Set Up Your Live Stream</h2>
                  <p className="text-[11px] text-white/55">
                    Pick 1 Primary Category, up to 2 Sub-tags, and 1 eligible Format Tag
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsStreamSetupModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                aria-label="Close stream setup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase tracking-wider text-white/75">
                  Stream Title
                </label>
                <input
                  type="text"
                  value={setupStreamTitle}
                  onChange={(e) => setSetupStreamTitle(e.target.value)}
                  placeholder="e.g. Matric Maths Paper 1 Bootcamp or Cape Town Sneaker Drop"
                  className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#18181F] border border-white/15 focus:border-[#CCFF00] text-xs font-bold text-white placeholder:text-white/40 outline-none"
                />
              </div>

              <StreamSetupTaxonomyPicker
                primaryCategoryId={setupPrimaryCategory}
                subTagIds={setupSubTags}
                format={setupFormat}
                onChange={(next) => {
                  setSetupPrimaryCategory(next.primaryCategoryId);
                  setSetupSubTags(next.subTagIds);
                  setSetupFormat(next.format);
                  if (next.format === 'CLASS') {
                    setSetupPaidEntryEnabled(true);
                  }
                }}
              />

              {/* PAID ENTRY / TICKETED ACCESS OPTION (For Classes, Gym Sessions, Coaching & Workshops) */}
              <div className="rounded-2xl bg-[#13131A] border border-white/10 p-4 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Ticket className="w-4 h-4 text-[#CCFF00]" />
                    <div>
                      <p className="text-xs font-black text-white">
                        Viewer Access &amp; Ticketed Entry
                      </p>
                      <p className="text-[11px] text-white/55">
                        Charge viewers to join live classes, gym sessions, workshops, or VIP streams
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSetupPaidEntryEnabled(false)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      !setupPaidEntryEnabled
                        ? 'bg-[#CCFF00]/15 border-[#CCFF00] text-white'
                        : 'bg-[#0C0C11] border-white/10 text-white/70 hover:border-white/25'
                    }`}
                  >
                    <p className="text-xs font-black">Free to Watch</p>
                    <p className="text-[10px] text-white/55 mt-0.5">
                      Open room · earn via ZAR tips &amp; merch
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSetupPaidEntryEnabled(true)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      setupPaidEntryEnabled
                        ? 'bg-[#8941FF]/25 border-[#CCFF00] text-white'
                        : 'bg-[#0C0C11] border-white/10 text-white/70 hover:border-white/25'
                    }`}
                  >
                    <p className="text-xs font-black text-[#CCFF00]">Paid Ticket (Pay to Join)</p>
                    <p className="text-[10px] text-white/65 mt-0.5">
                      Viewers pay ZAR ticket before watching
                    </p>
                  </button>
                </div>

                {setupPaidEntryEnabled && (
                  <div className="space-y-3 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[50, 85, 120, 150, 250].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setSetupTicketPriceZAR(String(preset))}
                          className={`px-3 py-1.5 rounded-lg text-xs font-black border cursor-pointer transition-colors ${
                            Number(setupTicketPriceZAR) === preset
                              ? 'bg-[#CCFF00] text-[#000000] border-[#CCFF00]'
                              : 'bg-[#0B0B10] text-white/80 border-white/15 hover:border-[#CCFF00]/60'
                          }`}
                        >
                          R {preset}
                        </button>
                      ))}
                      <input
                        type="number"
                        min={10}
                        value={setupTicketPriceZAR}
                        onChange={(e) => setSetupTicketPriceZAR(e.target.value)}
                        placeholder="Custom ZAR"
                        className="w-28 h-8 px-2.5 rounded-lg bg-[#0B0B10] border border-white/15 focus:border-[#CCFF00] text-xs font-black text-[#CCFF00] outline-none"
                      />
                    </div>
                    <input
                      type="text"
                      value={setupTicketPerks}
                      onChange={(e) => setSetupTicketPerks(e.target.value)}
                      placeholder="What viewers get (e.g. Live 45-min gym session + workout plan PDF)"
                      className="w-full h-9 px-3 rounded-xl bg-[#0B0B10] border border-white/15 focus:border-[#CCFF00] text-xs text-white placeholder:text-white/40 outline-none"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-white/10 bg-[#08080B] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsStreamSetupModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const res = validateStreamSetup({
                      primaryCategoryId: setupPrimaryCategory,
                      subTagIds: setupSubTags,
                      format: setupFormat,
                    });
                    if (!res.valid) {
                      showToast(res.errors[0], 'error');
                      return;
                    }
                    const priceNum = setupPaidEntryEnabled
                      ? Math.max(10, Math.round(Number(setupTicketPriceZAR) || 95))
                      : 0;
                    const primaryCat = getPrimaryCategoryById(setupPrimaryCategory);
                    const catLabel = (primaryCat?.label || 'Education') as StreamerFilterTab;
                    const createdShow: StreamerShowItem = {
                      id: `custom-show-${Date.now()}`,
                      title:
                        setupStreamTitle.trim() ||
                        `${primaryCat?.label || 'Live'} ${setupFormat} Session`,
                      eyebrow: `${primaryCat?.label || 'Live'} · ${setupFormat}`,
                      formats: Array.from(
                        new Set<StreamerFilterTab>([
                          'Live Now',
                          ...(setupFormat === 'CLASS' ? (['Classes'] as StreamerFilterTab[]) : []),
                          ...(STREAMER_FILTER_TABS.includes(catLabel) ? [catLabel] : []),
                        ])
                      ),
                      primaryCategory: setupPrimaryCategory,
                      subTags: setupSubTags,
                      streamFormat: setupFormat,
                      creatorName: currentUser.name || 'Blaka Creator',
                      creatorHandle: (currentUser.handle || 'blaka_host').replace(/^@/, ''),
                      creatorAvatar: currentUser.avatar || DEFAULT_AVATAR,
                      verified: true,
                      duration: setupFormat === 'CLASS' ? 'CLASS · LIVE' : 'LIVE',
                      isLive: true,
                      imageUrl: DEFAULT_PRODUCT_IMAGE,
                      viewers: 1,
                      tipsRaisedZAR: 0,
                      ticketPriceZAR: priceNum,
                      ticketPerks: setupPaidEntryEnabled ? setupTicketPerks.trim() : undefined,
                      description:
                        setupTicketPerks.trim() ||
                        'Live interactive session hosted on Blaka Streamers.',
                    };
                    setCustomStreamerShows((prev) => [createdShow, ...prev]);
                    try {
                      sessionStorage.setItem(
                        'blaka_pending_stream_setup',
                        JSON.stringify({
                          title: createdShow.title,
                          primaryCategoryId: setupPrimaryCategory,
                          subTagIds: setupSubTags,
                          format: setupFormat,
                          ticketPriceZAR: priceNum,
                          ticketPerks: createdShow.ticketPerks,
                        })
                      );
                    } catch {}
                    setIsStreamSetupModalOpen(false);
                    setActiveStreamerShow(createdShow);
                    showToast(
                      priceNum > 0
                        ? `Live Paid ${setupFormat} published (${formatZAR(priceNum)} entry ticket)!`
                        : `Live ${setupFormat} published on Streamers!`,
                      'live_tv'
                    );
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#8941FF] hover:bg-[#9D5EFF] text-white text-xs font-black cursor-pointer"
                >
                  Publish to Streamers
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = validateStreamSetup({
                      primaryCategoryId: setupPrimaryCategory,
                      subTagIds: setupSubTags,
                      format: setupFormat,
                    });
                    if (!res.valid) {
                      showToast(res.errors[0], 'error');
                      return;
                    }
                    const priceNum = setupPaidEntryEnabled
                      ? Math.max(10, Math.round(Number(setupTicketPriceZAR) || 95))
                      : 0;
                    try {
                      sessionStorage.setItem(
                        'blaka_pending_stream_setup',
                        JSON.stringify({
                          title: setupStreamTitle.trim(),
                          primaryCategoryId: setupPrimaryCategory,
                          subTagIds: setupSubTags,
                          format: setupFormat,
                          ticketPriceZAR: priceNum,
                          ticketPerks: setupPaidEntryEnabled ? setupTicketPerks.trim() : '',
                        })
                      );
                    } catch {}
                    setIsStreamSetupModalOpen(false);
                    showToast(
                      `${setupFormat} setup saved${priceNum > 0 ? ` (${formatZAR(priceNum)} paid entry)` : ''} — opening Live Studio!`,
                      'live_tv'
                    );
                    onNavigate('seller-live');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#CCFF00] hover:bg-white text-[#000000] text-xs font-black cursor-pointer"
                >
                  Continue to Live Studio →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Proper Multi-Channel Share Modal */}
      <ShareModal
        payload={sharePayload}
        onClose={() => setSharePayload(null)}
        showToast={showToast}
      />
    </div>
  );
}
