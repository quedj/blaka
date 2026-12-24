import { CurrentUser, UserRole } from '../types';

export interface DemoAccountRecord {
  id: string;
  role: UserRole;
  label: string;
  badge: string;
  email: string;
  password: string;
  handle: string;
  description: string;
  user: CurrentUser;
}

export const DEMO_ACCOUNTS: DemoAccountRecord[] = [
  {
    id: 'demo-seller-lwazi',
    role: 'seller',
    label: 'Demo Seller Account',
    badge: 'VERIFIED SELLER',
    email: 'seller@blaka.co.za',
    password: 'BlakaSeller2026!',
    handle: '@lwazi_drops',
    description: 'Full access to Seller Studio, Live Broadcast, Host Show, Storefront Builder & Flash Drops.',
    user: {
      id: 'demo-seller-lwazi',
      name: 'Lwazi Drops',
      handle: '@lwazi_drops',
      email: 'seller@blaka.co.za',
      phone: '+27 82 555 0142',
      location: 'Cape Town, Western Cape',
      preferredCourier: 'PUDO Smart Locker',
      avatar:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop&q=80',
      bio: 'Verified Cape Town sneaker, streetwear & live auction host on Blaka.',
      role: 'seller',
      itemsWonCount: 14,
      watchlistCount: 9,
      followingCount: 38,
      isSeller: true,
      isSellerVerified: true,
      emailVerified: true,
      buyerOnboardingCompleted: true,
      sellerOnboardingCompleted: true,
      sellerApplicationStatus: 'active_seller',
      selectedCategories: ['fashion_beauty', 'tech_gaming', 'education'],
      sellerApplication: {
        storeName: 'Lwazi Drops Studio',
        storeBio: 'Curated deadstock sneakers, archive streetwear, and Friday night R50 start raids.',
        category: 'Fashion & Beauty',
        experience: '3+ years live sneaker & streetwear retail',
        returnStreet: '44 Bree Street',
        returnCity: 'Cape Town',
        returnPostal: '8001',
        contactPhone: '+27 82 555 0142',
        inventoryDescription: 'Authenticated deadstock sneakers, archive jackets, and curated drops.',
        idType: 'sa_id',
        bankName: 'FNB',
        accountNumberMasked: '•••• 4821',
        accountNumberLast4: '4821',
        submittedAt: '2026-12-01T10:00:00Z',
        reviewedAt: '2026-12-01T11:30:00Z',
      },
    },
  },
  {
    id: 'demo-admin-blaka',
    role: 'admin',
    label: 'Demo Admin Account',
    badge: 'PLATFORM ADMIN',
    email: 'admin@blaka.co.za',
    password: 'BlakaAdmin2026!',
    handle: '@blaka_admin',
    description: 'Full access to Admin Dashboard, Seller KYC Approvals, User Moderation, Escrow Disputes & CMS.',
    user: {
      id: 'demo-admin-blaka',
      name: 'Blaka Operations Admin',
      handle: '@blaka_admin',
      email: 'admin@blaka.co.za',
      phone: '+27 11 555 0199',
      location: 'Sandton, Gauteng',
      preferredCourier: 'The Courier Guy',
      avatar:
        'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=240&auto=format&fit=crop&q=80',
      bio: 'Blaka Trust, Safety & Marketplace Operations Administrator.',
      role: 'admin',
      itemsWonCount: 5,
      watchlistCount: 4,
      followingCount: 12,
      isSeller: true,
      isSellerVerified: true,
      emailVerified: true,
      buyerOnboardingCompleted: true,
      sellerOnboardingCompleted: true,
      sellerApplicationStatus: 'active_seller',
    },
  },
  {
    id: 'demo-buyer-thabo',
    role: 'buyer',
    label: 'Demo Buyer Account',
    badge: 'VERIFIED BUYER',
    email: 'buyer@blaka.co.za',
    password: 'BlakaBuyer2026!',
    handle: '@thabo_buyer',
    description: 'Registered buyer account — test live bidding, checkout, or converting from Buyer to Seller.',
    user: {
      id: 'demo-buyer-thabo',
      name: 'Thabo Ndlovu',
      handle: '@thabo_buyer',
      email: 'buyer@blaka.co.za',
      phone: '+27 76 555 0188',
      location: 'Johannesburg, Gauteng',
      preferredCourier: 'PUDO Smart Locker',
      avatar:
        'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=240&auto=format&fit=crop&q=80',
      bio: 'Sneaker collector & live auction bidder from Joburg.',
      role: 'buyer',
      itemsWonCount: 6,
      watchlistCount: 11,
      followingCount: 18,
      isSeller: false,
      isSellerVerified: false,
      emailVerified: true,
      buyerOnboardingCompleted: true,
      sellerOnboardingCompleted: false,
      sellerApplicationStatus: 'none',
      selectedCategories: ['education', 'fashion_beauty', 'tech_gaming'],
    },
  },
];

const DEMO_SESSION_KEY = 'blaka_demo_session_v1';

export function saveDemoSession(user: CurrentUser, role: UserRole) {
  try {
    sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify({ user, role }));
  } catch {
    // storage unavailable
  }
}

export function loadDemoSession(): { user: CurrentUser; role: UserRole } | null {
  try {
    const raw = sessionStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.user?.id && parsed?.role) {
      return parsed;
    }
  } catch {
    // ignore invalid json
  }
  return null;
}

export function clearDemoSession() {
  try {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function authenticateDemoAccount(
  identifier: string,
  password: string
): DemoAccountRecord | null {
  const cleanId = identifier.trim().toLowerCase().replace(/^@+/, '');
  const cleanPass = password.trim();
  return (
    DEMO_ACCOUNTS.find((acc) => {
      const bareHandle = acc.handle.toLowerCase().replace(/^@+/, '');
      const idMatch = cleanId === acc.email.toLowerCase() || cleanId === bareHandle;
      return idMatch && cleanPass === acc.password;
    }) || null
  );
}
