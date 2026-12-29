import crypto from 'crypto';
import {
  getNeonSql,
  ensureNeonSchema,
  isNeonConfigured,
  readLocalStore,
  writeLocalStore,
  normalizeHandle,
} from './neonDb';

// Helper to map Neon snake_case user row -> frontend CurrentUser / PlatformUser shape
export function mapUserRowToCurrentUser(row: any) {
  if (!row) return null;
  return {
    id: String(row.id),
    name: String(row.full_name || row.name || 'Blaka Member'),
    handle: normalizeHandle(row.handle),
    email: String(row.email || ''),
    phone: String(row.phone || ''),
    avatar: String(row.avatar_url || row.avatar || ''),
    role: (['buyer', 'seller', 'admin'].includes(String(row.role).toLowerCase())
      ? String(row.role).toLowerCase()
      : 'buyer') as 'buyer' | 'seller' | 'admin',
    itemsWonCount: Number(row.items_won_count || 0),
    watchlistCount: Number(row.watchlist_count || 0),
    followingCount: Number(row.following_count || 0),
    isSeller: Boolean(row.is_seller || row.role === 'seller' || row.role === 'admin'),
    isSellerVerified: Boolean(row.is_seller_verified),
    emailVerified: row.email_verified !== false,
    buyerOnboardingCompleted: Boolean(row.buyer_onboarding_completed),
    sellerOnboardingCompleted: Boolean(row.seller_onboarding_completed),
    sellerApplicationStatus: String(row.seller_application_status || 'none'),
    sellerApplication: row.seller_application || null,
    storefrontConfig: row.storefront_config || null,
    storefrontBanner: String(row.storefront_banner || ''),
    verificationBadge: String(row.verification_badge || ''),
    bio: String(row.bio || ''),
    location: String(row.location || 'Johannesburg, ZA'),
    selectedCategories: Array.isArray(row.selected_categories) ? row.selected_categories : [],
    savedAddresses: Array.isArray(row.saved_addresses) ? row.saved_addresses : [],
    preferredCourier: String(row.preferred_courier || 'PUDO Locker'),
    preferredCurrency: String(row.preferred_currency || 'ZAR'),
    notificationsEnabled: row.notifications_enabled !== false,
    accountStatus: String(row.account_status || 'Active'),
  };
}

export function mapUserRowToPlatformUser(row: any) {
  const roleLower = String(row.role || 'buyer').toLowerCase();
  const roleCap =
    roleLower === 'admin' ? 'Admin' : roleLower === 'seller' ? 'Seller' : 'Buyer';
  return {
    id: String(row.id),
    name: String(row.full_name || row.name || 'Blaka Member'),
    handle: normalizeHandle(row.handle),
    email: String(row.email || ''),
    phone: String(row.phone || ''),
    role: roleCap as 'Buyer' | 'Seller' | 'Admin',
    status: String(row.account_status || 'Active') as 'Active' | 'Suspended' | 'Banned',
    approvedSeller: Boolean(row.is_seller_verified || roleLower === 'seller'),
    avatar: String(row.avatar_url || row.avatar || ''),
    location: String(row.location || 'Johannesburg, ZA'),
    itemsBought: Number(row.items_won_count || 0),
    itemsSold: 0,
    verificationStatus: row.is_seller_verified
      ? 'Verified'
      : row.seller_application_status === 'pending_admin_review'
      ? 'Pending Review'
      : 'Unverified',
    warningStrikes: Number(row.warning_strikes || 0),
    emailVerified: row.email_verified !== false,
    buyerOnboardingCompleted: Boolean(row.buyer_onboarding_completed),
    sellerApplicationStatus: String(row.seller_application_status || 'none'),
    sellerOnboardingCompleted: Boolean(row.seller_onboarding_completed),
    sellerApplication: row.seller_application || null,
    verificationBadge: String(row.verification_badge || ''),
    bio: String(row.bio || ''),
    lastSignInAt: row.last_sign_in_at || row.updated_at || row.created_at,
  };
}

export function mapInventoryRow(row: any) {
  return {
    id: String(row.id),
    sellerHandle: normalizeHandle(row.seller_handle || row.sellerHandle),
    title: String(row.title || ''),
    price: Number(row.price || 0),
    category: String(row.category || 'The Market'),
    subcategory: String(row.subcategory || ''),
    macroCategory: String(row.macro_category || row.macroCategory || 'market_live'),
    type: (row.item_type === 'Digital' || row.type === 'Digital' ? 'Digital' : 'Physical') as
      | 'Physical'
      | 'Digital',
    listingType: (row.listing_type === 'auction' || row.listingType === 'auction'
      ? 'auction'
      : 'sell-only') as 'sell-only' | 'auction',
    imageUrl: String(row.image_url || row.imageUrl || ''),
    description: String(row.description || ''),
    isSold: Boolean(row.is_sold ?? row.isSold),
    stockType: (row.stock_type || row.stockType || '1-of-1') as '1-of-1' | 'Bulk',
    stockCount: Number(row.stock_count ?? row.stockCount ?? 1),
    isPreBid: Boolean(row.is_pre_bid ?? row.isPreBid),
    isPreBidAllowed: Boolean(row.is_pre_bid ?? row.isPreBidAllowed),
    isTimedAuction: Boolean(row.is_timed_auction ?? row.isTimedAuction),
    startingBidZAR:
      row.starting_bid_zar != null
        ? Number(row.starting_bid_zar)
        : row.startingBidZAR != null
        ? Number(row.startingBidZAR)
        : undefined,
    reservePriceZAR:
      row.reserve_price_zar != null
        ? Number(row.reserve_price_zar)
        : row.reservePriceZAR != null
        ? Number(row.reservePriceZAR)
        : undefined,
    timedAuctionEnd: row.timed_auction_end || row.timedAuctionEnd || undefined,
    digitalDownloadUrl: String(row.digital_download_url || row.digitalDownloadUrl || ''),
    goLiveTiming: (row.go_live_timing || row.goLiveTiming || 'instant') as
      | 'instant'
      | 'scheduled',
    scheduledDate: String(row.scheduled_date || row.scheduledDate || ''),
    scheduledTime: String(row.scheduled_time || row.scheduledTime || ''),
    scheduledAt: row.scheduled_at || row.scheduledAt || undefined,
    auctionDurationSeconds: Number(
      row.auction_duration_seconds ?? row.auctionDurationSeconds ?? 60
    ),
    conditionGrade: String(row.condition_grade || row.conditionGrade || ''),
    attributes: row.attributes && typeof row.attributes === 'object' ? row.attributes : {},
    collections: Array.isArray(row.collections) ? row.collections : [],
  };
}

export function mapStreamRow(row: any) {
  const curItem =
    row.current_item && typeof row.current_item === 'object'
      ? row.current_item
      : row.currentItem && typeof row.currentItem === 'object'
      ? row.currentItem
      : {
          id: `lot-${row.id}`,
          title: row.title || 'Featured Live Drop',
          startingBid: 100,
          currentBid: 100,
          highestBidder: '',
          timerSeconds: 45,
          isSold: false,
          imageUrl: row.thumbnail_url || row.thumbnailUrl || '',
          listingType: 'auction',
          biddingOpen: false,
          nextItem: null,
        };

  return {
    id: String(row.id),
    title: String(row.title || 'Live Show'),
    streamTitle: String(row.title || 'Live Show'),
    creatorName: String(row.creator_name || row.creatorName || 'Blaka Seller'),
    creatorHandle: normalizeHandle(row.creator_handle || row.creatorHandle),
    creatorAvatar: String(row.creator_avatar || row.creatorAvatar || ''),
    category: String(row.category || 'The Vault'),
    subcategory: String(row.subcategory || ''),
    macroCategory: String(row.macro_category || row.macroCategory || 'vault'),
    thumbnailUrl: String(row.thumbnail_url || row.thumbnailUrl || ''),
    viewerCount: Number(row.viewer_count ?? row.viewerCount ?? 0),
    isLive: Boolean(row.is_live ?? row.isLive),
    agoraChannelName: String(row.agora_channel_name || row.agoraChannelName || row.id),
    featuredDrop: Boolean(row.featured_drop ?? row.featuredDrop),
    isOfficialVault: Boolean(row.is_official_vault ?? row.isOfficialVault),
    scheduledAt: row.scheduled_at || row.scheduledAt || undefined,
    currentItem: curItem,
    inventory: Array.isArray(row.inventory) ? row.inventory : [],
    streamLots: Array.isArray(row.stream_lots)
      ? row.stream_lots
      : Array.isArray(row.streamLots)
      ? row.streamLots
      : [],
    hypeBoosts: Number(row.hype_boosts ?? row.hypeBoosts ?? 0),
    followersCount: Number(row.followers_count ?? row.followersCount ?? 0),
  };
}

export function mapTimedAuctionRow(row: any) {
  return {
    id: String(row.id),
    title: String(row.title || ''),
    description: String(row.description || ''),
    startingBidZAR: Number(row.starting_bid_zar ?? row.startingBidZAR ?? 0),
    currentBidZAR: Number(row.current_bid_zar ?? row.currentBidZAR ?? 0),
    reservePriceZAR:
      row.reserve_price_zar != null
        ? Number(row.reserve_price_zar)
        : row.reservePriceZAR != null
        ? Number(row.reservePriceZAR)
        : undefined,
    highestBidder: String(row.highest_bidder ?? row.highestBidder ?? ''),
    highestBidderAvatar: String(row.highest_bidder_avatar ?? row.highestBidderAvatar ?? ''),
    bidsCount: Number(row.bids_count ?? row.bidsCount ?? 0),
    startTime: row.start_time || row.startTime || new Date().toISOString(),
    endTime:
      row.end_time ||
      row.endTime ||
      new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    isEnded: Boolean(row.is_ended ?? row.isEnded),
    isSold: Boolean(row.is_sold ?? row.isSold),
    imageUrl: String(row.image_url ?? row.imageUrl ?? ''),
    macroCategory: String(row.macro_category ?? row.macroCategory ?? 'vault'),
    category: String(row.category ?? 'The Vault'),
    subcategory: String(row.subcategory ?? ''),
    sellerId: String(row.seller_id ?? row.sellerId ?? ''),
    sellerName: String(row.seller_name ?? row.sellerName ?? 'Seller'),
    sellerHandle: normalizeHandle(row.seller_handle ?? row.sellerHandle),
    sellerAvatar: String(row.seller_avatar ?? row.sellerAvatar ?? ''),
    sellerRating: Number(row.seller_rating ?? row.sellerRating ?? 5.0),
    condition: String(row.condition ?? 'Mint'),
    isDigital: Boolean(row.is_digital ?? row.isDigital),
    digitalDownloadUrl: String(row.digital_download_url ?? row.digitalDownloadUrl ?? ''),
  };
}

// =========================================================================
// REPOSITORY METHODS (Neon PostgreSQL + Local JSON Fallback)
// =========================================================================

async function withNeon<T>(
  neonFn: (sql: NonNullable<ReturnType<typeof getNeonSql>>) => Promise<T>,
  fallbackFn: () => T | Promise<T>
): Promise<T> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getNeonSql();
    if (sql) {
      return neonFn(sql);
    }
  }
  return fallbackFn();
}

export const repo = {
  // ---------------- USERS / PROFILES ----------------
  async upsertUserFromAuthWithStatus(auth: {
    userId: string;
    email: string;
    fullName: string;
    handle: string;
    avatarUrl?: string;
    isAdmin?: boolean;
  }): Promise<{ user: any; isNew: boolean }> {
    const cleanHandle = normalizeHandle(auth.handle);
    const cleanEmail = String(auth.email || '').trim().toLowerCase();
    const primaryAdminEmail = String(process.env.ADMIN_EMAIL || 'tr16945@gmail.com')
      .trim()
      .toLowerCase();
    const isAdminEffective = Boolean(
      auth.isAdmin ||
        cleanHandle === '@tr16945' ||
        (cleanEmail && cleanEmail === primaryAdminEmail)
    );
    const defaultRole = isAdminEffective ? 'admin' : 'buyer';

    return withNeon(
      async (sql) => {
        const existing = await sql`
          SELECT * FROM users
          WHERE id = ${auth.userId}
             OR clerk_user_id = ${auth.userId}
             OR (${cleanEmail} <> '' AND LOWER(email) = ${cleanEmail})
             OR (${isAdminEffective} AND LOWER(handle) IN ('@tr16945', 'tr16945'))
          ORDER BY CASE WHEN clerk_user_id = ${auth.userId} OR id = ${auth.userId} THEN 0 ELSE 1 END
          LIMIT 1
        `;
        if (existing.length > 0) {
          const row = existing[0];
          const updated = await sql`
            UPDATE users
            SET
              clerk_user_id = COALESCE(NULLIF(${auth.userId}, ''), clerk_user_id),
              email = COALESCE(NULLIF(${cleanEmail}, ''), email),
              avatar_url = COALESCE(NULLIF(${auth.avatarUrl || ''}, ''), avatar_url),
              role = CASE WHEN ${isAdminEffective} THEN 'admin' ELSE role END,
              is_seller = CASE WHEN ${isAdminEffective} THEN TRUE ELSE is_seller END,
              is_seller_verified = CASE WHEN ${isAdminEffective} THEN TRUE ELSE is_seller_verified END,
              buyer_onboarding_completed = CASE WHEN ${isAdminEffective} THEN TRUE ELSE buyer_onboarding_completed END,
              seller_onboarding_completed = CASE WHEN ${isAdminEffective} THEN TRUE ELSE seller_onboarding_completed END,
              seller_application_status = CASE WHEN ${isAdminEffective} THEN 'active_seller' ELSE seller_application_status END,
              verification_badge = CASE WHEN ${isAdminEffective} AND COALESCE(verification_badge, '') = '' THEN 'Blaka Admin' ELSE verification_badge END,
              last_sign_in_at = NOW(),
              updated_at = NOW()
            WHERE id = ${row.id}
            RETURNING *
          `;
          return { user: updated[0] || row, isNew: false };
        }
        const inserted = await sql`
          INSERT INTO users (
            id, clerk_user_id, email, full_name, handle, avatar_url, role,
            is_seller, is_seller_verified, email_verified,
            buyer_onboarding_completed, seller_onboarding_completed,
            seller_application_status, verification_badge
          )
          VALUES (
            ${auth.userId}, ${auth.userId}, ${cleanEmail}, ${auth.fullName}, ${cleanHandle},
            ${auth.avatarUrl || ''}, ${defaultRole}, ${isAdminEffective}, ${isAdminEffective}, TRUE,
            ${isAdminEffective}, ${isAdminEffective},
            ${isAdminEffective ? 'active_seller' : 'none'},
            ${isAdminEffective ? 'Blaka Admin' : ''}
          )
          RETURNING *
        `;
        return { user: inserted[0], isNew: true };
      },
      () => {
        const store = readLocalStore();
        const existing =
          store.users[auth.userId] ||
          Object.values(store.users).find(
            (u: any) =>
              (cleanEmail && String(u.email || '').toLowerCase() === cleanEmail) ||
              (isAdminEffective && normalizeHandle(u.handle) === '@tr16945')
          );
        if (existing) {
          existing.clerk_user_id = auth.userId;
          existing.email = cleanEmail || existing.email;
          if (auth.avatarUrl) existing.avatar_url = auth.avatarUrl;
          if (isAdminEffective) {
            existing.role = 'admin';
            existing.is_seller = true;
            existing.is_seller_verified = true;
            existing.buyer_onboarding_completed = true;
            existing.seller_onboarding_completed = true;
            existing.seller_application_status = 'active_seller';
            if (!existing.verification_badge) existing.verification_badge = 'Blaka Admin';
          }
          existing.last_sign_in_at = new Date().toISOString();
          existing.updated_at = new Date().toISOString();
          store.users[existing.id] = existing;
          writeLocalStore(store);
          return { user: existing, isNew: false };
        }
        const created = {
          id: auth.userId,
          clerk_user_id: auth.userId,
          email: cleanEmail,
          full_name: auth.fullName || 'Blaka Member',
          handle: cleanHandle,
          phone: '',
          avatar_url: auth.avatarUrl || '',
          role: defaultRole,
          account_status: 'Active',
          is_seller: isAdminEffective,
          is_seller_verified: isAdminEffective,
          email_verified: true,
          buyer_onboarding_completed: isAdminEffective,
          seller_onboarding_completed: isAdminEffective,
          seller_application_status: isAdminEffective ? 'active_seller' : 'none',
          seller_application: null,
          storefront_config: null,
          storefront_banner: '',
          verification_badge: isAdminEffective ? 'Blaka Admin' : '',
          bio: '',
          location: 'Johannesburg, ZA',
          selected_categories: [],
          saved_addresses: [],
          preferred_courier: 'PUDO Locker',
          preferred_currency: 'ZAR',
          notifications_enabled: true,
          items_won_count: 0,
          watchlist_count: 0,
          following_count: 0,
          warning_strikes: 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          last_sign_in_at: new Date().toISOString(),
        };
        store.users[auth.userId] = created;
        writeLocalStore(store);
        return { user: created, isNew: true };
      }
    );
  },

  async upsertUserFromAuth(auth: {
    userId: string;
    email: string;
    fullName: string;
    handle: string;
    avatarUrl?: string;
    isAdmin?: boolean;
  }) {
    const { user } = await this.upsertUserFromAuthWithStatus(auth);
    return user;
  },

  async getUserById(userId: string) {
    return withNeon(
      async (sql) => {
        const rows = await sql`SELECT * FROM users WHERE id = ${userId} OR clerk_user_id = ${userId} LIMIT 1`;
        return rows[0] || null;
      },
      () => readLocalStore().users[userId] || null
    );
  },

  async getUserByHandleOrId(identifier: string) {
    const raw = String(identifier || '').trim();
    const norm = normalizeHandle(raw);
    const bare = norm.replace(/^@/, '');
    return withNeon(
      async (sql) => {
        const rows = await sql`
          SELECT * FROM users
          WHERE id = ${raw}
             OR LOWER(handle) = ${norm}
             OR LOWER(REPLACE(handle, '@', '')) = ${bare}
             OR LOWER(full_name) = ${raw.toLowerCase()}
          LIMIT 1
        `;
        return rows[0] || null;
      },
      () => {
        const users = Object.values(readLocalStore().users);
        return (
          users.find(
            (u: any) =>
              u.id === raw ||
              normalizeHandle(u.handle) === norm ||
              normalizeHandle(u.handle).replace(/^@/, '') === bare ||
              String(u.full_name || '').toLowerCase() === raw.toLowerCase()
          ) || null
        );
      }
    );
  },

  async listUsers() {
    return withNeon(
      async (sql) => sql`SELECT * FROM users ORDER BY created_at DESC`,
      () => Object.values(readLocalStore().users)
    );
  },

  async updateUser(userId: string, patch: Record<string, any>) {
    return withNeon(
      async (sql) => {
        const current = await this.getUserById(userId);
        if (!current) return null;
        const merged = { ...current, ...patch, updated_at: new Date().toISOString() };
        const rows = await sql`
          UPDATE users SET
            full_name = ${merged.full_name ?? current.full_name},
            handle = ${normalizeHandle(merged.handle ?? current.handle)},
            phone = ${merged.phone ?? current.phone ?? ''},
            avatar_url = ${merged.avatar_url ?? current.avatar_url ?? ''},
            role = ${merged.role ?? current.role ?? 'buyer'},
            account_status = ${merged.account_status ?? current.account_status ?? 'Active'},
            is_seller = ${Boolean(merged.is_seller)},
            is_seller_verified = ${Boolean(merged.is_seller_verified)},
            email_verified = ${merged.email_verified !== false},
            buyer_onboarding_completed = ${Boolean(merged.buyer_onboarding_completed)},
            seller_onboarding_completed = ${Boolean(merged.seller_onboarding_completed)},
            seller_application_status = ${merged.seller_application_status ?? current.seller_application_status ?? 'none'},
            seller_application = ${merged.seller_application ? JSON.stringify(merged.seller_application) : null}::jsonb,
            storefront_config = ${merged.storefront_config ? JSON.stringify(merged.storefront_config) : null}::jsonb,
            storefront_banner = ${merged.storefront_banner ?? current.storefront_banner ?? ''},
            verification_badge = ${merged.verification_badge ?? current.verification_badge ?? ''},
            bio = ${merged.bio ?? current.bio ?? ''},
            location = ${merged.location ?? current.location ?? 'Johannesburg, ZA'},
            selected_categories = ${JSON.stringify(merged.selected_categories ?? current.selected_categories ?? [])}::jsonb,
            saved_addresses = ${JSON.stringify(merged.saved_addresses ?? current.saved_addresses ?? [])}::jsonb,
            preferred_courier = ${merged.preferred_courier ?? current.preferred_courier ?? 'PUDO Locker'},
            preferred_currency = ${merged.preferred_currency ?? current.preferred_currency ?? 'ZAR'},
            notifications_enabled = ${merged.notifications_enabled !== false},
            warning_strikes = ${Number(merged.warning_strikes ?? current.warning_strikes ?? 0)},
            updated_at = NOW()
          WHERE id = ${current.id}
          RETURNING *
        `;
        return rows[0] || merged;
      },
      () => {
        const store = readLocalStore();
        const current = store.users[userId];
        if (!current) return null;
        const merged = {
          ...current,
          ...patch,
          ...(patch.handle ? { handle: normalizeHandle(patch.handle) } : {}),
          updated_at: new Date().toISOString(),
        };
        store.users[userId] = merged;
        writeLocalStore(store);
        return merged;
      }
    );
  },

  async deleteUser(userId: string) {
    return withNeon(
      async (sql) => {
        await sql`DELETE FROM users WHERE id = ${userId} OR clerk_user_id = ${userId}`;
        return true;
      },
      () => {
        const store = readLocalStore();
        delete store.users[userId];
        writeLocalStore(store);
        return true;
      }
    );
  },

  // ---------------- INVENTORY ITEMS ----------------
  async listInventory(sellerHandle?: string) {
    const cleanSeller = sellerHandle ? normalizeHandle(sellerHandle) : '';
    return withNeon(
      async (sql) => {
        const rows = cleanSeller
          ? await sql`SELECT * FROM inventory_items WHERE LOWER(seller_handle) = ${cleanSeller} ORDER BY created_at DESC`
          : await sql`SELECT * FROM inventory_items ORDER BY created_at DESC`;
        return rows.map(mapInventoryRow);
      },
      () => {
        const items = Object.values(readLocalStore().inventory_items).map(mapInventoryRow);
        const filtered = cleanSeller
          ? items.filter((i) => normalizeHandle(i.sellerHandle) === cleanSeller)
          : items;
        return filtered.reverse();
      }
    );
  },

  async saveInventoryItem(item: Record<string, any>) {
    const id = String(item.id || `item-${crypto.randomUUID().slice(0, 8)}`);
    const mapped = mapInventoryRow({ ...item, id });
    return withNeon(
      async (sql) => {
        const rows = await sql`
          INSERT INTO inventory_items (
            id, seller_id, seller_handle, title, price, category, subcategory, macro_category,
            item_type, listing_type, image_url, description, is_sold, stock_type, stock_count,
            is_pre_bid, is_timed_auction, starting_bid_zar, reserve_price_zar, timed_auction_end,
            digital_download_url, go_live_timing, scheduled_date, scheduled_time, scheduled_at,
            auction_duration_seconds, condition_grade, attributes, collections, updated_at
          ) VALUES (
            ${mapped.id}, ${item.sellerId || null}, ${mapped.sellerHandle}, ${mapped.title},
            ${mapped.price}, ${mapped.category}, ${mapped.subcategory || ''}, ${mapped.macroCategory || 'market_live'},
            ${mapped.type}, ${mapped.listingType || 'sell-only'}, ${mapped.imageUrl}, ${mapped.description || ''},
            ${Boolean(mapped.isSold)}, ${mapped.stockType || '1-of-1'}, ${Number(mapped.stockCount || 1)},
            ${Boolean(mapped.isPreBid)}, ${Boolean(mapped.isTimedAuction)},
            ${mapped.startingBidZAR ?? null}, ${mapped.reservePriceZAR ?? null},
            ${mapped.timedAuctionEnd || null}, ${mapped.digitalDownloadUrl || ''},
            ${mapped.goLiveTiming || 'instant'}, ${mapped.scheduledDate || ''}, ${mapped.scheduledTime || ''},
            ${mapped.scheduledAt || null}, ${Number(mapped.auctionDurationSeconds || 60)},
            ${mapped.conditionGrade || ''}, ${JSON.stringify(mapped.attributes || {})}::jsonb,
            ${JSON.stringify(mapped.collections || [])}::jsonb, NOW()
          )
          ON CONFLICT (id) DO UPDATE SET
            title = EXCLUDED.title,
            price = EXCLUDED.price,
            category = EXCLUDED.category,
            subcategory = EXCLUDED.subcategory,
            macro_category = EXCLUDED.macro_category,
            item_type = EXCLUDED.item_type,
            listing_type = EXCLUDED.listing_type,
            image_url = EXCLUDED.image_url,
            description = EXCLUDED.description,
            is_sold = EXCLUDED.is_sold,
            stock_type = EXCLUDED.stock_type,
            stock_count = EXCLUDED.stock_count,
            is_pre_bid = EXCLUDED.is_pre_bid,
            is_timed_auction = EXCLUDED.is_timed_auction,
            starting_bid_zar = EXCLUDED.starting_bid_zar,
            reserve_price_zar = EXCLUDED.reserve_price_zar,
            timed_auction_end = EXCLUDED.timed_auction_end,
            digital_download_url = EXCLUDED.digital_download_url,
            go_live_timing = EXCLUDED.go_live_timing,
            scheduled_date = EXCLUDED.scheduled_date,
            scheduled_time = EXCLUDED.scheduled_time,
            scheduled_at = EXCLUDED.scheduled_at,
            auction_duration_seconds = EXCLUDED.auction_duration_seconds,
            condition_grade = EXCLUDED.condition_grade,
            attributes = EXCLUDED.attributes,
            collections = EXCLUDED.collections,
            updated_at = NOW()
          RETURNING *
        `;
        return mapInventoryRow(rows[0]);
      },
      () => {
        const store = readLocalStore();
        store.inventory_items[mapped.id] = {
          ...mapped,
          created_at: store.inventory_items[mapped.id]?.created_at || new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        writeLocalStore(store);
        return mapped;
      }
    );
  },

  async deleteInventoryItem(itemId: string) {
    return withNeon(
      async (sql) => {
        await sql`DELETE FROM inventory_items WHERE id = ${itemId}`;
        return true;
      },
      () => {
        const store = readLocalStore();
        delete store.inventory_items[itemId];
        writeLocalStore(store);
        return true;
      }
    );
  },

  // ---------------- LIVE STREAMS ----------------
  async listStreams() {
    return withNeon(
      async (sql) => {
        const rows = await sql`SELECT * FROM live_streams ORDER BY is_live DESC, created_at DESC`;
        return rows.map(mapStreamRow);
      },
      () => {
        return Object.values(readLocalStore().live_streams)
          .map(mapStreamRow)
          .sort((a, b) => Number(b.isLive) - Number(a.isLive));
      }
    );
  },

  async getStreamById(streamId: string) {
    return withNeon(
      async (sql) => {
        const rows = await sql`
          SELECT * FROM live_streams WHERE id = ${streamId} OR agora_channel_name = ${streamId} LIMIT 1
        `;
        return rows[0] ? mapStreamRow(rows[0]) : null;
      },
      () => {
        const streams = Object.values(readLocalStore().live_streams);
        const found = streams.find(
          (s: any) => s.id === streamId || s.agoraChannelName === streamId || s.agora_channel_name === streamId
        );
        return found ? mapStreamRow(found) : null;
      }
    );
  },

  async saveStream(stream: Record<string, any>) {
    const id = String(stream.id || `stream-${crypto.randomUUID().slice(0, 8)}`);
    const mapped = mapStreamRow({ ...stream, id });
    return withNeon(
      async (sql) => {
        const rows = await sql`
          INSERT INTO live_streams (
            id, seller_id, title, creator_name, creator_handle, creator_avatar,
            category, subcategory, macro_category, thumbnail_url, viewer_count,
            is_live, agora_channel_name, featured_drop, is_official_vault,
            scheduled_at, current_item, inventory, stream_lots, hype_boosts, followers_count, updated_at
          ) VALUES (
            ${mapped.id}, ${stream.sellerId || null}, ${mapped.title}, ${mapped.creatorName},
            ${mapped.creatorHandle}, ${mapped.creatorAvatar}, ${mapped.category},
            ${mapped.subcategory || ''}, ${mapped.macroCategory || 'vault'},
            ${mapped.thumbnailUrl}, ${Number(mapped.viewerCount || 0)}, ${Boolean(mapped.isLive)},
            ${mapped.agoraChannelName || mapped.id}, ${Boolean(mapped.featuredDrop)},
            ${Boolean(mapped.isOfficialVault)}, ${mapped.scheduledAt || null},
            ${JSON.stringify(mapped.currentItem || {})}::jsonb,
            ${JSON.stringify(mapped.inventory || [])}::jsonb,
            ${JSON.stringify(mapped.streamLots || [])}::jsonb,
            ${Number(mapped.hypeBoosts || 0)}, ${Number(mapped.followersCount || 0)}, NOW()
          )
          ON CONFLICT (id) DO UPDATE SET
            title = EXCLUDED.title,
            creator_name = EXCLUDED.creator_name,
            creator_handle = EXCLUDED.creator_handle,
            creator_avatar = EXCLUDED.creator_avatar,
            category = EXCLUDED.category,
            subcategory = EXCLUDED.subcategory,
            macro_category = EXCLUDED.macro_category,
            thumbnail_url = EXCLUDED.thumbnail_url,
            viewer_count = EXCLUDED.viewer_count,
            is_live = EXCLUDED.is_live,
            agora_channel_name = EXCLUDED.agora_channel_name,
            scheduled_at = EXCLUDED.scheduled_at,
            current_item = EXCLUDED.current_item,
            inventory = EXCLUDED.inventory,
            stream_lots = EXCLUDED.stream_lots,
            hype_boosts = EXCLUDED.hype_boosts,
            updated_at = NOW()
          RETURNING *
        `;
        return mapStreamRow(rows[0]);
      },
      () => {
        const store = readLocalStore();
        store.live_streams[mapped.id] = {
          ...mapped,
          created_at: store.live_streams[mapped.id]?.created_at || new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        writeLocalStore(store);
        return mapped;
      }
    );
  },

  async deleteStream(streamId: string) {
    return withNeon(
      async (sql) => {
        await sql`DELETE FROM live_streams WHERE id = ${streamId}`;
        return true;
      },
      () => {
        const store = readLocalStore();
        delete store.live_streams[streamId];
        writeLocalStore(store);
        return true;
      }
    );
  },

  // ---------------- TIMED AUCTIONS ----------------
  async listTimedAuctions() {
    return withNeon(
      async (sql) => {
        const rows = await sql`SELECT * FROM timed_auctions ORDER BY created_at DESC`;
        return rows.map(mapTimedAuctionRow);
      },
      () => Object.values(readLocalStore().timed_auctions).map(mapTimedAuctionRow).reverse()
    );
  },

  async saveTimedAuction(auction: Record<string, any>) {
    const id = String(auction.id || `ta-${crypto.randomUUID().slice(0, 8)}`);
    const mapped = mapTimedAuctionRow({ ...auction, id });
    return withNeon(
      async (sql) => {
        const rows = await sql`
          INSERT INTO timed_auctions (
            id, title, description, starting_bid_zar, current_bid_zar, reserve_price_zar,
            highest_bidder, highest_bidder_avatar, bids_count, start_time, end_time,
            is_ended, is_sold, image_url, macro_category, category, subcategory,
            seller_id, seller_name, seller_handle, seller_avatar, seller_rating,
            condition, is_digital, digital_download_url, updated_at
          ) VALUES (
            ${mapped.id}, ${mapped.title}, ${mapped.description}, ${mapped.startingBidZAR},
            ${mapped.currentBidZAR}, ${mapped.reservePriceZAR ?? null},
            ${mapped.highestBidder || ''}, ${mapped.highestBidderAvatar || ''},
            ${mapped.bidsCount}, ${mapped.startTime}, ${mapped.endTime},
            ${mapped.isEnded}, ${mapped.isSold}, ${mapped.imageUrl},
            ${mapped.macroCategory}, ${mapped.category}, ${mapped.subcategory},
            ${mapped.sellerId}, ${mapped.sellerName}, ${mapped.sellerHandle},
            ${mapped.sellerAvatar}, ${mapped.sellerRating}, ${mapped.condition},
            ${Boolean(mapped.isDigital)}, ${mapped.digitalDownloadUrl || ''}, NOW()
          )
          ON CONFLICT (id) DO UPDATE SET
            current_bid_zar = EXCLUDED.current_bid_zar,
            highest_bidder = EXCLUDED.highest_bidder,
            bids_count = EXCLUDED.bids_count,
            is_ended = EXCLUDED.is_ended,
            is_sold = EXCLUDED.is_sold,
            updated_at = NOW()
          RETURNING *
        `;
        return mapTimedAuctionRow(rows[0]);
      },
      () => {
        const store = readLocalStore();
        store.timed_auctions[mapped.id] = mapped;
        writeLocalStore(store);
        return mapped;
      }
    );
  },

  // ---------------- BIDS ----------------
  async recordBid(bid: {
    streamId?: string;
    auctionId?: string;
    itemId?: string;
    bidderId?: string;
    bidderHandle: string;
    amountZar: number;
    bidType?: string;
  }) {
    const id = `bid-${crypto.randomUUID().slice(0, 10)}`;
    const record = {
      id,
      stream_id: bid.streamId || null,
      auction_id: bid.auctionId || null,
      item_id: bid.itemId || null,
      bidder_id: bid.bidderId || null,
      bidder_handle: normalizeHandle(bid.bidderHandle),
      amount_zar: Number(bid.amountZar),
      bid_type: bid.bidType || 'live',
      created_at: new Date().toISOString(),
    };

    return withNeon(
      async (sql) => {
        await sql`
          INSERT INTO bids (id, stream_id, auction_id, item_id, bidder_id, bidder_handle, amount_zar, bid_type)
          VALUES (
            ${record.id}, ${record.stream_id}, ${record.auction_id}, ${record.item_id},
            ${record.bidder_id}, ${record.bidder_handle}, ${record.amount_zar}, ${record.bid_type}
          )
        `;
        return record;
      },
      () => {
        const store = readLocalStore();
        store.bids.unshift(record);
        if (store.bids.length > 500) store.bids.length = 500;
        writeLocalStore(store);
        return record;
      }
    );
  },

  // ---------------- ORDERS ----------------
  async listOrders(filter?: { buyerHandle?: string; sellerHandle?: string }) {
    const buyerNorm = filter?.buyerHandle ? normalizeHandle(filter.buyerHandle) : '';
    const sellerNorm = filter?.sellerHandle ? normalizeHandle(filter.sellerHandle) : '';
    return withNeon(
      async (sql) => {
        if (buyerNorm) {
          return sql`SELECT * FROM orders WHERE LOWER(buyer_handle) = ${buyerNorm} ORDER BY created_at DESC`;
        }
        if (sellerNorm) {
          return sql`SELECT * FROM orders WHERE LOWER(seller_handle) = ${sellerNorm} ORDER BY created_at DESC`;
        }
        return sql`SELECT * FROM orders ORDER BY created_at DESC`;
      },
      () => {
        let rows = Object.values(readLocalStore().orders);
        if (buyerNorm) {
          rows = rows.filter((o: any) => normalizeHandle(o.buyer_handle) === buyerNorm);
        }
        if (sellerNorm) {
          rows = rows.filter((o: any) => normalizeHandle(o.seller_handle) === sellerNorm);
        }
        return rows.sort((a: any, b: any) =>
          String(b.created_at || '').localeCompare(String(a.created_at || ''))
        );
      }
    );
  },

  async saveOrder(order: Record<string, any>) {
    const id = String(order.id || `ord-${crypto.randomUUID().slice(0, 8)}`);
    const orderNumber = String(order.order_number || order.orderNumber || `BLK-${Date.now().toString().slice(-6)}`);
    const record = {
      id,
      order_number: orderNumber,
      item_id: order.item_id || order.itemId || null,
      auction_id: order.auction_id || order.auctionId || null,
      stream_id: order.stream_id || order.streamId || null,
      item_title: String(order.item_title || order.itemTitle || 'Blaka Lot'),
      item_image_url: String(order.item_image_url || order.itemImageUrl || ''),
      buyer_id: order.buyer_id || order.buyerId || null,
      buyer_name: String(order.buyer_name || order.buyerName || 'Buyer'),
      buyer_handle: normalizeHandle(order.buyer_handle || order.buyerHandle),
      seller_id: order.seller_id || order.sellerId || null,
      seller_name: String(order.seller_name || order.sellerName || 'Seller'),
      seller_handle: normalizeHandle(order.seller_handle || order.sellerHandle),
      subtotal_zar: Number(order.subtotal_zar ?? order.subtotalZAR ?? order.total_zar ?? 0),
      shipping_zar: Number(order.shipping_zar ?? order.shippingZAR ?? 0),
      escrow_fee_zar: Number(order.escrow_fee_zar ?? order.escrowFeeZAR ?? 0),
      total_zar: Number(order.total_zar ?? order.totalZAR ?? 0),
      status: String(order.status || 'HELD_IN_ESCROW'),
      carrier: String(order.carrier || 'PUDO Smart Locker'),
      shipping_address: String(order.shipping_address || order.shippingAddressOrLocker || ''),
      tracking_number: String(order.tracking_number || order.trackingNumber || ''),
      locker_pin: String(order.locker_pin || order.lockerPin || ''),
      is_digital: Boolean(order.is_digital ?? order.isDigital),
      digital_download_url: String(order.digital_download_url || order.digitalDownloadUrl || ''),
      created_at: order.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    return withNeon(
      async (sql) => {
        const rows = await sql`
          INSERT INTO orders (
            id, order_number, item_id, auction_id, stream_id, item_title, item_image_url,
            buyer_id, buyer_name, buyer_handle, seller_id, seller_name, seller_handle,
            subtotal_zar, shipping_zar, escrow_fee_zar, total_zar, status, carrier,
            shipping_address, tracking_number, locker_pin, is_digital, digital_download_url
          ) VALUES (
            ${record.id}, ${record.order_number}, ${record.item_id}, ${record.auction_id},
            ${record.stream_id}, ${record.item_title}, ${record.item_image_url},
            ${record.buyer_id}, ${record.buyer_name}, ${record.buyer_handle},
            ${record.seller_id}, ${record.seller_name}, ${record.seller_handle},
            ${record.subtotal_zar}, ${record.shipping_zar}, ${record.escrow_fee_zar},
            ${record.total_zar}, ${record.status}, ${record.carrier},
            ${record.shipping_address}, ${record.tracking_number}, ${record.locker_pin},
            ${record.is_digital}, ${record.digital_download_url}
          )
          ON CONFLICT (order_number) DO UPDATE SET
            status = EXCLUDED.status,
            tracking_number = EXCLUDED.tracking_number,
            updated_at = NOW()
          RETURNING *
        `;
        return rows[0] || record;
      },
      () => {
        const store = readLocalStore();
        store.orders[record.order_number] = record;
        writeLocalStore(store);
        return record;
      }
    );
  },

  async updateOrderByNumber(orderNumber: string, patch: { status?: string; trackingNumber?: string }) {
    return withNeon(
      async (sql) => {
        const existing = await sql`SELECT * FROM orders WHERE order_number = ${orderNumber} OR id = ${orderNumber} LIMIT 1`;
        if (!existing.length) return null;
        const row = existing[0];
        const rows = await sql`
          UPDATE orders SET
            status = ${patch.status || row.status},
            tracking_number = ${patch.trackingNumber !== undefined ? patch.trackingNumber : row.tracking_number},
            updated_at = NOW()
          WHERE id = ${row.id}
          RETURNING *
        `;
        return rows[0] || null;
      },
      () => {
        const store = readLocalStore();
        const found =
          store.orders[orderNumber] ||
          Object.values(store.orders).find((o: any) => o.id === orderNumber || o.order_number === orderNumber);
        if (!found) return null;
        if (patch.status) found.status = patch.status;
        if (patch.trackingNumber !== undefined) found.tracking_number = patch.trackingNumber;
        found.updated_at = new Date().toISOString();
        store.orders[found.order_number] = found;
        writeLocalStore(store);
        return found;
      }
    );
  },

  async deleteOrder(orderIdOrNumber: string) {
    return withNeon(
      async (sql) => {
        await sql`DELETE FROM orders WHERE id = ${orderIdOrNumber} OR order_number = ${orderIdOrNumber}`;
        return true;
      },
      () => {
        const store = readLocalStore();
        for (const [k, v] of Object.entries(store.orders)) {
          if (k === orderIdOrNumber || (v as any)?.id === orderIdOrNumber || (v as any)?.order_number === orderIdOrNumber) {
            delete store.orders[k];
          }
        }
        writeLocalStore(store);
        return true;
      }
    );
  },

  // ---------------- STREAM CHATS ----------------
  async listStreamChats(streamId: string) {
    return withNeon(
      async (sql) =>
        sql`SELECT * FROM stream_chats WHERE stream_id = ${streamId} ORDER BY created_at ASC LIMIT 150`,
      () =>
        readLocalStore()
          .stream_chats.filter((m: any) => m.stream_id === streamId)
          .slice(-150)
    );
  },

  async addStreamChat(msg: {
    streamId: string;
    userId?: string;
    username: string;
    text: string;
    isSystem?: boolean;
    isBid?: boolean;
    isWin?: boolean;
    bidAmount?: number;
  }) {
    const record = {
      id: `chat-${crypto.randomUUID().slice(0, 10)}`,
      stream_id: msg.streamId,
      user_id: msg.userId || '',
      username: msg.username,
      text: msg.text,
      is_system: Boolean(msg.isSystem),
      is_bid: Boolean(msg.isBid),
      is_win: Boolean(msg.isWin),
      bid_amount: msg.bidAmount ?? null,
      created_at: new Date().toISOString(),
    };
    return withNeon(
      async (sql) => {
        const rows = await sql`
          INSERT INTO stream_chats (id, stream_id, user_id, username, text, is_system, is_bid, is_win, bid_amount)
          VALUES (
            ${record.id}, ${record.stream_id}, ${record.user_id}, ${record.username},
            ${record.text}, ${record.is_system}, ${record.is_bid}, ${record.is_win}, ${record.bid_amount}
          )
          RETURNING *
        `;
        return rows[0] || record;
      },
      () => {
        const store = readLocalStore();
        store.stream_chats.push(record);
        if (store.stream_chats.length > 1000) {
          store.stream_chats = store.stream_chats.slice(-1000);
        }
        writeLocalStore(store);
        return record;
      }
    );
  },

  // ---------------- DIRECT MESSAGES ----------------
  async listDirectMessages(params: { threadKey?: string; participantHandle?: string }) {
    const normHandle = params.participantHandle ? normalizeHandle(params.participantHandle) : '';
    return withNeon(
      async (sql) => {
        if (params.threadKey) {
          return sql`SELECT * FROM direct_messages WHERE thread_key = ${params.threadKey} ORDER BY created_at ASC`;
        }
        if (normHandle) {
          return sql`
            SELECT * FROM direct_messages
            WHERE LOWER(sender_handle) = ${normHandle} OR LOWER(recipient_handle) = ${normHandle}
            ORDER BY created_at DESC LIMIT 200
          `;
        }
        return sql`SELECT * FROM direct_messages ORDER BY created_at DESC LIMIT 100`;
      },
      () => {
        const msgs = readLocalStore().direct_messages;
        if (params.threadKey) {
          return msgs.filter((m: any) => m.thread_key === params.threadKey);
        }
        if (normHandle) {
          return msgs.filter(
            (m: any) =>
              normalizeHandle(m.sender_handle) === normHandle ||
              normalizeHandle(m.recipient_handle) === normHandle
          );
        }
        return msgs.slice(-100);
      }
    );
  },

  async addDirectMessage(msg: {
    threadKey: string;
    senderId?: string;
    senderHandle: string;
    recipientHandle: string;
    lotTitle?: string;
    priceZar?: number;
    body: string;
  }) {
    const record = {
      id: `dm-${crypto.randomUUID().slice(0, 10)}`,
      thread_key: msg.threadKey,
      sender_id: msg.senderId || '',
      sender_handle: normalizeHandle(msg.senderHandle),
      recipient_handle: normalizeHandle(msg.recipientHandle),
      lot_title: String(msg.lotTitle || ''),
      price_zar: Number(msg.priceZar || 0),
      body: String(msg.body || ''),
      created_at: new Date().toISOString(),
    };
    return withNeon(
      async (sql) => {
        const rows = await sql`
          INSERT INTO direct_messages (id, thread_key, sender_id, sender_handle, recipient_handle, lot_title, price_zar, body)
          VALUES (
            ${record.id}, ${record.thread_key}, ${record.sender_id}, ${record.sender_handle},
            ${record.recipient_handle}, ${record.lot_title}, ${record.price_zar}, ${record.body}
          )
          RETURNING *
        `;
        return rows[0] || record;
      },
      () => {
        const store = readLocalStore();
        store.direct_messages.push(record);
        writeLocalStore(store);
        return record;
      }
    );
  },

  // ---------------- ITEM ANALYTICS ----------------
  async listItemAnalytics(params?: { sellerHandle?: string; itemId?: string }) {
    const cleanSeller = params?.sellerHandle ? normalizeHandle(params.sellerHandle) : '';
    const mapRow = (r: any) => ({
      itemId: String(r.item_id || r.itemId),
      sellerHandle: normalizeHandle(r.seller_handle || r.sellerHandle),
      views: Number(r.views || 0),
      storefrontViews: Number(r.storefront_views ?? r.storefrontViews ?? 0),
      liveViews: Number(r.live_views ?? r.liveViews ?? 0),
      clicks: Number(r.clicks || 0),
      saves: Number(r.saves || 0),
      shares: Number(r.shares || 0),
      bidsCount: Number(r.bids_count ?? r.bidsCount ?? 0),
      unitsSold: Number(r.units_sold ?? r.unitsSold ?? 0),
      earningsZAR: Number(r.earnings_zar ?? r.earningsZAR ?? 0),
      escrowPendingZAR: Number(r.escrow_pending_zar ?? r.escrowPendingZAR ?? 0),
      dailySeries: Array.isArray(r.daily_series)
        ? r.daily_series
        : Array.isArray(r.dailySeries)
        ? r.dailySeries
        : [],
      updatedAt: r.updated_at || r.updatedAt || new Date().toISOString(),
    });

    return withNeon(
      async (sql) => {
        if (params?.itemId) {
          const rows = await sql`SELECT * FROM item_analytics WHERE item_id = ${params.itemId}`;
          return rows.map(mapRow);
        }
        if (cleanSeller) {
          const rows = await sql`SELECT * FROM item_analytics WHERE LOWER(seller_handle) = ${cleanSeller}`;
          return rows.map(mapRow);
        }
        const rows = await sql`SELECT * FROM item_analytics ORDER BY updated_at DESC LIMIT 200`;
        return rows.map(mapRow);
      },
      () => {
        let rows = Object.values(readLocalStore().item_analytics).map(mapRow);
        if (params?.itemId) rows = rows.filter((r) => r.itemId === params.itemId);
        if (cleanSeller) rows = rows.filter((r) => r.sellerHandle === cleanSeller);
        return rows;
      }
    );
  },

  async trackItemAnalyticsEvent(params: {
    itemId: string;
    sellerHandle?: string;
    eventType: 'view' | 'storefront_view' | 'live_view' | 'click' | 'save' | 'share' | 'bid' | 'sale';
    amountZAR?: number;
  }) {
    const today = new Date().toISOString().slice(0, 10);
    const applyMutation = (existing: any) => {
      const rec = existing || {
        item_id: params.itemId,
        seller_handle: normalizeHandle(params.sellerHandle),
        views: 0,
        storefront_views: 0,
        live_views: 0,
        clicks: 0,
        saves: 0,
        shares: 0,
        bids_count: 0,
        units_sold: 0,
        earnings_zar: 0,
        escrow_pending_zar: 0,
        daily_series: [] as any[],
      };

      const series: any[] = Array.isArray(rec.daily_series) ? [...rec.daily_series] : [];
      let dayPoint = series.find((d) => d.date === today);
      if (!dayPoint) {
        dayPoint = { date: today, views: 0, engagement: 0, earnings: 0, shares: 0 };
        series.push(dayPoint);
      }

      const amt = Number(params.amountZAR || 0);
      if (params.eventType === 'view') {
        rec.views += 1;
        dayPoint.views += 1;
      } else if (params.eventType === 'storefront_view') {
        rec.views += 1;
        rec.storefront_views += 1;
        dayPoint.views += 1;
      } else if (params.eventType === 'live_view') {
        rec.views += 1;
        rec.live_views += 1;
        dayPoint.views += 1;
      } else if (params.eventType === 'click') {
        rec.clicks += 1;
        dayPoint.engagement += 1;
      } else if (params.eventType === 'save') {
        rec.saves += 1;
        dayPoint.engagement += 1;
      } else if (params.eventType === 'share') {
        rec.shares += 1;
        dayPoint.shares += 1;
        dayPoint.engagement += 1;
      } else if (params.eventType === 'bid') {
        rec.bids_count += 1;
        dayPoint.engagement += 1;
      } else if (params.eventType === 'sale') {
        rec.units_sold += 1;
        rec.earnings_zar = Number(rec.earnings_zar || 0) + amt;
        dayPoint.earnings += amt;
      }

      rec.daily_series = series.slice(-30);
      rec.updated_at = new Date().toISOString();
      if (params.sellerHandle) rec.seller_handle = normalizeHandle(params.sellerHandle);
      return rec;
    };

    return withNeon(
      async (sql) => {
        const rows = await sql`SELECT * FROM item_analytics WHERE item_id = ${params.itemId} LIMIT 1`;
        const next = applyMutation(rows[0] || null);
        await sql`
          INSERT INTO item_analytics (
            item_id, seller_handle, views, storefront_views, live_views, clicks,
            saves, shares, bids_count, units_sold, earnings_zar, escrow_pending_zar,
            daily_series, updated_at
          ) VALUES (
            ${next.item_id}, ${next.seller_handle}, ${next.views}, ${next.storefront_views},
            ${next.live_views}, ${next.clicks}, ${next.saves}, ${next.shares},
            ${next.bids_count}, ${next.units_sold}, ${next.earnings_zar},
            ${next.escrow_pending_zar}, ${JSON.stringify(next.daily_series)}::jsonb, NOW()
          )
          ON CONFLICT (item_id) DO UPDATE SET
            seller_handle = EXCLUDED.seller_handle,
            views = EXCLUDED.views,
            storefront_views = EXCLUDED.storefront_views,
            live_views = EXCLUDED.live_views,
            clicks = EXCLUDED.clicks,
            saves = EXCLUDED.saves,
            shares = EXCLUDED.shares,
            bids_count = EXCLUDED.bids_count,
            units_sold = EXCLUDED.units_sold,
            earnings_zar = EXCLUDED.earnings_zar,
            escrow_pending_zar = EXCLUDED.escrow_pending_zar,
            daily_series = EXCLUDED.daily_series,
            updated_at = NOW()
        `;
        return next;
      },
      () => {
        const store = readLocalStore();
        const next = applyMutation(store.item_analytics[params.itemId] || null);
        store.item_analytics[params.itemId] = next;
        writeLocalStore(store);
        return next;
      }
    );
  },

  // ---------------- PLATFORM REVIEWS ----------------
  async listPlatformReviews() {
    const mapRev = (r: any) => ({
      id: String(r.id),
      userId: r.user_id || r.userId || undefined,
      authorName: String(r.author_name || r.authorName || 'Member'),
      authorHandle: r.author_handle || r.authorHandle || '',
      authorRole: (r.author_role || r.authorRole || 'Buyer') as 'Buyer' | 'Seller' | 'Collector',
      rating: Number(r.rating || 5),
      headline: String(r.headline || ''),
      comment: String(r.comment || ''),
      createdAt: r.created_at || r.createdAt || new Date().toISOString(),
    });
    return withNeon(
      async (sql) => {
        const rows = await sql`SELECT * FROM platform_reviews ORDER BY created_at DESC LIMIT 100`;
        return rows.map(mapRev);
      },
      () => readLocalStore().platform_reviews.map(mapRev)
    );
  },

  async addPlatformReview(rev: {
    userId?: string;
    authorName: string;
    authorHandle?: string;
    authorRole?: 'Buyer' | 'Seller' | 'Collector';
    rating: number;
    headline?: string;
    comment: string;
  }) {
    const record = {
      id: `rev-${crypto.randomUUID().slice(0, 10)}`,
      user_id: rev.userId || '',
      author_name: rev.authorName.trim(),
      author_handle: rev.authorHandle ? normalizeHandle(rev.authorHandle) : '',
      author_role: rev.authorRole || 'Buyer',
      rating: Math.max(1, Math.min(5, Math.round(Number(rev.rating) || 5))),
      headline: String(rev.headline || '').trim(),
      comment: rev.comment.trim(),
      created_at: new Date().toISOString(),
    };
    return withNeon(
      async (sql) => {
        const rows = await sql`
          INSERT INTO platform_reviews (id, user_id, author_name, author_handle, author_role, rating, headline, comment)
          VALUES (
            ${record.id}, ${record.user_id}, ${record.author_name}, ${record.author_handle},
            ${record.author_role}, ${record.rating}, ${record.headline}, ${record.comment}
          )
          RETURNING *
        `;
        const r = rows[0] || record;
        return {
          id: r.id,
          userId: r.user_id,
          authorName: r.author_name,
          authorHandle: r.author_handle,
          authorRole: r.author_role,
          rating: Number(r.rating),
          headline: r.headline,
          comment: r.comment,
          createdAt: r.created_at,
        };
      },
      () => {
        const store = readLocalStore();
        store.platform_reviews.unshift(record);
        writeLocalStore(store);
        return {
          id: record.id,
          userId: record.user_id,
          authorName: record.author_name,
          authorHandle: record.author_handle,
          authorRole: record.author_role as 'Buyer' | 'Seller' | 'Collector',
          rating: record.rating,
          headline: record.headline,
          comment: record.comment,
          createdAt: record.created_at,
        };
      }
    );
  },

  // ---------------- ESCROW DISPUTES ----------------
  async listDisputes() {
    return withNeon(
      async (sql) => sql`SELECT * FROM escrow_disputes ORDER BY created_at DESC`,
      () => Object.values(readLocalStore().escrow_disputes)
    );
  },

  async resolveDispute(id: string, status: string) {
    return withNeon(
      async (sql) => {
        await sql`UPDATE escrow_disputes SET status = ${status}, updated_at = NOW() WHERE id = ${id}`;
        return true;
      },
      () => {
        const store = readLocalStore();
        if (store.escrow_disputes[id]) {
          store.escrow_disputes[id].status = status;
          store.escrow_disputes[id].updated_at = new Date().toISOString();
          writeLocalStore(store);
        }
        return true;
      }
    );
  },

  // ---------------- FOOTER CMS (CAREERS / FAQS / PRESS / CONTACT) ----------------
  async listCareers(activeOnly = true) {
    return withNeon(
      async (sql) =>
        activeOnly
          ? sql`SELECT * FROM careers WHERE is_active = TRUE ORDER BY created_at DESC`
          : sql`SELECT * FROM careers ORDER BY created_at DESC`,
      () => {
        const rows = Object.values(readLocalStore().careers);
        return activeOnly ? rows.filter((r: any) => r.is_active !== false) : rows;
      }
    );
  },

  async listFaqs(publishedOnly = true) {
    return withNeon(
      async (sql) =>
        publishedOnly
          ? sql`SELECT * FROM help_faqs WHERE is_published = TRUE ORDER BY sort_order ASC, created_at DESC`
          : sql`SELECT * FROM help_faqs ORDER BY sort_order ASC, created_at DESC`,
      () => {
        const rows = Object.values(readLocalStore().help_faqs);
        return publishedOnly ? rows.filter((r: any) => r.is_published !== false) : rows;
      }
    );
  },

  async listPress(publishedOnly = true) {
    return withNeon(
      async (sql) =>
        publishedOnly
          ? sql`SELECT * FROM press_articles WHERE is_published = TRUE ORDER BY created_at DESC`
          : sql`SELECT * FROM press_articles ORDER BY created_at DESC`,
      () => {
        const rows = Object.values(readLocalStore().press_articles);
        return publishedOnly ? rows.filter((r: any) => r.is_published !== false) : rows;
      }
    );
  },

  async listContactMessages() {
    return withNeon(
      async (sql) => sql`SELECT * FROM contact_messages ORDER BY created_at DESC`,
      () => Object.values(readLocalStore().contact_messages)
    );
  },

  async addContactMessage(msg: {
    name: string;
    email: string;
    subject: string;
    category?: string;
    message: string;
  }) {
    const record = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      name: msg.name.trim(),
      email: msg.email.trim(),
      subject: msg.subject.trim(),
      category: String(msg.category || 'General'),
      message: msg.message.trim(),
      status: 'New',
      created_at: new Date().toISOString(),
    };
    return withNeon(
      async (sql) => {
        const rows = await sql`
          INSERT INTO contact_messages (id, name, email, subject, category, message, status)
          VALUES (${record.id}, ${record.name}, ${record.email}, ${record.subject}, ${record.category}, ${record.message}, 'New')
          RETURNING *
        `;
        return rows[0] || record;
      },
      () => {
        const store = readLocalStore();
        store.contact_messages[record.id] = record;
        writeLocalStore(store);
        return record;
      }
    );
  },

  async mutateFooterResource(
    resource: 'careers' | 'faqs' | 'press' | 'contact',
    action: 'create' | 'update' | 'delete',
    payload: Record<string, any>
  ) {
    const id = String(payload.id || `${resource}-${crypto.randomUUID().slice(0, 8)}`);
    return withNeon(
      async (sql) => {
        if (resource === 'careers') {
          if (action === 'delete') {
            await sql`DELETE FROM careers WHERE id = ${id}`;
            return { deleted: id };
          }
          const rows = await sql`
            INSERT INTO careers (id, title, department, location, employment_type, description, apply_email, is_active)
            VALUES (
              ${id}, ${payload.title || ''}, ${payload.department || 'Operations'},
              ${payload.location || 'Johannesburg, ZA'}, ${payload.employment_type || payload.employmentType || 'Full-time'},
              ${payload.description || ''}, ${payload.apply_email || payload.applyEmail || 'careers@blaka.co.za'},
              ${payload.is_active !== false}
            )
            ON CONFLICT (id) DO UPDATE SET
              title = EXCLUDED.title,
              department = EXCLUDED.department,
              location = EXCLUDED.location,
              employment_type = EXCLUDED.employment_type,
              description = EXCLUDED.description,
              apply_email = EXCLUDED.apply_email,
              is_active = EXCLUDED.is_active
            RETURNING *
          `;
          return rows[0];
        }
        if (resource === 'faqs') {
          if (action === 'delete') {
            await sql`DELETE FROM help_faqs WHERE id = ${id}`;
            return { deleted: id };
          }
          const rows = await sql`
            INSERT INTO help_faqs (id, category, question, answer, sort_order, is_published)
            VALUES (
              ${id}, ${payload.category || 'General'}, ${payload.question || ''},
              ${payload.answer || ''}, ${Number(payload.sort_order || 0)}, ${payload.is_published !== false}
            )
            ON CONFLICT (id) DO UPDATE SET
              category = EXCLUDED.category,
              question = EXCLUDED.question,
              answer = EXCLUDED.answer,
              sort_order = EXCLUDED.sort_order,
              is_published = EXCLUDED.is_published
            RETURNING *
          `;
          return rows[0];
        }
        if (resource === 'press') {
          if (action === 'delete') {
            await sql`DELETE FROM press_articles WHERE id = ${id}`;
            return { deleted: id };
          }
          const rows = await sql`
            INSERT INTO press_articles (id, title, publication, published_date, summary, article_url, cover_image_url, is_published)
            VALUES (
              ${id}, ${payload.title || ''}, ${payload.publication || 'Blaka Newsroom'},
              ${payload.published_date || new Date().toISOString().slice(0, 10)},
              ${payload.summary || ''}, ${payload.article_url || ''},
              ${payload.cover_image_url || ''}, ${payload.is_published !== false}
            )
            ON CONFLICT (id) DO UPDATE SET
              title = EXCLUDED.title,
              publication = EXCLUDED.publication,
              published_date = EXCLUDED.published_date,
              summary = EXCLUDED.summary,
              article_url = EXCLUDED.article_url,
              cover_image_url = EXCLUDED.cover_image_url,
              is_published = EXCLUDED.is_published
            RETURNING *
          `;
          return rows[0];
        }
        if (resource === 'contact') {
          if (action === 'delete') {
            await sql`DELETE FROM contact_messages WHERE id = ${id}`;
            return { deleted: id };
          }
          const rows = await sql`
            UPDATE contact_messages SET status = ${payload.status || 'Resolved'} WHERE id = ${id} RETURNING *
          `;
          return rows[0];
        }
        return null;
      },
      () => {
        const store = readLocalStore();
        const mapKey =
          resource === 'careers'
            ? 'careers'
            : resource === 'faqs'
            ? 'help_faqs'
            : resource === 'press'
            ? 'press_articles'
            : 'contact_messages';
        const bucket = store[mapKey];
        if (action === 'delete') {
          delete bucket[id];
          writeLocalStore(store);
          return { deleted: id };
        }
        const record = {
          ...(bucket[id] || {}),
          ...payload,
          id,
          created_at: bucket[id]?.created_at || new Date().toISOString(),
        };
        bucket[id] = record;
        writeLocalStore(store);
        return record;
      }
    );
  },

  // ---------------- PAYSTACK TRANSACTIONS, DIRECT WALLET LEDGER & MONDAY PAYOUTS ----------------
  async savePaystackTransaction(tx: {
    reference: string;
    paymentType: 'donation' | 'stream_ticket' | 'item_purchase';
    settlementMode: 'DIRECT_WALLET' | 'ESCROW';
    payerId?: string;
    payerHandle?: string;
    payerEmail?: string;
    recipientHandle: string;
    streamId?: string;
    itemId?: string;
    orderNumber?: string;
    amountZAR: number;
    escrowFeeZAR?: number;
    netToRecipientZAR: number;
    status?: 'pending' | 'success' | 'failed';
    paystackMode?: string;
    channel?: string;
    metadata?: Record<string, any>;
  }) {
    const id = `pstx-${crypto.randomUUID().slice(0, 10)}`;
    const record = {
      id,
      reference: String(tx.reference),
      payment_type: tx.paymentType,
      settlement_mode: tx.settlementMode,
      payer_id: String(tx.payerId || ''),
      payer_handle: normalizeHandle(tx.payerHandle || ''),
      payer_email: String(tx.payerEmail || ''),
      recipient_handle: normalizeHandle(tx.recipientHandle),
      stream_id: String(tx.streamId || ''),
      item_id: String(tx.itemId || ''),
      order_number: String(tx.orderNumber || ''),
      amount_zar: Number(tx.amountZAR || 0),
      escrow_fee_zar: Number(tx.escrowFeeZAR || 0),
      net_to_recipient_zar: Number(tx.netToRecipientZAR || 0),
      status: tx.status || 'pending',
      paystack_mode: String(tx.paystackMode || 'sandbox'),
      channel: String(tx.channel || ''),
      metadata_json: tx.metadata || {},
      created_at: new Date().toISOString(),
      verified_at: tx.status === 'success' ? new Date().toISOString() : null,
    };

    return withNeon(
      async (sql) => {
        const rows = await sql`
          INSERT INTO paystack_transactions (
            id, reference, payment_type, settlement_mode, payer_id, payer_handle, payer_email,
            recipient_handle, stream_id, item_id, order_number, amount_zar, escrow_fee_zar,
            net_to_recipient_zar, status, paystack_mode, channel, metadata_json, verified_at
          ) VALUES (
            ${record.id}, ${record.reference}, ${record.payment_type}, ${record.settlement_mode},
            ${record.payer_id}, ${record.payer_handle}, ${record.payer_email},
            ${record.recipient_handle}, ${record.stream_id}, ${record.item_id}, ${record.order_number},
            ${record.amount_zar}, ${record.escrow_fee_zar}, ${record.net_to_recipient_zar},
            ${record.status}, ${record.paystack_mode}, ${record.channel},
            ${JSON.stringify(record.metadata_json)}::jsonb, ${record.verified_at}
          )
          ON CONFLICT (reference) DO UPDATE SET
            status = EXCLUDED.status,
            channel = COALESCE(NULLIF(EXCLUDED.channel, ''), paystack_transactions.channel),
            verified_at = COALESCE(EXCLUDED.verified_at, paystack_transactions.verified_at)
          RETURNING *
        `;
        return rows[0] || record;
      },
      () => {
        const store = readLocalStore();
        const existing = store.paystack_transactions[record.reference];
        const merged = existing
          ? {
              ...existing,
              status: record.status,
              channel: record.channel || existing.channel,
              verified_at: record.verified_at || existing.verified_at,
            }
          : record;
        store.paystack_transactions[record.reference] = merged;
        writeLocalStore(store);
        return merged;
      }
    );
  },

  async getPaystackTransactionByReference(reference: string) {
    const cleanRef = String(reference || '').trim();
    if (!cleanRef) return null;
    return withNeon(
      async (sql) => {
        const rows = await sql`
          SELECT * FROM paystack_transactions WHERE reference = ${cleanRef} LIMIT 1
        `;
        return rows[0] || null;
      },
      () => readLocalStore().paystack_transactions[cleanRef] || null
    );
  },

  async markPaystackTransactionVerified(
    reference: string,
    patch: { status: 'success' | 'failed'; channel?: string; orderNumber?: string }
  ) {
    const cleanRef = String(reference || '').trim();
    return withNeon(
      async (sql) => {
        const rows = await sql`
          UPDATE paystack_transactions SET
            status = ${patch.status},
            channel = COALESCE(NULLIF(${patch.channel || ''}, ''), channel),
            order_number = COALESCE(NULLIF(${patch.orderNumber || ''}, ''), order_number),
            verified_at = CASE WHEN ${patch.status} = 'success' THEN NOW() ELSE verified_at END
          WHERE reference = ${cleanRef}
          RETURNING *
        `;
        return rows[0] || null;
      },
      () => {
        const store = readLocalStore();
        const row = store.paystack_transactions[cleanRef];
        if (!row) return null;
        row.status = patch.status;
        if (patch.channel) row.channel = patch.channel;
        if (patch.orderNumber) row.order_number = patch.orderNumber;
        if (patch.status === 'success') row.verified_at = new Date().toISOString();
        writeLocalStore(store);
        return row;
      }
    );
  },

  async creditBlakaWallet(entry: {
    accountHandle: string;
    entryType: 'donation_credit' | 'stream_ticket_credit' | 'escrow_release_credit';
    settlementMode: 'DIRECT_WALLET' | 'ESCROW_RELEASE';
    amountZAR: number;
    reference: string;
    description: string;
    payerHandle?: string;
    streamId?: string;
  }) {
    const id = `wl-${crypto.randomUUID().slice(0, 10)}`;
    const record = {
      id,
      account_handle: normalizeHandle(entry.accountHandle),
      entry_type: entry.entryType,
      settlement_mode: entry.settlementMode,
      amount_zar: Number(entry.amountZAR || 0),
      reference: String(entry.reference),
      description: String(entry.description || ''),
      payer_handle: normalizeHandle(entry.payerHandle || ''),
      stream_id: String(entry.streamId || ''),
      payout_batch_id: '',
      status: 'available',
      created_at: new Date().toISOString(),
    };

    return withNeon(
      async (sql) => {
        const rows = await sql`
          INSERT INTO wallet_ledger (
            id, account_handle, entry_type, settlement_mode, amount_zar,
            reference, description, payer_handle, stream_id, status
          ) VALUES (
            ${record.id}, ${record.account_handle}, ${record.entry_type}, ${record.settlement_mode},
            ${record.amount_zar}, ${record.reference}, ${record.description},
            ${record.payer_handle}, ${record.stream_id}, 'available'
          )
          ON CONFLICT (reference) DO NOTHING
          RETURNING *
        `;
        if (rows[0]) return rows[0];
        const existing = await sql`SELECT * FROM wallet_ledger WHERE reference = ${record.reference} LIMIT 1`;
        return existing[0] || record;
      },
      () => {
        const store = readLocalStore();
        if (!store.wallet_ledger[record.reference]) {
          store.wallet_ledger[record.reference] = record;
          writeLocalStore(store);
        }
        return store.wallet_ledger[record.reference];
      }
    );
  },

  async getUserWalletSummary(accountHandle: string) {
    const handle = normalizeHandle(accountHandle);
    const [entries, orders, batches] = await Promise.all([
      withNeon(
        async (sql) =>
          sql`SELECT * FROM wallet_ledger WHERE LOWER(account_handle) = LOWER(${handle}) ORDER BY created_at DESC LIMIT 100`,
        () =>
          Object.values(readLocalStore().wallet_ledger)
            .filter((e: any) => normalizeHandle(e.account_handle) === handle)
            .sort((a: any, b: any) => String(b.created_at).localeCompare(String(a.created_at)))
            .slice(0, 100)
      ),
      this.listOrders({ sellerHandle: handle }),
      withNeon(
        async (sql) =>
          sql`SELECT * FROM payout_batches WHERE LOWER(recipient_handle) = LOWER(${handle}) ORDER BY processed_at DESC LIMIT 30`,
        () =>
          Object.values(readLocalStore().payout_batches)
            .filter((b: any) => normalizeHandle(b.recipient_handle) === handle)
            .sort((a: any, b: any) => String(b.processed_at).localeCompare(String(a.processed_at)))
            .slice(0, 30)
      ),
    ]);

    let availableBalanceZAR = 0;
    let directDonationsZAR = 0;
    let directTicketsZAR = 0;
    let releasedItemSalesZAR = 0;
    let paidOutTotalZAR = 0;

    for (const e of entries as any[]) {
      const amt = Number(e.amount_zar || 0);
      if (e.entry_type === 'donation_credit') directDonationsZAR += amt;
      if (e.entry_type === 'stream_ticket_credit') directTicketsZAR += amt;
      if (e.entry_type === 'escrow_release_credit') releasedItemSalesZAR += amt;
      if (e.status === 'available' && amt > 0) {
        availableBalanceZAR += amt;
      } else if (e.status === 'paid_out' && amt > 0) {
        paidOutTotalZAR += amt;
      }
    }

    const escrowPendingZAR = (orders as any[])
      .filter((o) => String(o.status || '').toUpperCase() === 'HELD_IN_ESCROW')
      .reduce((sum, o) => sum + Number(o.subtotal_zar ?? o.total_zar ?? 0), 0);

    return {
      accountHandle: handle,
      availableBalanceZAR: Number(availableBalanceZAR.toFixed(2)),
      directEarningsZAR: Number((directDonationsZAR + directTicketsZAR).toFixed(2)),
      directDonationsZAR: Number(directDonationsZAR.toFixed(2)),
      directTicketsZAR: Number(directTicketsZAR.toFixed(2)),
      releasedItemSalesZAR: Number(releasedItemSalesZAR.toFixed(2)),
      escrowPendingZAR: Number(escrowPendingZAR.toFixed(2)),
      paidOutTotalZAR: Number(paidOutTotalZAR.toFixed(2)),
      recentEntries: entries,
      payoutHistory: batches,
    };
  },

  async listPayoutBatches(limit = 50) {
    return withNeon(
      async (sql) =>
        sql`SELECT * FROM payout_batches ORDER BY processed_at DESC LIMIT ${limit}`,
      () =>
        Object.values(readLocalStore().payout_batches)
          .sort((a: any, b: any) => String(b.processed_at).localeCompare(String(a.processed_at)))
          .slice(0, limit)
    );
  },

  async processWeeklyMondayPayouts(
    triggerSource: 'cloudflare_cron' | 'admin_manual',
    dispatcher: (params: {
      recipientName: string;
      accountNumber: string;
      bankName: string;
      branchCode?: string;
      amountZAR: number;
      reference: string;
      reason: string;
    }) => Promise<{
      ok: boolean;
      mode: string;
      transferCode: string;
      status: 'processed' | 'queued' | 'failed';
      note: string;
    }>
  ) {
    const availableEntries: any[] = await withNeon(
      async (sql) =>
        sql`SELECT * FROM wallet_ledger WHERE status = 'available' AND amount_zar > 0 ORDER BY created_at ASC`,
      () =>
        Object.values(readLocalStore().wallet_ledger).filter(
          (e: any) => e.status === 'available' && Number(e.amount_zar || 0) > 0
        )
    );

    if (availableEntries.length === 0) {
      return {
        processedCount: 0,
        totalPaidZAR: 0,
        batches: [],
        note: 'No available Blaka wallet balances pending for this Monday 00:00 AM payout window.',
      };
    }

    const grouped = new Map<string, any[]>();
    for (const entry of availableEntries) {
      const h = normalizeHandle(entry.account_handle);
      if (!grouped.has(h)) grouped.set(h, []);
      grouped.get(h)!.push(entry);
    }

    const users = await this.listUsers();
    const batches: any[] = [];
    let totalPaidZAR = 0;
    const scheduledFor = new Date().toISOString();

    for (const [handle, rows] of grouped.entries()) {
      const amountZAR = Number(
        rows.reduce((sum, r) => sum + Number(r.amount_zar || 0), 0).toFixed(2)
      );
      if (amountZAR <= 0) continue;

      const userRow = users.find((u: any) => normalizeHandle(u.handle) === handle);
      const sellerApp = (userRow?.seller_application || {}) as Record<string, any>;
      const bankName = String(sellerApp.bankName || 'FNB');
      const accountNumber = String(sellerApp.accountNumber || sellerApp.accountNumberLast4 || '6200004821');
      const accountLast4 = accountNumber.slice(-4);
      const branchCode = String(sellerApp.branchCode || '250655');
      const recipientName = String(sellerApp.accountHolder || userRow?.name || handle);

      const batchId = `pay-mon-${Date.now().toString().slice(-6)}-${crypto.randomUUID().slice(0, 4)}`;
      const transferRef = `BLK-MON-${Date.now().toString().slice(-6)}-${handle.replace(/[^a-z0-9]/gi, '').slice(0, 8).toUpperCase()}`;

      const transferResult = await dispatcher({
        recipientName,
        accountNumber,
        bankName,
        branchCode,
        amountZAR,
        reference: transferRef,
        reason: `Blaka Weekly Monday 00:00 AM Payout (${rows.length} ledger credits)`,
      });

      const batchRecord = {
        id: batchId,
        scheduled_for: scheduledFor,
        processed_at: new Date().toISOString(),
        trigger_source: triggerSource,
        recipient_handle: handle,
        bank_name: bankName,
        account_last4: accountLast4,
        amount_zar: amountZAR,
        transfer_reference: transferRef,
        paystack_transfer_code: transferResult.transferCode || '',
        status: transferResult.status,
        entry_count: rows.length,
        note: transferResult.note,
      };

      await withNeon(
        async (sql) => {
          await sql`
            INSERT INTO payout_batches (
              id, scheduled_for, processed_at, trigger_source, recipient_handle,
              bank_name, account_last4, amount_zar, transfer_reference,
              paystack_transfer_code, status, entry_count, note
            ) VALUES (
              ${batchRecord.id}, ${batchRecord.scheduled_for}, ${batchRecord.processed_at},
              ${batchRecord.trigger_source}, ${batchRecord.recipient_handle},
              ${batchRecord.bank_name}, ${batchRecord.account_last4}, ${batchRecord.amount_zar},
              ${batchRecord.transfer_reference}, ${batchRecord.paystack_transfer_code},
              ${batchRecord.status}, ${batchRecord.entry_count}, ${batchRecord.note}
            )
          `;
          if (transferResult.ok) {
            for (const r of rows) {
              await sql`
                UPDATE wallet_ledger
                SET status = 'paid_out', payout_batch_id = ${batchRecord.id}
                WHERE id = ${r.id}
              `;
            }
          }
        },
        () => {
          const store = readLocalStore();
          store.payout_batches[batchRecord.id] = batchRecord;
          if (transferResult.ok) {
            for (const r of rows) {
              if (store.wallet_ledger[r.reference]) {
                store.wallet_ledger[r.reference].status = 'paid_out';
                store.wallet_ledger[r.reference].payout_batch_id = batchRecord.id;
              }
            }
          }
          writeLocalStore(store);
        }
      );

      if (transferResult.ok) {
        totalPaidZAR += amountZAR;
      }
      batches.push(batchRecord);
    }

    return {
      processedCount: batches.length,
      totalPaidZAR: Number(totalPaidZAR.toFixed(2)),
      batches,
    };
  },

  // ---------------- TABLE HEALTH FOR ADMIN DASHBOARD ----------------
  async getTableHealth() {
    const tables = [
      'users',
      'inventory_items',
      'live_streams',
      'timed_auctions',
      'bids',
      'orders',
      'stream_chats',
      'direct_messages',
      'escrow_disputes',
      'item_analytics',
      'platform_reviews',
      'careers',
      'help_faqs',
      'press_articles',
      'contact_messages',
      'paystack_transactions',
      'wallet_ledger',
      'payout_batches',
    ] as const;

    if (isNeonConfigured()) {
      await ensureNeonSchema();
      const sql = getNeonSql();
      if (sql) {
        const results = [];
        for (const t of tables) {
          try {
            const rows: any = await (sql as any).query(`SELECT COUNT(*)::int AS count FROM ${t}`);
            const count = Number(rows?.rows?.[0]?.count ?? rows?.[0]?.count ?? 0);
            results.push({ table: t, exists: true, rowCount: count });
          } catch (err: any) {
            results.push({ table: t, exists: false, rowCount: 0, error: err?.message });
          }
        }
        return results;
      }
    }

    const store = readLocalStore();
    return tables.map((t) => {
      const val = (store as any)[t];
      const count = Array.isArray(val) ? val.length : Object.keys(val || {}).length;
      return { table: t, exists: true, rowCount: count };
    });
  },
};
