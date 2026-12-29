-- =========================================================================
-- BLAKA — NEON POSTGRESQL PRODUCTION SCHEMA
-- Stack: Clerk (Auth) + Neon (PostgreSQL) + Cloudflare R2 (Images) + Brevo (Email)
-- =========================================================================

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  clerk_user_id TEXT UNIQUE,
  email TEXT NOT NULL DEFAULT '',
  full_name TEXT NOT NULL DEFAULT '',
  handle TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'buyer',
  account_status TEXT NOT NULL DEFAULT 'Active',
  is_seller BOOLEAN NOT NULL DEFAULT FALSE,
  is_seller_verified BOOLEAN NOT NULL DEFAULT FALSE,
  email_verified BOOLEAN NOT NULL DEFAULT TRUE,
  buyer_onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  seller_onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  seller_application_status TEXT NOT NULL DEFAULT 'none',
  seller_application JSONB,
  storefront_config JSONB,
  storefront_banner TEXT DEFAULT '',
  verification_badge TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  location TEXT DEFAULT 'Johannesburg, ZA',
  selected_categories JSONB DEFAULT '[]'::jsonb,
  saved_addresses JSONB DEFAULT '[]'::jsonb,
  preferred_courier TEXT DEFAULT 'PUDO Locker',
  preferred_currency TEXT DEFAULT 'ZAR',
  notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  items_won_count INTEGER NOT NULL DEFAULT 0,
  watchlist_count INTEGER NOT NULL DEFAULT 0,
  following_count INTEGER NOT NULL DEFAULT 0,
  warning_strikes INTEGER NOT NULL DEFAULT 0,
  last_sign_in_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_handle ON users (LOWER(handle));
CREATE INDEX IF NOT EXISTS idx_users_email ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS inventory_items (
  id TEXT PRIMARY KEY,
  seller_id TEXT,
  seller_handle TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  category TEXT NOT NULL DEFAULT 'The Market',
  subcategory TEXT DEFAULT '',
  macro_category TEXT DEFAULT 'market_live',
  item_type TEXT NOT NULL DEFAULT 'Physical',
  listing_type TEXT NOT NULL DEFAULT 'sell-only',
  image_url TEXT DEFAULT '',
  description TEXT DEFAULT '',
  is_sold BOOLEAN NOT NULL DEFAULT FALSE,
  stock_type TEXT DEFAULT '1-of-1',
  stock_count INTEGER DEFAULT 1,
  is_pre_bid BOOLEAN DEFAULT FALSE,
  is_timed_auction BOOLEAN DEFAULT FALSE,
  starting_bid_zar NUMERIC(12, 2),
  reserve_price_zar NUMERIC(12, 2),
  timed_auction_end TIMESTAMPTZ,
  digital_download_url TEXT DEFAULT '',
  go_live_timing TEXT DEFAULT 'instant',
  scheduled_date TEXT DEFAULT '',
  scheduled_time TEXT DEFAULT '',
  scheduled_at TIMESTAMPTZ,
  auction_duration_seconds INTEGER DEFAULT 60,
  condition_grade TEXT DEFAULT '',
  attributes JSONB DEFAULT '{}'::jsonb,
  collections JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventory_seller ON inventory_items (LOWER(seller_handle));
CREATE INDEX IF NOT EXISTS idx_inventory_created ON inventory_items (created_at DESC);

CREATE TABLE IF NOT EXISTS live_streams (
  id TEXT PRIMARY KEY,
  seller_id TEXT,
  title TEXT NOT NULL,
  creator_name TEXT NOT NULL DEFAULT '',
  creator_handle TEXT NOT NULL DEFAULT '',
  creator_avatar TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'The Vault',
  subcategory TEXT DEFAULT '',
  macro_category TEXT DEFAULT 'vault',
  thumbnail_url TEXT DEFAULT '',
  viewer_count INTEGER NOT NULL DEFAULT 0,
  is_live BOOLEAN NOT NULL DEFAULT FALSE,
  agora_channel_name TEXT DEFAULT '',
  featured_drop BOOLEAN DEFAULT FALSE,
  is_official_vault BOOLEAN DEFAULT FALSE,
  scheduled_at TIMESTAMPTZ,
  current_item JSONB DEFAULT '{}'::jsonb,
  inventory JSONB DEFAULT '[]'::jsonb,
  stream_lots JSONB DEFAULT '[]'::jsonb,
  hype_boosts INTEGER NOT NULL DEFAULT 0,
  followers_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_live_streams_live ON live_streams (is_live, created_at DESC);

CREATE TABLE IF NOT EXISTS timed_auctions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  starting_bid_zar NUMERIC(12, 2) NOT NULL DEFAULT 0,
  current_bid_zar NUMERIC(12, 2) NOT NULL DEFAULT 0,
  reserve_price_zar NUMERIC(12, 2),
  highest_bidder TEXT DEFAULT '',
  highest_bidder_avatar TEXT DEFAULT '',
  bids_count INTEGER NOT NULL DEFAULT 0,
  start_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  end_time TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
  is_ended BOOLEAN NOT NULL DEFAULT FALSE,
  is_sold BOOLEAN NOT NULL DEFAULT FALSE,
  image_url TEXT DEFAULT '',
  macro_category TEXT DEFAULT 'vault',
  category TEXT DEFAULT 'The Vault',
  subcategory TEXT DEFAULT '',
  seller_id TEXT DEFAULT '',
  seller_name TEXT DEFAULT '',
  seller_handle TEXT DEFAULT '',
  seller_avatar TEXT DEFAULT '',
  seller_rating NUMERIC(3, 2) DEFAULT 5.0,
  condition TEXT DEFAULT 'Mint',
  is_digital BOOLEAN DEFAULT FALSE,
  digital_download_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bids (
  id TEXT PRIMARY KEY,
  stream_id TEXT,
  auction_id TEXT,
  item_id TEXT,
  bidder_id TEXT,
  bidder_handle TEXT NOT NULL,
  amount_zar NUMERIC(12, 2) NOT NULL,
  bid_type TEXT NOT NULL DEFAULT 'live',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bids_stream ON bids (stream_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bids_auction ON bids (auction_id, created_at DESC);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT UNIQUE NOT NULL,
  item_id TEXT,
  auction_id TEXT,
  stream_id TEXT,
  item_title TEXT NOT NULL,
  item_image_url TEXT DEFAULT '',
  buyer_id TEXT,
  buyer_name TEXT DEFAULT '',
  buyer_handle TEXT NOT NULL,
  seller_id TEXT,
  seller_name TEXT DEFAULT '',
  seller_handle TEXT NOT NULL,
  subtotal_zar NUMERIC(12, 2) NOT NULL DEFAULT 0,
  shipping_zar NUMERIC(12, 2) NOT NULL DEFAULT 0,
  escrow_fee_zar NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_zar NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'HELD_IN_ESCROW',
  carrier TEXT DEFAULT 'PUDO Smart Locker',
  shipping_address TEXT DEFAULT '',
  tracking_number TEXT DEFAULT '',
  locker_pin TEXT DEFAULT '',
  is_digital BOOLEAN DEFAULT FALSE,
  digital_download_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_buyer ON orders (LOWER(buyer_handle), created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_seller ON orders (LOWER(seller_handle), created_at DESC);

CREATE TABLE IF NOT EXISTS stream_chats (
  id TEXT PRIMARY KEY,
  stream_id TEXT NOT NULL,
  user_id TEXT DEFAULT '',
  username TEXT NOT NULL,
  text TEXT NOT NULL,
  is_system BOOLEAN DEFAULT FALSE,
  is_bid BOOLEAN DEFAULT FALSE,
  is_win BOOLEAN DEFAULT FALSE,
  bid_amount NUMERIC(12, 2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stream_chats_stream ON stream_chats (stream_id, created_at ASC);

CREATE TABLE IF NOT EXISTS direct_messages (
  id TEXT PRIMARY KEY,
  thread_key TEXT NOT NULL,
  sender_id TEXT DEFAULT '',
  sender_handle TEXT NOT NULL,
  recipient_handle TEXT NOT NULL,
  lot_title TEXT DEFAULT '',
  price_zar NUMERIC(12, 2) DEFAULT 0,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dm_thread ON direct_messages (thread_key, created_at ASC);

CREATE TABLE IF NOT EXISTS escrow_disputes (
  id TEXT PRIMARY KEY,
  transaction_id TEXT NOT NULL,
  buyer_name TEXT DEFAULT '',
  seller_name TEXT DEFAULT '',
  amount_zar NUMERIC(12, 2) NOT NULL DEFAULT 0,
  issue TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Under Mediation',
  opened_date TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS item_analytics (
  item_id TEXT PRIMARY KEY,
  seller_handle TEXT NOT NULL DEFAULT '',
  views INTEGER NOT NULL DEFAULT 0,
  storefront_views INTEGER NOT NULL DEFAULT 0,
  live_views INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  saves INTEGER NOT NULL DEFAULT 0,
  shares INTEGER NOT NULL DEFAULT 0,
  bids_count INTEGER NOT NULL DEFAULT 0,
  units_sold INTEGER NOT NULL DEFAULT 0,
  earnings_zar NUMERIC(12, 2) NOT NULL DEFAULT 0,
  escrow_pending_zar NUMERIC(12, 2) NOT NULL DEFAULT 0,
  daily_series JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_item_analytics_seller ON item_analytics (LOWER(seller_handle));

CREATE TABLE IF NOT EXISTS platform_reviews (
  id TEXT PRIMARY KEY,
  user_id TEXT DEFAULT '',
  author_name TEXT NOT NULL,
  author_handle TEXT DEFAULT '',
  author_role TEXT NOT NULL DEFAULT 'Buyer',
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  headline TEXT DEFAULT '',
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_platform_reviews_created ON platform_reviews (created_at DESC);

CREATE TABLE IF NOT EXISTS careers (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  department TEXT DEFAULT 'Operations',
  location TEXT DEFAULT 'Johannesburg, ZA',
  employment_type TEXT DEFAULT 'Full-time',
  description TEXT DEFAULT '',
  apply_email TEXT DEFAULT 'careers@blaka.co.za',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS help_faqs (
  id TEXT PRIMARY KEY,
  category TEXT DEFAULT 'General',
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS press_articles (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  publication TEXT DEFAULT 'Blaka Newsroom',
  published_date TEXT DEFAULT '',
  summary TEXT DEFAULT '',
  article_url TEXT DEFAULT '',
  cover_image_url TEXT DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  category TEXT DEFAULT 'General',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================================
-- PAYSTACK PAYMENTS, DIRECT BLAKA ACCOUNT WALLET LEDGER & MONDAY 00:00 PAYOUTS
-- Rules:
--   - donation & stream_ticket -> DIRECT_WALLET (no escrow, instant credit to user's Blaka account)
--   - item_purchase -> ESCROW (held until delivery confirmation, then released to wallet)
--   - Weekly payouts processed automatically every Monday 00:00 AM SAST (Sunday 22:00 UTC)
-- =========================================================================
CREATE TABLE IF NOT EXISTS paystack_transactions (
  id TEXT PRIMARY KEY,
  reference TEXT UNIQUE NOT NULL,
  payment_type TEXT NOT NULL,
  settlement_mode TEXT NOT NULL,
  payer_id TEXT DEFAULT '',
  payer_handle TEXT DEFAULT '',
  payer_email TEXT DEFAULT '',
  recipient_handle TEXT NOT NULL,
  stream_id TEXT DEFAULT '',
  item_id TEXT DEFAULT '',
  order_number TEXT DEFAULT '',
  amount_zar NUMERIC(12, 2) NOT NULL DEFAULT 0,
  escrow_fee_zar NUMERIC(12, 2) NOT NULL DEFAULT 0,
  net_to_recipient_zar NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  paystack_mode TEXT NOT NULL DEFAULT 'sandbox',
  channel TEXT DEFAULT '',
  metadata_json JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  verified_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_paystack_tx_recipient ON paystack_transactions (LOWER(recipient_handle), created_at DESC);
CREATE INDEX IF NOT EXISTS idx_paystack_tx_payer ON paystack_transactions (LOWER(payer_handle), created_at DESC);

CREATE TABLE IF NOT EXISTS wallet_ledger (
  id TEXT PRIMARY KEY,
  account_handle TEXT NOT NULL,
  entry_type TEXT NOT NULL,
  settlement_mode TEXT NOT NULL DEFAULT 'DIRECT_WALLET',
  amount_zar NUMERIC(12, 2) NOT NULL DEFAULT 0,
  reference TEXT UNIQUE NOT NULL,
  description TEXT DEFAULT '',
  payer_handle TEXT DEFAULT '',
  stream_id TEXT DEFAULT '',
  payout_batch_id TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'available',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wallet_ledger_account ON wallet_ledger (LOWER(account_handle), created_at DESC);

CREATE TABLE IF NOT EXISTS payout_batches (
  id TEXT PRIMARY KEY,
  scheduled_for TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  trigger_source TEXT NOT NULL DEFAULT 'cloudflare_cron',
  recipient_handle TEXT NOT NULL,
  bank_name TEXT DEFAULT '',
  account_last4 TEXT DEFAULT '',
  amount_zar NUMERIC(12, 2) NOT NULL DEFAULT 0,
  transfer_reference TEXT DEFAULT '',
  paystack_transfer_code TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'processed',
  entry_count INTEGER NOT NULL DEFAULT 0,
  note TEXT DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_payout_batches_recipient ON payout_batches (LOWER(recipient_handle), processed_at DESC);
