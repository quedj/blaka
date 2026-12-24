import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bell,
  BellOff,
  Camera,
  Car,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  Eye,
  Gavel,
  Gem,
  Heart,
  Lock,
  MessageCircle,
  Palette,
  Plus,
  Radio,
  Search,
  Send,
  Share2,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Video,
  X,
} from 'lucide-react';
import { LiveStream } from '../types';
import AndroidSellerProfile, { SellerProfileData } from './AndroidSellerProfile';
import AndroidFlashDropCreator, { NewFlashDropPayload } from './AndroidFlashDropCreator';

export interface CheckoutRouteItem {
  id: string;
  title: string;
  price: number;
  sellerName: string;
  sellerHandle?: string;
  imageUrl: string;
  isDigital?: boolean;
}

interface AndroidHomeFeedProps {
  streams: LiveStream[];
  isSeller?: boolean;
  onSelectStream?: (stream: LiveStream) => void;
  onOpenWelcome?: () => void;
  onOpenProfile?: () => void;
  onOpenScanner?: () => void;
  onOpenTimedAuctions?: () => void;
  onApplySeller?: () => void;
  onDirectCheckout?: (item: CheckoutRouteItem) => void;
  openCreateFlashDropSignal?: number;
  userAvatar?: string;
  userName?: string;
  showToast: (msg: string, icon?: string) => void;
}

type BlakaCategoryId =
  | 'all'
  | 'market_live'
  | 'tech'
  | 'vault'
  | 'spark'
  | 'motors'
  | 'clearout';

type SortOption = 'trending' | 'price_asc' | 'price_desc' | 'ending_soon';
type PriceBand = 'any' | 'under_3k' | '3k_10k' | 'over_10k';
type ShowTypeFilter = 'all' | 'live' | 'flash';

interface BlakaCategorySpec {
  id: Exclude<BlakaCategoryId, 'all'>;
  name: string;
  tagline: string;
  subcategories: string[];
}

type FlashDropStatus =
  | 'live'
  | 'awaiting_approval'
  | 'approved_sold'
  | 'declined_reversed'
  | 'switched_to_live';

interface DropProduct {
  id: string;
  title: string;
  sellerName: string;
  sellerHandle: string;
  sellerAvatar: string;
  sellerLocation: string;
  sellerFollowers: string;
  macroCategory: Exclude<BlakaCategoryId, 'all'>;
  subcategory: string;
  priceZAR: number;
  originalPriceZAR: number;
  discountPercent?: number;
  rating: number;
  soldCount: number;
  interestCount: number;
  gallery: string[];
  description: string;
  isFlashDrop: boolean;
  endsAtMs: number;
  status: FlashDropStatus;
  highestBidder?: string;
  lockedBids: Array<{ id: string; bidder: string; amountZAR: number; time: string }>;
  qaMessages: Array<{ id: string; sender: string; text: string; isSeller?: boolean }>;
  testimonials: Array<{ user: string; rating: number; comment: string }>;
}

interface MockChannel {
  id: string;
  creatorName: string;
  handle: string;
  avatar: string;
  location: string;
  bio: string;
  followersLabel: string;
  likesCount: number;
  coverImage: string;
  title: string;
  viewers: number;
  isLive: boolean;
  macroCategory: Exclude<BlakaCategoryId, 'all'>;
  subcategory: string;
  onShowProductId: string;
  catalogProductIds: string[];
  preservedGalleryImages?: string[];
  initialChat: Array<{
    id: string;
    user: string;
    avatar: string;
    badge?: string;
    text: string;
    isBid?: boolean;
  }>;
}

interface SellerAlert {
  id: string;
  title: string;
  body: string;
  time: string;
  productId: string;
  read: boolean;
}

const BLAKA_CATEGORIES: BlakaCategorySpec[] = [
  {
    id: 'market_live',
    name: 'The Market',
    tagline: 'Fashion, Sneakers & Stalls',
    subcategories: [
      'Sneakers & Shoes',
      "Women's",
      "Men's",
      'Bags & Accessories',
      'Vintage & Thrift',
      'Wholesale Lots',
    ],
  },
  {
    id: 'tech',
    name: 'Tech',
    tagline: 'Laptops, Cameras, Drones & Audio',
    subcategories: [
      'Phones & Tablets',
      'Audio & Desk',
      'Cameras & Drones',
      'Computers & Laptops',
      'Gaming',
    ],
  },
  {
    id: 'vault',
    name: 'Collectibles',
    tagline: 'Grails, Antiquities & Legends',
    subcategories: [
      'Timepieces & Luxury',
      'Trading Cards',
      'Memorabilia & Vinyl',
      'Fine Art',
      'Vintage Toys',
      'Comics',
    ],
  },
  {
    id: 'spark',
    name: 'Creatives',
    tagline: 'Artists, 3D Drops & Raw Talent',
    subcategories: [
      'Original Commissions',
      'Ceramics & Sculptures',
      'Modern Drop Culture',
      '3D Prototypes',
      'Indie Toy Design',
    ],
  },
  {
    id: 'motors',
    name: 'Motors',
    tagline: 'Cars, Boats & Motorcycles',
    subcategories: ['Cars', 'Motorcycles', 'Parts & Accessories', 'Boats & Marine'],
  },
  {
    id: 'clearout',
    name: 'Clearout',
    tagline: 'Deadstock, Upcycling & Pallets',
    subcategories: [
      'Deadstock & Surplus',
      'Bulk & Mystery Lots',
      'Textile Upcycling',
      'The Salvage Yard',
    ],
  },
];

const CATEGORY_MAP: Record<Exclude<BlakaCategoryId, 'all'>, BlakaCategorySpec> =
  BLAKA_CATEGORIES.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<Exclude<BlakaCategoryId, 'all'>, BlakaCategorySpec>
  );

function renderCategoryIcon(id: BlakaCategoryId, className = 'w-3.5 h-3.5') {
  switch (id) {
    case 'all':
      return <Sparkles className={className} />;
    case 'market_live':
      return <ShoppingBag className={className} />;
    case 'tech':
      return <Cpu className={className} />;
    case 'vault':
      return <Gem className={className} />;
    case 'spark':
      return <Palette className={className} />;
    case 'motors':
      return <Car className={className} />;
    case 'clearout':
      return <Tag className={className} />;
  }
}

const FALLBACK_COVERS = [
  '/assets/android-welcome/slide-1-studio.jpg',
  '/assets/android-welcome/slide-3-creator.jpg',
  '/assets/android-welcome/slide-2-shop.jpg',
];

function createInitialProducts(nowMs: number): DropProduct[] {
  return [
    {
      id: 'prod-jordan',
      title: 'Air Jordan 1 Retro High OG "Chicago" — UK 9 Deadstock',
      sellerName: 'Lwazi Kicks Studio',
      sellerHandle: '@lwazi_cpt',
      sellerAvatar:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
      sellerLocation: 'Cape Town, ZA',
      sellerFollowers: '54.6K',
      macroCategory: 'market_live',
      subcategory: 'Sneakers & Shoes',
      priceZAR: 4850,
      originalPriceZAR: 6100,
      discountPercent: 20,
      rating: 4.9,
      soldCount: 149,
      interestCount: 84,
      isFlashDrop: true,
      endsAtMs: nowMs + (4 * 3600 + 54 * 60 + 20) * 1000,
      status: 'live',
      highestBidder: '@tshepo_99',
      lockedBids: [
        { id: 'b1', bidder: '@kabo_jhb', amountZAR: 4600, time: '14m ago' },
        { id: 'b2', bidder: '@tshepo_99', amountZAR: 4850, time: '3m ago' },
      ],
      qaMessages: [
        { id: 'q1', sender: '@masego_cpt', text: 'Original receipt included inside the box?' },
        {
          id: 'q2',
          sender: '@lwazi_cpt',
          text: 'Yes! Original receipt + extra white laces included.',
          isSeller: true,
        },
      ],
      gallery: [
        'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=800&auto=format&fit=crop&q=80',
        '/assets/android-welcome/slide-1-studio.jpg',
        'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?w=800&auto=format&fit=crop&q=80',
      ],
      description:
        'Verified deadstock pair inspected with original box, extra laces, and UV stitch check. Bids are locked until show close — once the seller approves the highest bidder, checkout opens via Blaka Escrow & PUDO.',
      testimonials: [
        {
          user: '@kabo_jhb',
          rating: 5,
          comment: 'Arrived in 24h via PUDO — box spotless and 100% legit.',
        },
      ],
    },
    {
      id: 'prod-keyboard',
      title: 'Custom Aluminium Mechanical Keyboard + Studio Mic Kit',
      sellerName: 'Lerato Desk Studio',
      sellerHandle: '@lerato_tech',
      sellerAvatar:
        'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=200&auto=format&fit=crop&q=80',
      sellerLocation: 'Johannesburg, ZA',
      sellerFollowers: '82.1K',
      macroCategory: 'tech',
      subcategory: 'Audio & Desk',
      priceZAR: 3200,
      originalPriceZAR: 4250,
      discountPercent: 25,
      rating: 4.8,
      soldCount: 214,
      interestCount: 112,
      isFlashDrop: true,
      endsAtMs: nowMs + (11 * 3600 + 22 * 60 + 10) * 1000,
      status: 'live',
      highestBidder: '@alex_pta',
      lockedBids: [{ id: 'bk1', bidder: '@alex_pta', amountZAR: 3200, time: '8m ago' }],
      qaMessages: [
        { id: 'qk1', sender: '@anita_sa', text: 'Does it work with Mac & Windows via Bluetooth?' },
        {
          id: 'qk2',
          sender: '@lerato_tech',
          text: 'Yes — tri-mode USB-C, 2.4GHz dongle, and Bluetooth 5.3!',
          isSeller: true,
        },
      ],
      gallery: [
        'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&auto=format&fit=crop&q=80',
        '/assets/android-welcome/slide-3-creator.jpg',
        'https://images.unsplash.com/photo-1595225476474-87563907a212?w=800&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&auto=format&fit=crop&q=80',
      ],
      description:
        'Hot-swappable CNC 75% mechanical board paired with a broadcast USB-C/XLR condenser mic. Place a bid during the 24h window or watch live.',
      testimonials: [
        { user: '@alex_pta', rating: 5, comment: 'Thocky switches right out of the box, packed safely.' },
      ],
    },
    {
      id: 'prod-watch',
      title: '1988 Seiko Automatic Chronograph — Full Box & Papers',
      sellerName: 'Thabo Vault SA',
      sellerHandle: '@thabo_vault',
      sellerAvatar:
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80',
      sellerLocation: 'Sandton, ZA',
      sellerFollowers: '31.4K',
      macroCategory: 'vault',
      subcategory: 'Timepieces & Luxury',
      priceZAR: 6400,
      originalPriceZAR: 7900,
      discountPercent: 19,
      rating: 5.0,
      soldCount: 86,
      interestCount: 63,
      isFlashDrop: true,
      endsAtMs: nowMs + (18 * 3600 + 15 * 60) * 1000,
      status: 'live',
      highestBidder: '@rory_cpt',
      lockedBids: [{ id: 'bw1', bidder: '@rory_cpt', amountZAR: 6400, time: '22m ago' }],
      qaMessages: [{ id: 'qw1', sender: '@bonga_dbn', text: 'When was the movement last serviced?' }],
      gallery: [
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=800&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1509048191080-d2984bad6ae5?w=800&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1547996160-81dfa63595aa?w=800&auto=format&fit=crop&q=80',
      ],
      description:
        'Serviced Japanese automatic chronograph showing crisp original dial patina and signed steel bracelet. Serial verified with Blaka Collector Escrow guarantee.',
      testimonials: [
        { user: '@rory_cpt', rating: 5, comment: 'Running within +3s/day, genuine collector grade.' },
      ],
    },
    {
      id: 'prod-canvas',
      title: 'Original Acrylic on Linen 90×120cm — Signed 1-of-1',
      sellerName: 'Zanele Art Co.',
      sellerHandle: '@zanele_art',
      sellerAvatar:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
      sellerLocation: 'Soweto, ZA',
      sellerFollowers: '19.8K',
      macroCategory: 'spark',
      subcategory: 'Original Commissions',
      priceZAR: 5200,
      originalPriceZAR: 6500,
      discountPercent: 20,
      rating: 4.9,
      soldCount: 64,
      interestCount: 47,
      isFlashDrop: true,
      endsAtMs: nowMs + (6 * 3600 + 40 * 60) * 1000,
      status: 'live',
      highestBidder: '@neo_sandton',
      lockedBids: [{ id: 'bc1', bidder: '@neo_sandton', amountZAR: 5200, time: '11m ago' }],
      qaMessages: [],
      gallery: [
        'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=800&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800&auto=format&fit=crop&q=80',
        '/assets/android-welcome/slide-2-shop.jpg',
      ],
      description:
        'Hand-painted live from our Soweto studio with heavy impasto brushwork, certificate of authenticity, and museum-grade crate courier delivery.',
      testimonials: [
        {
          user: '@neo_sandton',
          rating: 5,
          comment: 'Even richer texture in person — centrepiece of our lounge.',
        },
      ],
    },
    {
      id: 'prod-bbs',
      title: 'OEM BBS Basketweave 15" Alloy Set (Refurbished E30)',
      sellerName: 'Mzanzi Classics',
      sellerHandle: '@mzanzi_car',
      sellerAvatar:
        'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&auto=format&fit=crop&q=80',
      sellerLocation: 'Pretoria, ZA',
      sellerFollowers: '41.2K',
      macroCategory: 'motors',
      subcategory: 'Cars',
      priceZAR: 18500,
      originalPriceZAR: 22000,
      discountPercent: 16,
      rating: 4.9,
      soldCount: 38,
      interestCount: 95,
      isFlashDrop: true,
      endsAtMs: nowMs + (22 * 3600 + 5 * 60) * 1000,
      status: 'live',
      highestBidder: '@siya_jhb',
      lockedBids: [{ id: 'bm1', bidder: '@siya_jhb', amountZAR: 18500, time: '1h ago' }],
      qaMessages: [],
      gallery: [
        'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=800&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&auto=format&fit=crop&q=80',
        '/assets/android-welcome/slide-1-studio.jpg',
      ],
      description:
        'Factory BMW E30 325iS 4x100 basketweave set, freshly diamond-cut with all four metal waffle center caps. Zero cracks or welds.',
      testimonials: [{ user: '@siya_jhb', rating: 5, comment: 'True Gusheshe heritage, zero buckles!' }],
    },
    {
      id: 'prod-surplus',
      title: '10-Piece Sealed Streetwear Hoodie Surplus Bale (Grade-A)',
      sellerName: 'Sandton Deadstock',
      sellerHandle: '@sandton_lot',
      sellerAvatar:
        'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80',
      sellerLocation: 'Johannesburg, ZA',
      sellerFollowers: '27.5K',
      macroCategory: 'clearout',
      subcategory: 'Deadstock & Surplus',
      priceZAR: 2950,
      originalPriceZAR: 4900,
      discountPercent: 40,
      rating: 4.8,
      soldCount: 312,
      interestCount: 138,
      isFlashDrop: true,
      endsAtMs: nowMs + (9 * 3600 + 18 * 60) * 1000,
      status: 'live',
      highestBidder: '@nomsa_shop',
      lockedBids: [{ id: 'bs1', bidder: '@nomsa_shop', amountZAR: 2950, time: '19m ago' }],
      qaMessages: [],
      gallery: [
        'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1542272604-787c3835535d?w=800&auto=format&fit=crop&q=80',
        '/assets/android-welcome/slide-2-shop.jpg',
        '/assets/android-welcome/slide-1-studio.jpg',
      ],
      description:
        'Unopened retail liquidation bundle of 10 heavyweight 420gsm cotton hoodies (sizes S–XL). Ideal for local resellers and market stalls.',
      testimonials: [
        { user: '@nomsa_shop', rating: 5, comment: 'Sold all 10 in one weekend at Rosebank Market!' },
      ],
    },
    {
      id: 'prod-iphone',
      title: 'iPhone 15 Pro 256GB Natural Titanium (98% Battery)',
      sellerName: 'Lerato Desk Studio',
      sellerHandle: '@lerato_tech',
      sellerAvatar:
        'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=200&auto=format&fit=crop&q=80',
      sellerLocation: 'Johannesburg, ZA',
      sellerFollowers: '82.1K',
      macroCategory: 'tech',
      subcategory: 'Phones & Tablets',
      priceZAR: 14500,
      originalPriceZAR: 18999,
      discountPercent: 24,
      rating: 4.9,
      soldCount: 194,
      interestCount: 156,
      isFlashDrop: true,
      endsAtMs: nowMs + (15 * 3600 + 30 * 60) * 1000,
      status: 'live',
      highestBidder: '@mpho_soweto',
      lockedBids: [{ id: 'bi1', bidder: '@mpho_soweto', amountZAR: 14500, time: '5m ago' }],
      qaMessages: [],
      gallery: [
        'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800&auto=format&fit=crop&q=80',
        '/assets/android-welcome/slide-3-creator.jpg',
      ],
      description:
        'ICASA-approved South African unit, clean IMEI verified, 98% battery health, zero scratches, includes braided USB-C cable and Blaka Escrow protection.',
      testimonials: [
        { user: '@mpho_soweto', rating: 5, comment: 'Battery health matched 100%, fast Courier Guy delivery.' },
      ],
    },
    {
      id: 'prod-vinyl',
      title: 'Hugh Masekela — Original 1974 Vinyl LP (Near Mint)',
      sellerName: 'Thabo Vault SA',
      sellerHandle: '@thabo_vault',
      sellerAvatar:
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80',
      sellerLocation: 'Sandton, ZA',
      sellerFollowers: '31.4K',
      macroCategory: 'vault',
      subcategory: 'Memorabilia & Vinyl',
      priceZAR: 1950,
      originalPriceZAR: 2600,
      discountPercent: 25,
      rating: 5.0,
      soldCount: 91,
      interestCount: 52,
      isFlashDrop: true,
      endsAtMs: nowMs + (7 * 3600 + 45 * 60) * 1000,
      status: 'live',
      highestBidder: '@sbu_kzn',
      lockedBids: [{ id: 'bv1', bidder: '@sbu_kzn', amountZAR: 1950, time: '31m ago' }],
      qaMessages: [],
      gallery: [
        'https://images.unsplash.com/photo-1603048588665-791ca8aea617?w=800&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1613771404784-3a5686aa2be3?w=800&auto=format&fit=crop&q=80',
      ],
      description:
        'Ultrasonically cleaned first pressing. Ships in anti-static poly inner sleeve and reinforced cardboard record mailer.',
      testimonials: [{ user: '@sbu_kzn', rating: 5, comment: 'Zero surface noise, museum-quality sleeve!' }],
    },
    {
      id: 'prod-jacket',
      title: '1994 Carhartt Detroit Canvas Jacket — Vintage Fade (L)',
      sellerName: 'Lwazi Kicks Studio',
      sellerHandle: '@lwazi_cpt',
      sellerAvatar:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
      sellerLocation: 'Cape Town, ZA',
      sellerFollowers: '54.6K',
      macroCategory: 'market_live',
      subcategory: 'Vintage & Thrift',
      priceZAR: 2650,
      originalPriceZAR: 3400,
      discountPercent: 22,
      rating: 4.9,
      soldCount: 53,
      interestCount: 74,
      isFlashDrop: true,
      endsAtMs: nowMs + (14 * 3600 + 10 * 60) * 1000,
      status: 'live',
      highestBidder: '@vusi_pta',
      lockedBids: [{ id: 'bj1', bidder: '@vusi_pta', amountZAR: 2650, time: '25m ago' }],
      qaMessages: [],
      gallery: [
        'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format&fit=crop&q=80',
        '/assets/android-welcome/slide-1-studio.jpg',
      ],
      description:
        'Authentic 90s blanket-lined workwear jacket sourced in Cape Town. Zero tears, brass zipper smooth.',
      testimonials: [],
    },
  ];
}

const INITIAL_CHANNELS: MockChannel[] = [
  {
    id: 'ch-lwazi',
    creatorName: 'Lwazi Kicks Studio',
    handle: '@lwazi_cpt',
    avatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
    location: 'Cape Town, ZA',
    bio: 'Authenticated deadstock sneakers, limited streetwear, and verified UK 6–12 drops shipped nationwide via PUDO & Courier Guy.',
    followersLabel: '54.6K',
    likesCount: 1696,
    coverImage: '/assets/android-welcome/slide-1-studio.jpg',
    title: 'Jozi & Cape Town Grail Sneakers Drop — Live Authentication',
    viewers: 1696,
    isLive: true,
    macroCategory: 'market_live',
    subcategory: 'Sneakers & Shoes',
    onShowProductId: 'prod-jordan',
    catalogProductIds: ['prod-jordan', 'prod-jacket', 'prod-surplus'],
    initialChat: [
      {
        id: 'm1',
        user: '@kabo_jhb',
        avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&auto=format&fit=crop&q=70',
        text: 'Box & heel stitching look super crisp under the light!',
      },
      {
        id: 'm2',
        user: '@tshepo_99',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=70',
        badge: 'Top Bidder',
        text: 'Placed a bid of R 4,850 ⚡ Ready for PUDO dispatch!',
        isBid: true,
      },
      {
        id: 'm3',
        user: '@masego_cpt',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=70',
        text: 'Liked the Jacket next in queue — bring it on show!',
      },
    ],
  },
  {
    id: 'ch-lerato',
    creatorName: 'Lerato Desk Studio',
    handle: '@lerato_tech',
    avatar:
      'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=200&auto=format&fit=crop&q=80',
    location: 'Johannesburg, ZA',
    bio: 'Creator desk builds, verified Apple devices, cameras & audio hardware tested live on stream before every bid.',
    followersLabel: '82.1K',
    likesCount: 8541,
    coverImage: '/assets/android-welcome/slide-3-creator.jpg',
    title: 'Late-Night Creator Tech, Audio & Flagship Phone Clearout',
    viewers: 8541,
    isLive: true,
    macroCategory: 'tech',
    subcategory: 'Audio & Desk',
    onShowProductId: 'prod-keyboard',
    catalogProductIds: ['prod-keyboard', 'prod-iphone'],
    initialChat: [
      {
        id: 'l1',
        user: '@anita_sa',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=70',
        text: 'Is that keyboard wireless Bluetooth + USB-C too?',
      },
      {
        id: 'l2',
        user: '@alex_pta',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&auto=format&fit=crop&q=70',
        badge: 'No.1 Buyer',
        text: 'Sound test was insane — locked my bid at R 3,200!',
        isBid: true,
      },
    ],
  },
  {
    id: 'ch-thabo',
    creatorName: 'Thabo Vault SA',
    handle: '@thabo_vault',
    avatar:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80',
    location: 'Sandton, ZA',
    bio: 'Vintage automatic timepieces, PSA graded slabs, and rare South African jazz vinyl pressings.',
    followersLabel: '31.4K',
    likesCount: 1248,
    coverImage:
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&auto=format&fit=crop&q=80',
    title: 'Vintage Watches, Graded Slabs & Rare SA Vinyl Pressings',
    viewers: 1248,
    isLive: true,
    macroCategory: 'vault',
    subcategory: 'Timepieces & Luxury',
    onShowProductId: 'prod-watch',
    catalogProductIds: ['prod-watch', 'prod-vinyl'],
    initialChat: [
      {
        id: 't1',
        user: '@rory_cpt',
        avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=100&auto=format&fit=crop&q=70',
        badge: 'Top Bidder',
        text: 'Original steel bracelet and papers — R 6,400 bid in!',
        isBid: true,
      },
    ],
  },
  {
    id: 'ch-zanele',
    creatorName: 'Zanele Art Co.',
    handle: '@zanele_art',
    avatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
    location: 'Soweto, ZA',
    bio: 'Original contemporary South African canvases, ceramics, and studio commissions painted live.',
    followersLabel: '19.8K',
    likesCount: 479,
    coverImage:
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=700&auto=format&fit=crop&q=80',
    title: 'Live Canvas Painting — 1-of-1 Soweto Studio Drop',
    viewers: 479,
    isLive: true,
    macroCategory: 'spark',
    subcategory: 'Original Commissions',
    onShowProductId: 'prod-canvas',
    catalogProductIds: ['prod-canvas', 'prod-vinyl'],
    initialChat: [
      {
        id: 'z1',
        user: '@neo_sandton',
        avatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=100&auto=format&fit=crop&q=70',
        badge: 'Collector',
        text: 'Bid R 5,200 — framing this immediately!',
        isBid: true,
      },
    ],
  },
  {
    id: 'ch-motors-e30',
    creatorName: 'Mzanzi Classics',
    handle: '@mzanzi_car',
    avatar:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&auto=format&fit=crop&q=80',
    location: 'Pretoria, ZA',
    bio: 'Classic SA BMW E30s, OEM alloys, motorcycle builds, and authenticated performance parts.',
    followersLabel: '41.2K',
    likesCount: 1120,
    coverImage:
      'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=700&auto=format&fit=crop&q=80',
    title: 'Classic BMW E30 Walkaround & OEM BBS Wheels Drop',
    viewers: 1120,
    isLive: true,
    macroCategory: 'motors',
    subcategory: 'Cars',
    onShowProductId: 'prod-bbs',
    catalogProductIds: ['prod-bbs', 'prod-watch'],
    initialChat: [
      {
        id: 'mo1',
        user: '@siya_jhb',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=70',
        badge: 'Top Bidder',
        text: 'Pure Gusheshe heritage — R 18,500 bid locked!',
        isBid: true,
      },
    ],
  },
  {
    id: 'ch-clearout-pallet',
    creatorName: 'Sandton Deadstock',
    handle: '@sandton_lot',
    avatar:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80',
    location: 'Johannesburg, ZA',
    bio: 'Grade-A retail surplus bales, deadstock sneakers, and sustainable rescue pallets for SA resellers.',
    followersLabel: '27.5K',
    likesCount: 688,
    coverImage:
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=700&auto=format&fit=crop&q=80',
    title: 'R1 Start Retail Surplus & Sealed Streetwear Bales',
    viewers: 688,
    isLive: true,
    macroCategory: 'clearout',
    subcategory: 'Deadstock & Surplus',
    onShowProductId: 'prod-surplus',
    catalogProductIds: ['prod-surplus', 'prod-jordan'],
    initialChat: [
      {
        id: 'co1',
        user: '@nomsa_shop',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=70',
        badge: 'Reseller',
        text: 'Best margins on Blaka — grabbed 2 bales already!',
      },
    ],
  },
];

function formatCompact(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
}

function formatRemaining(msLeft: number): { h: string; m: string; s: string; label: string } {
  const totalSec = Math.max(0, Math.floor(msLeft / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const hStr = String(h).padStart(2, '0');
  const mStr = String(m).padStart(2, '0');
  const sStr = String(s).padStart(2, '0');
  return { h: hStr, m: mStr, s: sStr, label: `${hStr}h ${mStr}m ${sStr}s` };
}

export default function AndroidHomeFeed({
  isSeller = false,
  onOpenWelcome,
  onOpenProfile,
  onOpenScanner,
  onDirectCheckout,
  openCreateFlashDropSignal = 0,
  userAvatar,
  userName,
  showToast,
}: AndroidHomeFeedProps) {
  const [selectedCategory, setSelectedCategory] = useState<BlakaCategoryId>('all');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Filter & Sort Sheet State
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('trending');
  const [priceBand, setPriceBand] = useState<PriceBand>('any');
  const [showTypeFilter, setShowTypeFilter] = useState<ShowTypeFilter>('all');

  const activeFiltersCount =
    (sortBy !== 'trending' ? 1 : 0) +
    (priceBand !== 'any' ? 1 : 0) +
    (showTypeFilter !== 'all' ? 1 : 0);

  // Dynamic products & channels
  const [products, setProducts] = useState<DropProduct[]>(() => createInitialProducts(Date.now()));
  const [channels, setChannels] = useState<MockChannel[]>(INITIAL_CHANNELS);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // User interactions (Following sellers list!)
  const [likedItemIds, setLikedItemIds] = useState<Set<string>>(() => new Set(['prod-jordan']));
  const [followedHandles, setFollowedHandles] = useState<Set<string>>(
    () => new Set(['@lwazi_cpt', '@lerato_tech', '@thabo_vault', '@zanele_art'])
  );

  // Seller Notifications + Quiet Mode
  const [quietMode, setQuietMode] = useState(false);
  const [alertsDrawerOpen, setAlertsDrawerOpen] = useState(false);
  const [sellerAlerts, setSellerAlerts] = useState<SellerAlert[]>([
    {
      id: 'al-1',
      title: 'New Highest Bidder on Air Jordan 1',
      body: '@tshepo_99 locked a bid of R 4,850 (cannot be reversed).',
      time: '3m ago',
      productId: 'prod-jordan',
      read: false,
    },
    {
      id: 'al-2',
      title: 'High Interest on Hoodie Surplus Bale',
      body: '138 shoppers liked your item in queue — bring it On Show.',
      time: '12m ago',
      productId: 'prod-surplus',
      read: false,
    },
  ]);

  // Layered Overlays (with proper step-by-step Back navigation!)
  const [liveFeedOpen, setLiveFeedOpen] = useState(false);
  const [activeRoomIndex, setActiveRoomIndex] = useState(0);
  const liveScrollRef = useRef<HTMLDivElement | null>(null);

  const [detailContext, setDetailContext] = useState<{
    productId: string;
    source: 'flash_drop' | 'live_on_show' | 'live_queue';
    channelId?: string;
    returnToSellerHandle?: string;
  } | null>(null);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [bidAmountDraft, setBidAmountDraft] = useState('');
  const [bidErrorMsg, setBidErrorMsg] = useState<string | null>(null);
  const [qaDraft, setQaDraft] = useState('');

  const [selectedSellerHandle, setSelectedSellerHandle] = useState<string | null>(null);
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);

  const [chatByChannel, setChatByChannel] = useState<Record<string, MockChannel['initialChat']>>(
    {}
  );
  const [commentDraft, setCommentDraft] = useState('');

  // Open Flash Drop Creator ONLY if user is a verified seller
  useEffect(() => {
    if (openCreateFlashDropSignal > 0 && isSeller) {
      setIsCreatorOpen(true);
    }
  }, [openCreateFlashDropSignal, isSeller]);

  // Register Android back-button overlay popper so hardware Back returns to exact previous screen!
  const handleOverlayBack = useCallback((): boolean => {
    if (isCreatorOpen) {
      setIsCreatorOpen(false);
      return true;
    }
    if (alertsDrawerOpen) {
      setAlertsDrawerOpen(false);
      return true;
    }
    if (filterSheetOpen) {
      setFilterSheetOpen(false);
      return true;
    }
    if (selectedSellerHandle) {
      setSelectedSellerHandle(null);
      return true;
    }
    if (detailContext) {
      const prevSeller = detailContext.returnToSellerHandle;
      setDetailContext(null);
      if (prevSeller) setSelectedSellerHandle(prevSeller);
      return true;
    }
    if (liveFeedOpen) {
      setLiveFeedOpen(false);
      return true;
    }
    if (selectedCategory !== 'all') {
      setSelectedCategory('all');
      setSelectedSubcategory('All');
      return true;
    }
    return false;
  }, [
    isCreatorOpen,
    alertsDrawerOpen,
    filterSheetOpen,
    selectedSellerHandle,
    detailContext,
    liveFeedOpen,
    selectedCategory,
  ]);

  useEffect(() => {
    (window as any).__blakaHandleAndroidBack = handleOverlayBack;
    return () => {
      if ((window as any).__blakaHandleAndroidBack === handleOverlayBack) {
        delete (window as any).__blakaHandleAndroidBack;
      }
    };
  }, [handleOverlayBack]);

  // 1-second global ticker for all 24h Flash Drop timers + auto-end detection
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      setProducts((prev) => {
        let changed = false;
        const next = prev.map((p) => {
          if (p.isFlashDrop && p.status === 'live' && p.endsAtMs <= current) {
            changed = true;
            return { ...p, status: 'awaiting_approval' as FlashDropStatus };
          }
          return p;
        });
        return changed ? next : prev;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const productById = useMemo(() => {
    const map: Record<string, DropProduct> = {};
    products.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [products]);

  const activeCategorySpec =
    selectedCategory !== 'all' ? CATEGORY_MAP[selectedCategory] : null;

  // Sellers the user is following (displayed ONLY on "All" view, hidden when a category is clicked!)
  const followedChannels = useMemo(
    () => channels.filter((ch) => followedHandles.has(ch.handle)),
    [channels, followedHandles]
  );

  const filteredChannels = useMemo(() => {
    if (showTypeFilter === 'flash') return [];
    const q = searchQuery.trim().toLowerCase();
    return channels.filter((c) => {
      if (selectedCategory !== 'all' && c.macroCategory !== selectedCategory) return false;
      if (
        selectedCategory !== 'all' &&
        selectedSubcategory !== 'All' &&
        c.subcategory !== selectedSubcategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.creatorName.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q) ||
        c.subcategory.toLowerCase().includes(q) ||
        CATEGORY_MAP[c.macroCategory].name.toLowerCase().includes(q)
      );
    });
  }, [channels, searchQuery, selectedCategory, selectedSubcategory, showTypeFilter]);

  const filteredProducts = useMemo(() => {
    if (showTypeFilter === 'live') return [];
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.macroCategory !== selectedCategory) return false;
      if (
        selectedCategory !== 'all' &&
        selectedSubcategory !== 'All' &&
        p.subcategory !== selectedSubcategory
      ) {
        return false;
      }
      if (priceBand === 'under_3k' && p.priceZAR >= 3000) return false;
      if (priceBand === '3k_10k' && (p.priceZAR < 3000 || p.priceZAR > 10000)) return false;
      if (priceBand === 'over_10k' && p.priceZAR <= 10000) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.sellerName.toLowerCase().includes(q) ||
        p.subcategory.toLowerCase().includes(q) ||
        CATEGORY_MAP[p.macroCategory].name.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sortBy === 'price_asc') sorted.sort((a, b) => a.priceZAR - b.priceZAR);
    else if (sortBy === 'price_desc') sorted.sort((a, b) => b.priceZAR - a.priceZAR);
    else if (sortBy === 'ending_soon') sorted.sort((a, b) => a.endsAtMs - b.endsAtMs);
    else sorted.sort((a, b) => b.interestCount - a.interestCount);
    return sorted;
  }, [products, searchQuery, selectedCategory, selectedSubcategory, priceBand, sortBy, showTypeFilter]);

  const pushHistoryMarker = () => {
    try {
      window.history.pushState({ blakaOverlay: Date.now() }, '');
    } catch {
      // ignore
    }
  };

  const handleSelectCategory = (catId: BlakaCategoryId) => {
    if (catId !== 'all' && selectedCategory === 'all') {
      pushHistoryMarker();
    }
    setSelectedCategory(catId);
    setSelectedSubcategory('All');
  };

  const pushSellerHighestBidderAlert = (product: DropProduct, bidder: string, amountZAR: number) => {
    const newAlert: SellerAlert = {
      id: `al-${Date.now()}`,
      title: `Highest Bidder on ${product.title.slice(0, 26)}`,
      body: `${bidder} placed a bid of R ${amountZAR.toLocaleString()} (locked).`,
      time: 'Just now',
      productId: product.id,
      read: quietMode,
    };
    setSellerAlerts((prev) => [newAlert, ...prev]);
    if (isSeller && !quietMode) {
      showToast(
        `Seller Alert: ${bidder} is highest bidder at R ${amountZAR.toLocaleString()}`,
        'notifications_active'
      );
    }
  };

  const toggleLikeItem = (productId: string, title: string) => {
    const alreadyLiked = likedItemIds.has(productId);
    setLikedItemIds((prev) => {
      const next = new Set(prev);
      if (alreadyLiked) next.delete(productId);
      else next.add(productId);
      return next;
    });
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? { ...p, interestCount: Math.max(0, p.interestCount + (alreadyLiked ? -1 : 1)) }
          : p
      )
    );
    showToast(
      alreadyLiked
        ? 'Removed interest like'
        : `Interest sent to seller on "${title.slice(0, 24)}..."`,
      alreadyLiked ? 'favorite_border' : 'favorite'
    );
  };

  const toggleFollow = (handle: string, name: string) => {
    setFollowedHandles((prev) => {
      const next = new Set(prev);
      if (next.has(handle)) {
        next.delete(handle);
        showToast(`Unfollowed ${name}`, 'person_remove');
      } else {
        next.add(handle);
        showToast(`Following ${name}!`, 'check_circle');
      }
      return next;
    });
  };

  const openLiveFeedAtChannel = (channelId: string) => {
    const idx = Math.max(
      0,
      channels.findIndex((c) => c.id === channelId)
    );
    pushHistoryMarker();
    setActiveRoomIndex(idx);
    setLiveFeedOpen(true);
    setSelectedSellerHandle(null);
    window.setTimeout(() => {
      const el = liveScrollRef.current;
      if (el) {
        el.scrollTo({ top: idx * el.clientHeight, behavior: 'auto' });
      }
    }, 30);
  };

  const openSellerProfile = (handle: string) => {
    pushHistoryMarker();
    setDetailContext(null);
    setSelectedSellerHandle(handle);
  };

  const openProductDetail = (
    productId: string,
    source: 'flash_drop' | 'live_on_show' | 'live_queue',
    channelId?: string,
    returnToSellerHandle?: string
  ) => {
    const prod = productById[productId];
    if (!prod) return;
    pushHistoryMarker();
    setDetailContext({ productId, source, channelId, returnToSellerHandle });
    setActiveGalleryIdx(0);
    setDescriptionExpanded(false);
    setBidErrorMsg(null);
    const inc = prod.priceZAR >= 5000 ? 250 : 150;
    setBidAmountDraft(String(prod.priceZAR + inc));
    setQaDraft('');
  };

  // STRICT BID HANDLER: Amount MUST be strictly higher than last bid (product.priceZAR)!
  const handlePlaceBid = (
    product: DropProduct,
    rawAmount?: number,
    channelId?: string
  ) => {
    if (product.status === 'approved_sold') {
      showToast('This item has already been approved and sold.', 'check_circle');
      return;
    }

    const increment = product.priceZAR >= 5000 ? 250 : 150;
    const bidAmount = rawAmount !== undefined ? Math.floor(rawAmount) : product.priceZAR + increment;

    if (!Number.isFinite(bidAmount) || bidAmount <= product.priceZAR) {
      const msg = `Bid must be higher than the last bid (R ${product.priceZAR.toLocaleString()}).`;
      setBidErrorMsg(msg);
      showToast(msg, 'warning');
      return;
    }

    setBidErrorMsg(null);
    const bidderHandle =
      userName && userName !== 'Guest'
        ? `@${userName.toLowerCase().replace(/\s+/g, '_')}`
        : '@you';

    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id
          ? {
              ...p,
              priceZAR: bidAmount,
              highestBidder: bidderHandle,
              status: p.status === 'declined_reversed' ? 'live' : p.status,
              lockedBids: [
                ...p.lockedBids,
                {
                  id: `bid-${Date.now()}`,
                  bidder: bidderHandle,
                  amountZAR: bidAmount,
                  time: 'Just now',
                },
              ],
            }
          : p
      )
    );

    if (channelId) {
      setChatByChannel((prev) => ({
        ...prev,
        [channelId]: [
          ...(prev[channelId] || channels.find((c) => c.id === channelId)?.initialChat || []),
          {
            id: `cb-${Date.now()}`,
            user: bidderHandle,
            avatar:
              userAvatar ||
              'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=70',
            badge: 'Top Bidder',
            text: `Placed bid R ${bidAmount.toLocaleString()} (locked) ⚡`,
            isBid: true,
          },
        ],
      }));
    }

    setBidAmountDraft(String(bidAmount + (bidAmount >= 5000 ? 250 : 150)));
    showToast(`Bid placed at R ${bidAmount.toLocaleString()} — locked and irreversible.`, 'gavel');
    pushSellerHighestBidderAlert(product, bidderHandle, bidAmount);
  };

  const handlePreEndFlashDrop = (product: DropProduct) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id ? { ...p, endsAtMs: Date.now(), status: 'awaiting_approval' } : p
      )
    );
    showToast(
      `Flash Drop ended early! Review ${product.highestBidder || 'top bidder'}'s R ${product.priceZAR.toLocaleString()} bid.`,
      'gavel'
    );
  };

  const handleSellerApproveOffer = (product: DropProduct) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id ? { ...p, status: 'approved_sold', soldCount: p.soldCount + 1 } : p
      )
    );
    showToast(
      `Bid Approved! Routing ${product.highestBidder || 'winner'} to Checkout for R ${product.priceZAR.toLocaleString()}.`,
      'check_circle'
    );
    if (onDirectCheckout) {
      setDetailContext(null);
      setLiveFeedOpen(false);
      onDirectCheckout({
        id: product.id,
        title: product.title,
        price: product.priceZAR,
        sellerName: product.sellerName,
        sellerHandle: product.sellerHandle,
        imageUrl: product.gallery[0] || FALLBACK_COVERS[0],
      });
    }
  };

  const handleSellerDeclineOffer = (product: DropProduct) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id
          ? {
              ...p,
              status: 'declined_reversed',
              highestBidder: undefined,
              lockedBids: [],
            }
          : p
      )
    );
    showToast('Bid declined — locked bid reversed and released to buyer.', 'undo');
  };

  const handleSwitchFlashDropToLive = (product: DropProduct) => {
    const newChannelId = `ch-live-${product.id}`;
    const existing = channels.find((c) => c.id === newChannelId);

    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, status: 'switched_to_live' } : p))
    );

    if (!existing) {
      const newChannel: MockChannel = {
        id: newChannelId,
        creatorName: product.sellerName,
        handle: product.sellerHandle,
        avatar: product.sellerAvatar,
        location: product.sellerLocation,
        bio: 'Live showcase converted directly from a 24h Flash Drop — all uploaded product photos preserved.',
        followersLabel: product.sellerFollowers,
        likesCount: product.interestCount + 120,
        coverImage: product.gallery[0] || FALLBACK_COVERS[0],
        title: `LIVE SHOW: ${product.title}`,
        viewers: Math.max(48, product.interestCount + 32),
        isLive: true,
        macroCategory: product.macroCategory,
        subcategory: product.subcategory,
        onShowProductId: product.id,
        catalogProductIds: [product.id],
        preservedGalleryImages: product.gallery,
        initialChat: [
          {
            id: `sw-${Date.now()}`,
            user: product.sellerHandle,
            avatar: product.sellerAvatar,
            badge: 'Host',
            text: `Switched from Flash Drop to LIVE! All ${product.gallery.length} product photos stay below for close inspection.`,
          },
        ],
      };
      setChannels((prev) => [newChannel, ...prev]);
      setDetailContext(null);
      setActiveRoomIndex(0);
      setLiveFeedOpen(true);
      window.setTimeout(() => {
        liveScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
      }, 40);
    } else {
      setDetailContext(null);
      openLiveFeedAtChannel(newChannelId);
    }
    showToast(
      `Switched to Live Show with all ${product.gallery.length} images preserved!`,
      'videocam'
    );
  };

  const handleCreateFlashDrop = (payload: NewFlashDropPayload) => {
    if (!isSeller) {
      showToast('Only approved sellers can create a Flash Drop.', 'warning');
      return;
    }
    const id = `prod-user-${Date.now()}`;
    const sellerDisplay = userName && userName !== 'Guest' ? userName : 'Your Blaka Shop';
    const sellerHandle =
      userName && userName !== 'Guest'
        ? `@${userName.toLowerCase().replace(/\s+/g, '_')}`
        : '@my_blaka_shop';

    const newProduct: DropProduct = {
      id,
      title: payload.title,
      sellerName: sellerDisplay,
      sellerHandle,
      sellerAvatar:
        userAvatar ||
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
      sellerLocation: 'Johannesburg, ZA',
      sellerFollowers: '1.2K',
      macroCategory: payload.macroCategory,
      subcategory: payload.subcategory,
      priceZAR: payload.startingBidZAR,
      originalPriceZAR: Math.round(payload.startingBidZAR * 1.25),
      discountPercent: 20,
      rating: 5.0,
      soldCount: 0,
      interestCount: 1,
      isFlashDrop: true,
      endsAtMs: Date.now() + payload.durationSeconds * 1000,
      status: 'live',
      lockedBids: [],
      qaMessages: [],
      gallery: payload.gallery,
      description: payload.description,
      testimonials: [],
    };

    setProducts((prev) => [newProduct, ...prev]);
    setSelectedCategory('all');
    showToast('Flash Drop is LIVE! Timer started immediately.', 'bolt');
    openProductDetail(id, 'flash_drop');
  };

  const handleSendQaMessage = (e: React.FormEvent, productId: string) => {
    e.preventDefault();
    if (!qaDraft.trim()) return;
    const sender =
      userName && userName !== 'Guest'
        ? `@${userName.toLowerCase().replace(/\s+/g, '_')}`
        : '@you';
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
              ...p,
              qaMessages: [
                ...p.qaMessages,
                { id: `qa-${Date.now()}`, sender, text: qaDraft.trim() },
              ],
            }
          : p
      )
    );
    setQaDraft('');
    showToast('Question sent to seller', 'chat');
  };

  const handleSendLiveComment = (e: React.FormEvent, channelId: string) => {
    e.preventDefault();
    if (!commentDraft.trim()) return;
    const msg = {
      id: `c-${Date.now()}`,
      user: '@you',
      avatar:
        userAvatar ||
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=70',
      text: commentDraft.trim(),
    };
    setChatByChannel((prev) => ({
      ...prev,
      [channelId]: [
        ...(prev[channelId] || channels.find((c) => c.id === channelId)?.initialChat || []),
        msg,
      ],
    }));
    setCommentDraft('');
  };

  const activeSellerProfile: SellerProfileData | null = useMemo(() => {
    if (!selectedSellerHandle) return null;
    const matchingChannel = channels.find((c) => c.handle === selectedSellerHandle);
    const sellerProducts = products.filter((p) => p.sellerHandle === selectedSellerHandle);
    const firstProd = sellerProducts[0];

    const name = matchingChannel?.creatorName || firstProd?.sellerName || selectedSellerHandle;
    const avatar =
      matchingChannel?.avatar ||
      firstProd?.sellerAvatar ||
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80';

    return {
      name,
      handle: selectedSellerHandle,
      avatar,
      location: matchingChannel?.location || firstProd?.sellerLocation || 'South Africa',
      bio:
        matchingChannel?.bio ||
        'Verified Blaka seller hosting authenticated live auctions and 24-hour timed Flash Drops with escrow protection.',
      followers: matchingChannel?.followersLabel || firstProd?.sellerFollowers || '12.4K',
      rating: firstProd?.rating || 4.9,
      soldTotal: sellerProducts.reduce((sum, p) => sum + p.soldCount, 0) || 120,
      isLive: Boolean(matchingChannel?.isLive),
      liveChannelId: matchingChannel?.id,
      liveTitle: matchingChannel?.title,
      liveViewers: matchingChannel?.viewers,
      items: sellerProducts.map((p) => ({
        id: p.id,
        title: p.title,
        image: p.gallery[0] || FALLBACK_COVERS[0],
        priceZAR: p.priceZAR,
        categoryLabel: `${CATEGORY_MAP[p.macroCategory].name} · ${p.subcategory}`,
        interestCount: p.interestCount,
        isOnShow: matchingChannel?.onShowProductId === p.id,
        isFlashDrop: p.isFlashDrop,
        remainingLabel:
          p.status === 'live'
            ? formatRemaining(p.endsAtMs - nowMs).label
            : p.status.replace(/_/g, ' '),
      })),
      reviews: sellerProducts.flatMap((p) => p.testimonials).length
        ? sellerProducts.flatMap((p) => p.testimonials)
        : [
            {
              user: '@blaka_buyer',
              rating: 5,
              comment: 'Fast PUDO delivery and accurate live inspection.',
            },
          ],
    };
  }, [selectedSellerHandle, channels, products, nowMs]);

  const unreadAlertsCount = sellerAlerts.filter((a) => !a.read).length;
  const activeDetailProduct = detailContext ? productById[detailContext.productId] || null : null;
  const firstFlashTimer = products[0]
    ? formatRemaining(products[0].endsAtMs - nowMs)
    : { h: '24', m: '00', s: '00', label: '24h 00m 00s' };

  const renderFlashDropCard = (product: DropProduct) => {
    const isLiked = likedItemIds.has(product.id);
    const rem = formatRemaining(product.endsAtMs - nowMs);
    const statusBadge =
      product.status === 'approved_sold'
        ? 'SOLD · CHECKOUT'
        : product.status === 'awaiting_approval'
          ? 'SELLER REVIEW'
          : product.status === 'declined_reversed'
            ? 'REVERSED'
            : product.status === 'switched_to_live'
              ? 'NOW LIVE'
              : `${rem.h}:${rem.m}:${rem.s}`;

    return (
      <div
        key={product.id}
        onClick={() => openProductDetail(product.id, 'flash_drop')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && openProductDetail(product.id, 'flash_drop')}
        className="group flex flex-col text-left cursor-pointer active:scale-[0.985] transition-transform"
      >
        <div className="relative aspect-square rounded-[18px] bg-[#F5F6F7] overflow-hidden border border-neutral-100">
          <img
            src={product.gallery[0]}
            alt={product.title}
            loading="lazy"
            decoding="async"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = FALLBACK_COVERS[0];
            }}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />

          <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#14532D] text-[#7CE84E] text-[9.5px] font-bold shadow-xs tabular-nums">
            <Clock className="w-2.5 h-2.5" />
            {statusBadge}
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleLikeItem(product.id, product.title);
            }}
            className="absolute top-2 right-2 px-2 h-7 rounded-full bg-white/95 shadow-xs inline-flex items-center gap-1 cursor-pointer active:scale-90 transition-transform"
            aria-label="Show interest"
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                isLiked ? 'fill-[#14532D] text-[#14532D]' : 'text-neutral-600'
              }`}
            />
            <span className="text-[9.5px] font-bold text-[#0A0A0A]">{product.interestCount}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openSellerProfile(product.sellerHandle);
            }}
            className="absolute bottom-2 left-2 inline-flex items-center gap-1 pl-0.5 pr-2 py-0.5 rounded-full bg-white/92 backdrop-blur-sm text-[9px] font-bold text-[#0A0A0A] cursor-pointer"
          >
            <img
              src={product.sellerAvatar}
              alt={product.sellerName}
              className="w-4 h-4 rounded-full object-cover"
            />
            <span className="truncate max-w-[82px]">
              {CATEGORY_MAP[product.macroCategory].name}
            </span>
          </button>
        </div>

        <div className="pt-2 px-0.5 space-y-1">
          <p className="text-[12px] font-bold text-[#0A0A0A] leading-snug line-clamp-2">
            {product.title}
          </p>

          <div className="flex items-center gap-1 text-[10px] text-neutral-500 font-medium">
            <Lock className="w-2.5 h-2.5 text-[#14532D]" />
            <span className="truncate">
              {product.highestBidder ? `Last bid: ${product.highestBidder}` : 'Open for bids'}
            </span>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span className="text-[14px] font-bold text-[#0A0A0A]">
              R {product.priceZAR.toLocaleString()}
            </span>
            <span className="text-[10.5px] text-neutral-400 line-through">
              R {product.originalPriceZAR.toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-full w-full bg-white text-[#0A0A0A] pb-28 antialiased">
      {/* ================================================================= */}
      {/* SCREEN 1: CLEAN WHITE HEADER (MASCOT + SEARCH/CAMERA + ALERTS + PROFILE) */}
      {/* ================================================================= */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-neutral-100">
        <div className="px-4 pt-3 pb-2.5 flex items-center gap-2.5">
          {/* Blaka Mascot Icon Only */}
          <button
            type="button"
            onClick={onOpenWelcome}
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-transform"
            title="View welcome tour"
            aria-label="Blaka welcome tour"
          >
            <img
              src="/assets/aistudio/image_5d41d7ca.png"
              alt="Blaka"
              className="w-7 h-7 object-contain"
            />
          </button>

          {/* Search Pill with Inline AI Scanner Camera Icon */}
          <div className="flex-1 min-w-0 relative flex items-center">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search live drops..."
              className="w-full h-10 pl-9 pr-10 rounded-full bg-[#F4F5F6] border border-neutral-200/60 text-xs font-medium text-[#0A0A0A] placeholder:text-neutral-400 outline-none focus:border-[#14532D] focus:bg-white transition-colors"
            />
            <button
              type="button"
              onClick={() => {
                if (onOpenScanner) onOpenScanner();
                else showToast('AI Visual Scanner ready!', 'photo_camera');
              }}
              className="absolute right-2.5 w-7 h-7 rounded-full flex items-center justify-center text-neutral-600 hover:text-[#14532D] active:scale-90 transition-transform cursor-pointer"
              aria-label="Open AI camera scanner"
              title="AI Visual Scanner"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          {/* Notifications & Quiet Mode Bell */}
          <button
            type="button"
            onClick={() => {
              pushHistoryMarker();
              setAlertsDrawerOpen(true);
              setSellerAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
            }}
            className={`relative w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-transform ${
              quietMode ? 'bg-neutral-200 text-neutral-600' : 'bg-[#F4F5F6] text-[#0A0A0A]'
            }`}
            aria-label="Notifications and Quiet Mode"
          >
            {quietMode ? (
              <BellOff className="w-[18px] h-[18px]" />
            ) : (
              <Bell className="w-[18px] h-[18px]" />
            )}
            {!quietMode && unreadAlertsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#14532D] text-[#7CE84E] text-[9px] font-bold flex items-center justify-center border-2 border-white">
                {unreadAlertsCount}
              </span>
            )}
          </button>

          {/* Top-Right Profile Picture Avatar */}
          <button
            type="button"
            onClick={onOpenProfile}
            className="w-9 h-9 rounded-full p-[1.5px] bg-gradient-to-tr from-[#14532D] via-[#7CE84E] to-[#7CE84E] shrink-0 cursor-pointer active:scale-95 transition-transform"
            aria-label={userName ? `${userName} profile` : 'Open profile'}
            title="Profile"
          >
            <div className="w-full h-full rounded-full bg-white p-[1.5px] overflow-hidden">
              <img
                src={
                  userAvatar ||
                  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80'
                }
                alt={userName || 'Profile'}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src =
                    '/assets/aistudio/joburg_buyer_collector.png';
                }}
                className="w-full h-full rounded-full object-cover"
              />
            </div>
          </button>
        </div>

        {/* FILTER BUTTON BEFORE "ALL" + BLAKA CATEGORY PILLS RAIL */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto px-4 pb-2.5 no-scrollbar"
          role="tablist"
          aria-label="Blaka categories"
        >
          {/* Filter Button Placed Directly Before "All" */}
          <button
            type="button"
            onClick={() => {
              pushHistoryMarker();
              setFilterSheetOpen(true);
            }}
            className={`relative inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer shrink-0 border ${
              activeFiltersCount > 0
                ? 'bg-[#14532D] text-[#7CE84E] border-[#14532D]'
                : 'bg-white text-[#0A0A0A] border-neutral-200'
            }`}
            aria-label="Filter and sort drops"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filter</span>
            {activeFiltersCount > 0 && (
              <span className="ml-0.5 w-4 h-4 rounded-full bg-[#7CE84E] text-[#0A0A0A] text-[9px] font-bold inline-flex items-center justify-center">
                {activeFiltersCount}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            onClick={() => handleSelectCategory('all')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer shrink-0 ${
              selectedCategory === 'all'
                ? 'bg-[#0A0A0A] text-white'
                : 'bg-[#F4F5F6] text-neutral-700'
            }`}
          >
            <span className={selectedCategory === 'all' ? 'text-[#7CE84E]' : 'text-[#14532D]'}>
              {renderCategoryIcon('all', 'w-3 h-3')}
            </span>
            <span>All</span>
          </button>

          {BLAKA_CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer shrink-0 ${
                  isActive ? 'bg-[#0A0A0A] text-white' : 'bg-[#F4F5F6] text-neutral-700'
                }`}
              >
                <span className={isActive ? 'text-[#7CE84E]' : 'text-[#14532D]'}>
                  {renderCategoryIcon(cat.id, 'w-3 h-3')}
                </span>
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>

        {/* Subcategory Chips (when a category is selected) */}
        {activeCategorySpec && (
          <div className="flex items-center gap-1.5 overflow-x-auto px-4 pb-2.5 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedSubcategory('All')}
              className={`px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap cursor-pointer shrink-0 ${
                selectedSubcategory === 'All'
                  ? 'bg-[#7CE84E] text-[#0A0A0A]'
                  : 'bg-[#E4FCD6]/70 text-[#14532D]'
              }`}
            >
              All {activeCategorySpec.name}
            </button>
            {activeCategorySpec.subcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubcategory(sub)}
                className={`px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap cursor-pointer shrink-0 ${
                  selectedSubcategory === sub
                    ? 'bg-[#7CE84E] text-[#0A0A0A]'
                    : 'bg-[#E4FCD6]/70 text-[#14532D]'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-6 pt-3.5">
        {/* ================================================================= */}
        {/* 1. FOLLOWING SELLERS HORIZONTAL LIST (ONLY on "All" view!)        */}
        {/* Removed completely when any category is clicked!                  */}
        {/* ================================================================= */}
        {selectedCategory === 'all' && (
          <section aria-label="Sellers you follow" className="space-y-2.5">
            <div className="px-4 flex items-center justify-between">
              <h2 className="text-[15px] font-bold tracking-tight text-[#0A0A0A]">Following</h2>
              <span className="text-[11px] font-semibold text-[#14532D]">
                {followedChannels.length} {followedChannels.length === 1 ? 'seller' : 'sellers'}
              </span>
            </div>

            {followedChannels.length > 0 ? (
              <div className="flex items-start gap-3 overflow-x-auto px-4 pb-1 no-scrollbar">
                {followedChannels.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => openSellerProfile(ch.handle)}
                    className="flex flex-col items-center gap-1.5 shrink-0 w-[64px] cursor-pointer group"
                  >
                    <div
                      className={`w-[58px] h-[58px] rounded-full p-[2px] transition-transform group-active:scale-95 ${
                        ch.isLive
                          ? 'bg-gradient-to-tr from-[#14532D] via-[#7CE84E] to-[#7CE84E]'
                          : 'bg-neutral-200'
                      }`}
                    >
                      <div className="w-full h-full rounded-full bg-white p-[2px] overflow-hidden">
                        <img
                          src={ch.avatar}
                          alt={ch.creatorName}
                          className="w-full h-full rounded-full object-cover"
                        />
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold text-neutral-600 truncate w-full text-center">
                      {ch.handle}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="px-4 text-xs text-neutral-500">
                Follow sellers in Live Auctions or Flash Drops to see them here.
              </p>
            )}
          </section>
        )}

        {/* ================================================================= */}
        {/* 2. LIVE AUCTIONS (Top Overview or Filtered Category)              */}
        {/* ================================================================= */}
        {filteredChannels.length > 0 && (
          <section className="space-y-3">
            <div className="px-4 flex items-center justify-between">
              <h2 className="text-[17px] font-bold tracking-tight text-[#0A0A0A]">
                {activeCategorySpec ? `${activeCategorySpec.name} Live Shows` : 'Live Auctions'}
              </h2>
              <button
                type="button"
                onClick={() => openLiveFeedAtChannel(filteredChannels[0].id)}
                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-neutral-500 cursor-pointer"
              >
                <span>See More</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex gap-3 overflow-x-auto px-4 pb-1 no-scrollbar snap-x snap-mandatory scroll-pl-4">
              {filteredChannels.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => openLiveFeedAtChannel(ch.id)}
                  className="group relative snap-start shrink-0 w-[46vw] max-w-[184px] aspect-[3/3.85] rounded-[20px] overflow-hidden bg-[#0A0A0A] text-left shadow-[0_10px_24px_-14px_rgba(10,10,10,0.3)] active:scale-[0.98] transition-transform cursor-pointer"
                >
                  <img
                    src={ch.coverImage}
                    alt={ch.title}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src =
                        FALLBACK_COVERS[idx % FALLBACK_COVERS.length];
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/85" />

                  <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full bg-black/50 backdrop-blur-md">
                    <span className="w-4 h-4 rounded-full bg-[#7CE84E] text-[#0A0A0A] flex items-center justify-center">
                      <Radio className="w-2.5 h-2.5" />
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white">
                      <Eye className="w-2.5 h-2.5 text-white/80" />
                      {formatCompact(ch.viewers)}
                    </span>
                  </div>

                  <div className="absolute bottom-2.5 inset-x-2.5 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <img
                        src={ch.avatar}
                        alt={ch.creatorName}
                        className="w-4 h-4 rounded-full object-cover border border-white/80 shrink-0"
                      />
                      <span className="text-[10px] font-semibold text-white/90 truncate">
                        {ch.handle}
                      </span>
                    </div>
                    <p className="text-[11.5px] font-bold text-white leading-snug line-clamp-2">
                      {ch.title}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ================================================================= */}
        {/* 3. FLASH DROPS (ONLY Sellers See "+ Post Drop" Button!)           */}
        {/* ================================================================= */}
        {filteredProducts.length > 0 && (
          <section className="space-y-3">
            <div className="px-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-[17px] font-bold tracking-tight text-[#0A0A0A]">
                  {activeCategorySpec ? `${activeCategorySpec.name} Flash Drops` : 'Flash Drops'}
                </h2>
                <div className="flex items-center gap-1" aria-label="Next flash drop timer">
                  {[firstFlashTimer.h, firstFlashTimer.m, firstFlashTimer.s].map((unit, i) => (
                    <span
                      key={i}
                      className="min-w-[22px] h-[20px] px-1 rounded-md bg-[#14532D] text-[#7CE84E] text-[10px] font-bold inline-flex items-center justify-center tabular-nums"
                    >
                      {unit}
                    </span>
                  ))}
                </div>
              </div>

              {isSeller && (
                <button
                  type="button"
                  onClick={() => {
                    pushHistoryMarker();
                    setIsCreatorOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#0A0A0A] text-[#7CE84E] text-[10.5px] font-bold active:scale-95 transition-transform cursor-pointer shrink-0"
                >
                  <Plus className="w-3 h-3 stroke-[2.5]" />
                  <span>Post Drop</span>
                </button>
              )}
            </div>

            <div className="px-4 grid grid-cols-2 gap-3">
              {(selectedCategory === 'all' ? filteredProducts.slice(0, 4) : filteredProducts).map(
                renderFlashDropCard
              )}
            </div>
          </section>
        )}

        {/* ================================================================= */}
        {/* 4. CATEGORIZED LIVE SHOWS & FLASH DROPS BY BLAKA APP CATEGORIES   */}
        {/* ================================================================= */}
        {selectedCategory === 'all' &&
          BLAKA_CATEGORIES.map((cat) => {
            const catChannels = filteredChannels.filter((c) => c.macroCategory === cat.id);
            const catProducts = filteredProducts.filter((p) => p.macroCategory === cat.id);
            if (catChannels.length === 0 && catProducts.length === 0) return null;

            return (
              <section key={cat.id} className="space-y-3 pt-1">
                <div className="px-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-xl bg-[#E4FCD6] text-[#14532D] flex items-center justify-center shrink-0">
                      {renderCategoryIcon(cat.id, 'w-3.5 h-3.5')}
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-[16px] font-bold tracking-tight text-[#0A0A0A] leading-none truncate">
                        {cat.name}
                      </h2>
                      <p className="text-[10px] text-neutral-500 mt-0.5 truncate">{cat.tagline}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectCategory(cat.id)}
                    className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#14532D] shrink-0 cursor-pointer"
                  >
                    <span>See More</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Live Shows in this Category */}
                {catChannels.length > 0 && (
                  <div className="flex gap-3 overflow-x-auto px-4 no-scrollbar snap-x snap-mandatory scroll-pl-4">
                    {catChannels.map((ch) => (
                      <button
                        key={`cat-ch-${ch.id}`}
                        type="button"
                        onClick={() => openLiveFeedAtChannel(ch.id)}
                        className="relative snap-start shrink-0 w-[86vw] max-w-[330px] h-[112px] rounded-[20px] overflow-hidden bg-[#0A0A0A] text-left flex items-center gap-3 p-2.5 cursor-pointer active:scale-[0.985] transition-transform"
                      >
                        <img
                          src={ch.coverImage}
                          alt={ch.title}
                          className="w-24 h-full rounded-2xl object-cover shrink-0"
                        />
                        <div className="flex-1 min-w-0 space-y-1 pr-1">
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#7CE84E] text-[#0A0A0A] text-[9px] font-bold">
                            <Radio className="w-2.5 h-2.5" />
                            <span>LIVE · {formatCompact(ch.viewers)} watching</span>
                          </div>
                          <p className="text-xs font-bold text-white line-clamp-2 leading-snug">
                            {ch.title}
                          </p>
                          <p className="text-[10px] text-white/75 truncate">
                            {ch.creatorName} · {ch.subcategory}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Flash Drops in this Category */}
                {catProducts.length > 0 && (
                  <div className="px-4 grid grid-cols-2 gap-3">
                    {catProducts.map(renderFlashDropCard)}
                  </div>
                )}
              </section>
            );
          })}

        {filteredChannels.length === 0 && filteredProducts.length === 0 && (
          <div className="px-4">
            <div className="rounded-3xl border border-neutral-200 bg-[#F7F8F9] p-6 text-center space-y-2.5">
              <p className="text-sm font-bold text-[#0A0A0A]">No matching shows or Flash Drops</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedSubcategory('All');
                  setSortBy('trending');
                  setPriceBand('any');
                  setShowTypeFilter('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-full bg-[#0A0A0A] text-[#7CE84E] text-xs font-bold cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* SCREEN 2: VERTICAL-SCROLL FULL-SCREEN LIVE ROOMS FEED             */}
      {/* ================================================================= */}
      {liveFeedOpen && (
        <div
          ref={liveScrollRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            if (el.clientHeight > 0) {
              const idx = Math.round(el.scrollTop / el.clientHeight);
              if (idx !== activeRoomIndex && idx >= 0 && idx < channels.length) {
                setActiveRoomIndex(idx);
              }
            }
          }}
          className="fixed inset-0 z-50 bg-[#0A0A0A] h-[100dvh] w-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
        >
          {channels.map((room, roomIdx) => {
            const roomItems = room.catalogProductIds
              .map((id) => productById[id])
              .filter((p): p is DropProduct => Boolean(p));
            const onShowProduct = productById[room.onShowProductId] || roomItems[0];
            const roomChat = chatByChannel[room.id] || room.initialChat;

            return (
              <div
                key={room.id}
                className="relative h-[100dvh] w-full snap-start snap-always bg-[#0A0A0A] text-white flex flex-col justify-between overflow-hidden"
              >
                <img
                  src={room.coverImage}
                  alt={room.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/88" />

                {/* Top Bar: Back Button + Seller Profile Pic -> Seller Profile Page */}
                <div className="relative z-20 px-3.5 pt-[max(env(safe-area-inset-top),14px)] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setLiveFeedOpen(false)}
                        className="w-8 h-8 rounded-full bg-black/45 backdrop-blur-md border border-white/15 flex items-center justify-center text-white cursor-pointer shrink-0 active:scale-90"
                        aria-label="Back to previous screen"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>

                      <div className="flex items-center gap-2 pl-1.5 pr-1.5 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/15 min-w-0">
                        <button
                          type="button"
                          onClick={() => openSellerProfile(room.handle)}
                          className="flex items-center gap-2 min-w-0 cursor-pointer text-left"
                          title="Open Seller Profile"
                        >
                          <img
                            src={room.avatar}
                            alt={room.creatorName}
                            className="w-8 h-8 rounded-full object-cover border border-[#7CE84E] shrink-0"
                          />
                          <div className="min-w-0 leading-tight pr-1">
                            <p className="text-[11px] font-bold text-white truncate">
                              {room.creatorName}
                            </p>
                            <p className="text-[9.5px] font-semibold text-white/75 inline-flex items-center gap-1">
                              <Heart className="w-2.5 h-2.5 text-[#7CE84E]" />
                              {formatCompact(room.likesCount)}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleFollow(room.handle, room.creatorName)}
                          className={`px-3 py-1 rounded-full text-[10.5px] font-bold transition-all active:scale-95 cursor-pointer shrink-0 ${
                            followedHandles.has(room.handle)
                              ? 'bg-[#7CE84E] text-[#0A0A0A]'
                              : 'bg-white text-[#0A0A0A]'
                          }`}
                        >
                          {followedHandles.has(room.handle) ? 'Following' : '+ Follow'}
                        </button>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-[11px] font-bold shrink-0">
                      <Eye className="w-3.5 h-3.5 text-[#7CE84E]" />
                      {formatCompact(room.viewers)}
                    </span>
                  </div>

                  {/* Category Chip + Vertical Swipe Counter */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/15 text-[10px] font-bold text-[#E4FCD6]">
                      <span className="text-[#7CE84E]">
                        {renderCategoryIcon(room.macroCategory, 'w-3 h-3')}
                      </span>
                      <span>{CATEGORY_MAP[room.macroCategory].name}</span>
                      <span className="text-white/40">·</span>
                      <span>{room.subcategory}</span>
                    </div>

                    {roomIdx < channels.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const el = liveScrollRef.current;
                          if (el) {
                            el.scrollTo({
                              top: (roomIdx + 1) * el.clientHeight,
                              behavior: 'smooth',
                            });
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-[10px] font-bold text-white/90 cursor-pointer"
                      >
                        <span>
                          Show {roomIdx + 1}/{channels.length} · Next
                        </span>
                        <ChevronDown className="w-3 h-3 text-[#7CE84E]" />
                      </button>
                    )}
                  </div>

                  {room.preservedGalleryImages && room.preservedGalleryImages.length > 0 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pt-1 no-scrollbar">
                      <span className="px-2 py-0.5 rounded-full bg-[#7CE84E] text-[#0A0A0A] text-[9px] font-bold shrink-0">
                        Flash Drop Photos
                      </span>
                      {room.preservedGalleryImages.map((imgUrl, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() =>
                            openProductDetail(room.onShowProductId, 'live_on_show', room.id)
                          }
                          className="w-10 h-10 rounded-xl overflow-hidden border border-white/60 shrink-0 cursor-pointer"
                        >
                          <img
                            src={imgUrl}
                            alt={`Item view ${i + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Lower Live Overlay */}
                <div className="relative z-20 pb-[max(env(safe-area-inset-bottom),16px)] space-y-3">
                  <div className="px-4 max-h-32 overflow-y-auto space-y-2 no-scrollbar">
                    {roomChat.map((msg) => (
                      <div key={msg.id} className="flex items-start gap-2">
                        <img
                          src={msg.avatar}
                          alt={msg.user}
                          className="w-6 h-6 rounded-full object-cover border border-white/50 mt-0.5 shrink-0"
                        />
                        <div className="min-w-0 leading-snug drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10.5px] font-bold text-white/85">
                              {msg.user}
                            </span>
                            {msg.badge && (
                              <span className="px-1.5 py-[1px] rounded-full bg-[#7CE84E] text-[#0A0A0A] text-[8.5px] font-bold">
                                {msg.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-[11.5px] text-white">{msg.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Horizontal Item List: ONLY "ON SHOW" item is buyable/biddable */}
                  <div className="flex gap-2.5 overflow-x-auto px-3.5 no-scrollbar snap-x snap-mandatory scroll-pl-3.5">
                    {roomItems.map((prod) => {
                      const isOnShow = prod.id === room.onShowProductId;
                      const isLiked = likedItemIds.has(prod.id);

                      return (
                        <div
                          key={prod.id}
                          onClick={() =>
                            openProductDetail(
                              prod.id,
                              isOnShow ? 'live_on_show' : 'live_queue',
                              room.id
                            )
                          }
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) =>
                            e.key === 'Enter' &&
                            openProductDetail(
                              prod.id,
                              isOnShow ? 'live_on_show' : 'live_queue',
                              room.id
                            )
                          }
                          className="snap-start shrink-0 w-[83vw] max-w-[310px] rounded-[20px] bg-white text-[#0A0A0A] p-2.5 shadow-[0_18px_40px_rgba(0,0,0,0.45)] flex items-center gap-3 cursor-pointer active:scale-[0.99] transition-transform"
                        >
                          <div className="relative w-16 h-16 rounded-2xl bg-[#F4F5F6] overflow-hidden shrink-0">
                            <img
                              src={prod.gallery[0]}
                              alt={prod.title}
                              className="w-full h-full object-cover"
                            />
                            <span
                              className={`absolute top-1 left-1 px-1.5 py-[1px] rounded-full text-[8px] font-bold ${
                                isOnShow
                                  ? 'bg-[#7CE84E] text-[#0A0A0A]'
                                  : 'bg-black/75 text-white'
                              }`}
                            >
                              {isOnShow ? 'ON SHOW' : 'QUEUE'}
                            </span>
                          </div>

                          <div className="flex-1 min-w-0 space-y-1">
                            <p className="text-[12px] font-bold text-[#0A0A0A] truncate">
                              {prod.title}
                            </p>

                            <div className="flex items-center gap-1.5 text-[10px] text-neutral-500">
                              <span className="inline-flex items-center gap-0.5 font-bold text-[#14532D]">
                                <Heart className="w-3 h-3 fill-[#14532D] text-[#14532D]" />
                                {prod.interestCount} interested
                              </span>
                              <span>·</span>
                              <span>{isOnShow ? 'Live now' : 'Tap to preview'}</span>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-[14px] font-bold text-[#0A0A0A]">
                                  R {prod.priceZAR.toLocaleString()}
                                </span>
                                <span className="text-[10.5px] text-neutral-400 line-through">
                                  R {prod.originalPriceZAR.toLocaleString()}
                                </span>
                              </div>

                              {isOnShow ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handlePlaceBid(prod, undefined, room.id);
                                  }}
                                  className="px-4 py-1.5 rounded-full bg-[#0A0A0A] text-[#7CE84E] text-[11px] font-bold active:scale-95 transition-transform cursor-pointer shrink-0"
                                >
                                  Bid
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleLikeItem(prod.id, prod.title);
                                  }}
                                  className={`px-3 py-1.5 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1 active:scale-95 transition-transform cursor-pointer shrink-0 ${
                                    isLiked
                                      ? 'bg-[#E4FCD6] text-[#14532D]'
                                      : 'bg-neutral-100 text-neutral-700'
                                  }`}
                                >
                                  <Heart
                                    className={`w-3 h-3 ${
                                      isLiked ? 'fill-[#14532D] text-[#14532D]' : ''
                                    }`}
                                  />
                                  <span>{isLiked ? 'Interested' : 'Like'}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Clean Bottom Comment + Quick Bid Bar (NO Cart, NO Gift) */}
                  <form
                    onSubmit={(e) => handleSendLiveComment(e, room.id)}
                    className="px-3.5 flex items-center gap-2"
                  >
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        value={commentDraft}
                        onChange={(e) => setCommentDraft(e.target.value)}
                        placeholder="Type your comment"
                        className="w-full h-11 pl-4 pr-10 rounded-full bg-black/45 backdrop-blur-md border border-white/20 text-xs font-medium text-white placeholder:text-white/65 outline-none focus:border-[#7CE84E]"
                      />
                      <button
                        type="submit"
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-white/90 hover:text-[#7CE84E] cursor-pointer"
                        aria-label="Send comment"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>

                    {onShowProduct && (
                      <button
                        type="button"
                        onClick={() => handlePlaceBid(onShowProduct, undefined, room.id)}
                        className="h-11 px-4 rounded-full bg-[#7CE84E] text-[#0A0A0A] text-xs font-bold inline-flex items-center gap-1.5 shadow-lg active:scale-95 transition-transform cursor-pointer shrink-0"
                        aria-label="Place bid on active show item"
                      >
                        <Gavel className="w-4 h-4" />
                        <span>Bid</span>
                      </button>
                    )}
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================================================================= */}
      {/* SCREEN 3: PRODUCT / FLASH DROP DETAIL SHEET                       */}
      {/* ("Place Bid" strictly higher than last bid · Back to prev screen) */}
      {/* ================================================================= */}
      {activeDetailProduct && detailContext && (
        <div
          className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-[2px] flex flex-col justify-end animate-fadeIn"
          onClick={() => {
            const prevSeller = detailContext.returnToSellerHandle;
            setDetailContext(null);
            if (prevSeller) setSelectedSellerHandle(prevSeller);
          }}
        >
          <div
            className="relative w-full max-h-[90dvh] rounded-t-[28px] bg-white text-[#0A0A0A] flex flex-col overflow-hidden shadow-[0_-16px_48px_rgba(0,0,0,0.38)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="overflow-y-auto pb-28 no-scrollbar">
              {/* Hero Photo Stage with Back Arrow */}
              <div className="relative aspect-[4/3.1] w-full bg-[#F5F6F7] overflow-hidden">
                <img
                  src={
                    activeDetailProduct.gallery[activeGalleryIdx] || activeDetailProduct.gallery[0]
                  }
                  alt={activeDetailProduct.title}
                  className="w-full h-full object-cover"
                />

                <button
                  type="button"
                  onClick={() => {
                    const prevSeller = detailContext.returnToSellerHandle;
                    setDetailContext(null);
                    if (prevSeller) setSelectedSellerHandle(prevSeller);
                  }}
                  className="absolute top-3.5 left-3.5 w-9 h-9 rounded-full bg-white/95 shadow-sm flex items-center justify-center text-[#0A0A0A] cursor-pointer active:scale-90"
                  aria-label="Back to previous screen"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>

                <div className="absolute top-3.5 right-3.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      toggleLikeItem(activeDetailProduct.id, activeDetailProduct.title)
                    }
                    className="h-9 px-3 rounded-full bg-white/95 shadow-sm inline-flex items-center gap-1.5 cursor-pointer active:scale-90"
                    aria-label="Show interest"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        likedItemIds.has(activeDetailProduct.id)
                          ? 'fill-[#14532D] text-[#14532D]'
                          : 'text-[#0A0A0A]'
                      }`}
                    />
                    <span className="text-xs font-bold text-[#0A0A0A]">
                      {activeDetailProduct.interestCount}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => showToast('Drop link copied to share!', 'share')}
                    className="w-9 h-9 rounded-full bg-white/95 shadow-sm flex items-center justify-center text-[#0A0A0A] cursor-pointer active:scale-90"
                    aria-label="Share drop"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 4-Thumbnail Gallery Strip */}
              <div className="px-5 pt-4 flex items-center gap-2.5 overflow-x-auto no-scrollbar">
                {activeDetailProduct.gallery.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveGalleryIdx(idx)}
                    className={`w-16 h-16 rounded-2xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                      activeGalleryIdx === idx
                        ? 'border-[#14532D] scale-[1.02]'
                        : 'border-transparent opacity-75'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${activeDetailProduct.title} view ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>

              {/* Title, Timer & Last Bid Price */}
              <div className="px-5 pt-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#14532D]">
                      {renderCategoryIcon(activeDetailProduct.macroCategory, 'w-3 h-3')}
                      <span>
                        {CATEGORY_MAP[activeDetailProduct.macroCategory].name} ·{' '}
                        {activeDetailProduct.subcategory}
                      </span>
                    </span>
                    <h3 className="text-[18px] font-bold leading-snug text-[#0A0A0A]">
                      {activeDetailProduct.title}
                    </h3>
                  </div>

                  {detailContext.source === 'live_queue' ? (
                    <span className="mt-1 px-2.5 py-1 rounded-full bg-neutral-200 text-neutral-700 text-[10px] font-bold shrink-0">
                      Not On Show
                    </span>
                  ) : (
                    <span className="mt-1 px-2.5 py-1 rounded-full bg-[#14532D] text-[#7CE84E] text-[10px] font-bold shrink-0 tabular-nums">
                      {activeDetailProduct.status === 'live'
                        ? formatRemaining(activeDetailProduct.endsAtMs - nowMs).label
                        : activeDetailProduct.status.replace(/_/g, ' ').toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs text-neutral-500 flex-wrap">
                  <span className="inline-flex items-center gap-1 font-bold text-[#0A0A0A]">
                    <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                    {activeDetailProduct.rating}
                  </span>
                  <span>|</span>
                  <span>{activeDetailProduct.interestCount} interested</span>
                  <span>|</span>
                  <span className="text-[#14532D] font-bold">
                    {activeDetailProduct.highestBidder
                      ? `Highest Bidder: ${activeDetailProduct.highestBidder}`
                      : 'Open for Bids'}
                  </span>
                </div>

                <div className="flex items-baseline gap-2.5">
                  <span className="text-[22px] font-bold text-[#0A0A0A]">
                    R {activeDetailProduct.priceZAR.toLocaleString()}
                  </span>
                  <span className="text-[14px] text-neutral-400 line-through">
                    R {activeDetailProduct.originalPriceZAR.toLocaleString()}
                  </span>
                </div>

                {detailContext.source === 'live_queue' ? (
                  <div className="rounded-2xl bg-neutral-100 border border-neutral-200 p-3 text-xs text-neutral-700">
                    <strong>Preview Only:</strong> This item is not currently on show. You can view
                    all details and tap the heart to show interest ({activeDetailProduct.interestCount}{' '}
                    shoppers interested), but buying opens only when the seller puts it on show.
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#E4FCD6]/65 border border-[#14532D]/15 p-3 flex items-start gap-2">
                    <Lock className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
                    <p className="text-[11px] text-[#14532D] leading-snug">
                      <strong>Locked Bid Policy:</strong> Bids must be higher than the last bid and
                      cannot be reversed once placed. At show end, the seller approves the highest
                      bidder for Checkout or declines to reverse the bid.
                    </p>
                  </div>
                )}
              </div>

              {/* Clickable Seller Profile Row */}
              <div className="mx-5 mt-4 py-3.5 border-y border-neutral-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => openSellerProfile(activeDetailProduct.sellerHandle)}
                  className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                >
                  <img
                    src={activeDetailProduct.sellerAvatar}
                    alt={activeDetailProduct.sellerName}
                    className="w-10 h-10 rounded-full object-cover border-2 border-[#7CE84E] shrink-0"
                  />
                  <div className="min-w-0 leading-tight">
                    <p className="text-xs font-bold text-[#0A0A0A] truncate">
                      {activeDetailProduct.sellerName}
                    </p>
                    <p className="text-[11px] text-neutral-500 truncate">
                      {activeDetailProduct.sellerFollowers} Followers · View seller profile
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    toggleFollow(activeDetailProduct.sellerHandle, activeDetailProduct.sellerName)
                  }
                  className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all active:scale-95 cursor-pointer shrink-0 inline-flex items-center gap-1 ${
                    followedHandles.has(activeDetailProduct.sellerHandle)
                      ? 'bg-[#E4FCD6] border-[#14532D]/20 text-[#14532D]'
                      : 'bg-white border-neutral-200 text-[#0A0A0A]'
                  }`}
                >
                  {followedHandles.has(activeDetailProduct.sellerHandle) ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Following</span>
                    </>
                  ) : (
                    <span>+ Follow</span>
                  )}
                </button>
              </div>

              {/* PLACE BID SECTION (Strictly Higher Than Last Bid!) */}
              {detailContext.source !== 'live_queue' &&
                activeDetailProduct.status !== 'approved_sold' &&
                activeDetailProduct.status !== 'awaiting_approval' && (
                  <div className="px-5 pt-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-[#0A0A0A]">Place Bid (ZAR)</label>
                      <span className="text-[11px] font-semibold text-[#14532D]">
                        Last bid: R {activeDetailProduct.priceZAR.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={activeDetailProduct.priceZAR + 1}
                        value={bidAmountDraft}
                        onChange={(e) => {
                          setBidAmountDraft(e.target.value);
                          const val = Number(e.target.value);
                          if (!e.target.value || val <= activeDetailProduct.priceZAR) {
                            setBidErrorMsg(
                              `Enter an amount higher than R ${activeDetailProduct.priceZAR.toLocaleString()}`
                            );
                          } else {
                            setBidErrorMsg(null);
                          }
                        }}
                        placeholder={`More than R ${activeDetailProduct.priceZAR.toLocaleString()}`}
                        className={`flex-1 h-10 px-3.5 rounded-full bg-[#F4F5F6] border text-xs font-bold outline-none ${
                          bidErrorMsg
                            ? 'border-red-500 text-red-700 bg-red-50/40'
                            : 'border-neutral-200 focus:border-[#14532D]'
                        }`}
                      />
                      <button
                        type="button"
                        disabled={Number(bidAmountDraft) <= activeDetailProduct.priceZAR}
                        onClick={() =>
                          handlePlaceBid(
                            activeDetailProduct,
                            Number(bidAmountDraft),
                            detailContext.channelId
                          )
                        }
                        className="h-10 px-5 rounded-full bg-[#0A0A0A] text-[#7CE84E] text-xs font-bold cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                      >
                        Place Bid
                      </button>
                    </div>
                    {bidErrorMsg && (
                      <p className="text-[11px] font-semibold text-red-600">{bidErrorMsg}</p>
                    )}
                  </div>
                )}

              {/* SELLER-ONLY SHOW CONTROLS */}
              {isSeller && detailContext.source === 'flash_drop' && (
                <div className="mx-5 mt-4 rounded-2xl bg-[#F6F8F6] border border-[#14532D]/15 p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#14532D]">Seller Show Controls</span>
                    <button
                      type="button"
                      onClick={() => {
                        setQuietMode((v) => !v);
                        showToast(
                          !quietMode
                            ? 'Quiet Mode ON — bid notifications silenced'
                            : 'Quiet Mode OFF — highest bidder alerts active',
                          !quietMode ? 'notifications_off' : 'notifications_active'
                        );
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                        quietMode
                          ? 'bg-neutral-200 text-neutral-700'
                          : 'bg-[#E4FCD6] text-[#14532D]'
                      }`}
                    >
                      {quietMode ? <BellOff className="w-3 h-3" /> : <Bell className="w-3 h-3" />}
                      <span>{quietMode ? 'Quiet Mode ON' : 'Alerts ON'}</span>
                    </button>
                  </div>

                  {activeDetailProduct.status === 'live' && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handlePreEndFlashDrop(activeDetailProduct)}
                        className="h-9 px-3 rounded-full bg-[#0A0A0A] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                      >
                        <Gavel className="w-3.5 h-3.5 text-[#7CE84E]" />
                        <span>Pre-End Show</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchFlashDropToLive(activeDetailProduct)}
                        className="h-9 px-3 rounded-full bg-[#7CE84E] text-[#0A0A0A] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Switch to Live</span>
                      </button>
                    </div>
                  )}

                  {activeDetailProduct.status === 'awaiting_approval' && (
                    <div className="space-y-2.5">
                      <p className="text-xs text-[#0A0A0A]">
                        Final highest bid:{' '}
                        <strong>R {activeDetailProduct.priceZAR.toLocaleString()}</strong> by{' '}
                        <strong>{activeDetailProduct.highestBidder || '@buyer'}</strong>
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleSellerApproveOffer(activeDetailProduct)}
                          className="h-10 rounded-full bg-[#14532D] text-[#7CE84E] text-xs font-bold cursor-pointer active:scale-95"
                        >
                          Approve → Checkout
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSellerDeclineOffer(activeDetailProduct)}
                          className="h-10 rounded-full bg-white border border-neutral-300 text-neutral-800 text-xs font-bold cursor-pointer active:scale-95"
                        >
                          Decline &amp; Reverse
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Description */}
              <div className="px-5 pt-4 space-y-1.5">
                <h4 className="text-sm font-bold text-[#0A0A0A]">Description</h4>
                <p
                  className={`text-xs leading-relaxed text-neutral-600 ${
                    descriptionExpanded ? '' : 'line-clamp-3'
                  }`}
                >
                  {activeDetailProduct.description}
                </p>
                <button
                  type="button"
                  onClick={() => setDescriptionExpanded((v) => !v)}
                  className="inline-flex items-center gap-0.5 text-xs font-bold text-[#14532D] cursor-pointer"
                >
                  <span>{descriptionExpanded ? 'Show Less' : 'See More'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Buyer–Seller Q&A */}
              <div className="px-5 pt-5 space-y-2.5">
                <h4 className="text-sm font-bold text-[#0A0A0A]">
                  Ask Seller ({activeDetailProduct.qaMessages.length})
                </h4>
                <div className="space-y-2">
                  {activeDetailProduct.qaMessages.map((q) => (
                    <div
                      key={q.id}
                      className={`rounded-2xl p-3 text-xs ${
                        q.isSeller
                          ? 'bg-[#E4FCD6]/60 border border-[#14532D]/15'
                          : 'bg-[#F6F8F6] border border-neutral-100'
                      }`}
                    >
                      <span className="font-bold text-[#0A0A0A] mr-1.5">
                        {q.sender}
                        {q.isSeller ? ' (Seller)' : ''}:
                      </span>
                      <span className="text-neutral-700">{q.text}</span>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={(e) => handleSendQaMessage(e, activeDetailProduct.id)}
                  className="flex items-center gap-2 pt-1"
                >
                  <input
                    type="text"
                    value={qaDraft}
                    onChange={(e) => setQaDraft(e.target.value)}
                    placeholder="Ask seller about condition, sizing, or shipping..."
                    className="flex-1 h-10 px-3.5 rounded-full bg-[#F4F5F6] border border-neutral-200 text-xs outline-none focus:border-[#14532D]"
                  />
                  <button
                    type="submit"
                    className="w-10 h-10 rounded-full bg-[#0A0A0A] text-[#7CE84E] flex items-center justify-center cursor-pointer shrink-0"
                    aria-label="Send question"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>

            {/* Floating Frosted Bottom Dock */}
            <div className="pointer-events-none absolute bottom-4 inset-x-0 flex justify-center px-5 pb-[env(safe-area-inset-bottom)]">
              <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-[#1C1C1E]/85 backdrop-blur-2xl border border-white/15 p-1.5 shadow-[0_14px_36px_rgba(0,0,0,0.38)]">
                <button
                  type="button"
                  onClick={() =>
                    toggleLikeItem(activeDetailProduct.id, activeDetailProduct.title)
                  }
                  className="w-11 h-11 rounded-full bg-white/15 text-white hover:bg-white/25 flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
                  aria-label="Like item to show interest"
                >
                  <Heart
                    className={`w-[18px] h-[18px] ${
                      likedItemIds.has(activeDetailProduct.id)
                        ? 'fill-[#7CE84E] text-[#7CE84E]'
                        : ''
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => openSellerProfile(activeDetailProduct.sellerHandle)}
                  className="w-11 h-11 rounded-full bg-white/15 text-white hover:bg-white/25 flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
                  aria-label="Visit seller profile"
                >
                  <MessageCircle className="w-[18px] h-[18px]" />
                </button>

                {detailContext.source === 'live_queue' ? (
                  <button
                    type="button"
                    onClick={() =>
                      toggleLikeItem(activeDetailProduct.id, activeDetailProduct.title)
                    }
                    className="h-11 px-5 rounded-full bg-white/20 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Show Interest ({activeDetailProduct.interestCount})</span>
                  </button>
                ) : activeDetailProduct.status === 'awaiting_approval' && isSeller ? (
                  <button
                    type="button"
                    onClick={() => handleSellerApproveOffer(activeDetailProduct)}
                    className="h-11 px-5 rounded-full bg-[#7CE84E] text-[#0A0A0A] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <span>Approve → Checkout</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={Number(bidAmountDraft) <= activeDetailProduct.priceZAR}
                    onClick={() =>
                      handlePlaceBid(
                        activeDetailProduct,
                        Number(bidAmountDraft),
                        detailContext.channelId
                      )
                    }
                    className="h-11 px-6 rounded-full bg-[#7CE84E] text-[#0A0A0A] font-bold text-xs inline-flex items-center gap-1.5 active:scale-95 transition-transform cursor-pointer shadow-md disabled:opacity-45"
                  >
                    <span>Place Bid</span>
                    <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* FILTER & SORT SHEET (Opened by Filter button before "All")        */}
      {/* ================================================================= */}
      {filterSheetOpen && (
        <div
          className="fixed inset-0 z-[72] bg-black/55 flex flex-col justify-end animate-fadeIn"
          onClick={() => setFilterSheetOpen(false)}
        >
          <div
            className="w-full max-h-[82dvh] rounded-t-[28px] bg-white text-[#0A0A0A] p-5 space-y-5 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0A0A0A]">Filter &amp; Sort</h3>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F4F5F6] flex items-center justify-center cursor-pointer"
                aria-label="Close filters"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Show Type */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide">Show Type</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'all', label: 'All Shows & Drops' },
                  { id: 'live', label: 'Live Auctions Only' },
                  { id: 'flash', label: 'Flash Drops Only' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setShowTypeFilter(opt.id as ShowTypeFilter)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer ${
                      showTypeFilter === opt.id
                        ? 'bg-[#0A0A0A] text-[#7CE84E]'
                        : 'bg-[#F4F5F6] text-neutral-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sort By */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide">Sort By</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'trending', label: 'Most Interested' },
                  { id: 'ending_soon', label: 'Ending Soonest' },
                  { id: 'price_asc', label: 'Price: Low to High' },
                  { id: 'price_desc', label: 'Price: High to Low' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSortBy(opt.id as SortOption)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer ${
                      sortBy === opt.id
                        ? 'bg-[#0A0A0A] text-[#7CE84E]'
                        : 'bg-[#F4F5F6] text-neutral-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range ZAR */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide">
                Price Range (ZAR)
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'any', label: 'Any Price' },
                  { id: 'under_3k', label: 'Under R 3,000' },
                  { id: '3k_10k', label: 'R 3,000 – R 10,000' },
                  { id: 'over_10k', label: 'Over R 10,000' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPriceBand(opt.id as PriceBand)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer ${
                      priceBand === opt.id
                        ? 'bg-[#0A0A0A] text-[#7CE84E]'
                        : 'bg-[#F4F5F6] text-neutral-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSortBy('trending');
                  setPriceBand('any');
                  setShowTypeFilter('all');
                }}
                className="h-11 rounded-full bg-[#F4F5F6] text-[#0A0A0A] text-xs font-bold cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                className="h-11 rounded-full bg-[#0A0A0A] text-[#7CE84E] text-xs font-bold cursor-pointer"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* NOTIFICATIONS & QUIET MODE DRAWER                                 */}
      {/* ================================================================= */}
      {alertsDrawerOpen && (
        <div
          className="fixed inset-0 z-[72] bg-black/55 flex flex-col justify-end animate-fadeIn"
          onClick={() => setAlertsDrawerOpen(false)}
        >
          <div
            className="w-full max-h-[75dvh] rounded-t-[28px] bg-white text-[#0A0A0A] p-5 space-y-4 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0A0A0A]">Bid Notifications</h3>
                <p className="text-[11px] text-neutral-500">
                  Instant alerts whenever a new highest bidder surfaces
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAlertsDrawerOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F4F5F6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#F6F8F6] border border-neutral-200/80 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full bg-[#E4FCD6] text-[#14532D] flex items-center justify-center">
                  {quietMode ? <BellOff className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                </span>
                <div>
                  <p className="text-xs font-bold text-[#0A0A0A]">Quiet Mode</p>
                  <p className="text-[10.5px] text-neutral-500">
                    {quietMode
                      ? 'Notifications silenced while your shows run'
                      : 'Receive alerts for every new highest bidder'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuietMode((v) => !v)}
                className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
                  quietMode ? 'bg-[#14532D]' : 'bg-neutral-300'
                }`}
                aria-label="Toggle Quiet Mode"
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    quietMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-2">
              {sellerAlerts.map((al) => (
                <button
                  key={al.id}
                  type="button"
                  onClick={() => {
                    setAlertsDrawerOpen(false);
                    openProductDetail(al.productId, 'flash_drop');
                  }}
                  className="w-full text-left rounded-2xl bg-[#F8F9FA] border border-neutral-100 p-3 space-y-0.5 cursor-pointer active:scale-[0.99]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0A0A0A]">{al.title}</span>
                    <span className="text-[10px] text-neutral-400 shrink-0">{al.time}</span>
                  </div>
                  <p className="text-[11px] text-neutral-600">{al.body}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SELLER PROFILE PAGE OVERLAY                                       */}
      {/* ================================================================= */}
      {activeSellerProfile && (
        <AndroidSellerProfile
          seller={activeSellerProfile}
          isFollowing={followedHandles.has(activeSellerProfile.handle)}
          likedItemIds={likedItemIds}
          onBack={() => setSelectedSellerHandle(null)}
          onToggleFollow={() =>
            toggleFollow(activeSellerProfile.handle, activeSellerProfile.name)
          }
          onToggleLikeItem={toggleLikeItem}
          onOpenLiveRoom={(chId) => openLiveFeedAtChannel(chId)}
          onSelectItem={(itemId) => {
            const handle = activeSellerProfile.handle;
            setSelectedSellerHandle(null);
            openProductDetail(itemId, 'flash_drop', undefined, handle);
          }}
          showToast={showToast}
        />
      )}

      {/* ================================================================= */}
      {/* SELLER-ONLY 24-HOUR FLASH DROP UPLOAD CREATOR                     */}
      {/* ================================================================= */}
      {isSeller && (
        <AndroidFlashDropCreator
          isOpen={isCreatorOpen}
          onClose={() => setIsCreatorOpen(false)}
          onCreate={handleCreateFlashDrop}
          showToast={showToast}
        />
      )}
    </div>
  );
}
