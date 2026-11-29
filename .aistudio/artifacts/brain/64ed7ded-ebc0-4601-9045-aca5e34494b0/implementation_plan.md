# Shop4X — Full Architecture & Feature Roadmap Plan

Shop4X is an interactive live-commerce and curated auction platform tailored for South Africa, combining real-time Agora WebRTC video broadcasts, anti-sniping bidding mechanics, AI-assisted multimodal appraisals, and Paystack-backed escrow fulfillment through PUDO lockers and The Courier Guy.

---

### Project Completion Status Overview (100% Complete)

| Component / Workflow | Status | Details |
|---|---|---|
| **Phase 1: Foundation & UI System** | **Complete (100%)** | Clean B&W UI, zero-pill discipline, responsive mobile dock, role switching (Buyer/Seller/Admin) |
| **Phase 2: Agora WebRTC Video** | **Complete (100%)** | Real hardware camera & microphone streaming, camera flip, preflight checks, frame relay |
| **Phase 3: Catalog & Dual Listings** | **Complete (100%)** | Dual listings (Auction vs Sell-Only), dynamic forms (Market, Motors, Tech), scheduling |
| **Phase 4: Multi-User Real-Time Sync** | **Complete (100%)** | `liveSyncBus` cross-tab events + Supabase Realtime channel subscriptions (`stream_room_[id]`) |
| **Phase 5: Escrow Payment Gateway** | **Complete (100%)** | Paystack modal (Card, Ozow Instant EFT 6 banks, SnapScan), seller bank withdrawal |
| **Phase 6: PUDO Locker Network** | **Complete (100%)** | 7 landmark mall lockers, 6-digit PIN generator, Courier Guy waybill dispatch tracking |
| **Phase 7: Real Device Streaming** | **Complete (100%)** | Zero-simulator pipeline, direct hardware track play, streamer & buyer sanitized viewports |
| **Phase 8: Seller & Buyer Workflows** | **Complete (100%)** | Full end-to-end seller onboarding/studio, buyer swipe/custom/max bidding, checkout |
| **Phase 9: Admin Dashboard & Governance** | **Complete (100%)** | Live stream killswitch, counterfeit inspection, SPS disputes, KYC application approvals |
| **Phase 10: Full Database Integration (12 Flows)** | **Complete (100%)** | All 12 user action flows fully wired into Supabase with live real-time listeners |
| **Phase 11: Google OAuth via Supabase** | **Complete (100%)** | Google Login & Signup via Supabase Auth with automatic profile sync trigger |
| **Phase 12: Canonical Marketplace MVP Contract (Option A)** | **Complete (100%)** | `stream_items` relational lot architecture, TypeScript database contract (`src/types/database.ts`), DDL migration (`canonical-mvp-schema.sql`) |

---

### Option A: Canonical Marketplace MVP Architecture & Google Auth Setup

1. **Schema Migration Script Locations**:
   - Root easy-copy script: `/canonical-mvp-schema.sql`
   - Supabase migration: `/supabase/migrations/20261112000000_canonical_marketplace_mvp.sql`
   - Generated TypeScript database contract: `/src/types/database.ts`

2. **Architectural Core (`stream_items`)**:
   - `inventory_items`: Reusable catalog of products owned by the seller.
   - `stream_items`: The specific auction attempt/lot within an instant or scheduled live stream (`live_streams`).
   - `bids` & `orders`: Relate directly to `stream_items.id`.
   - **Show Continuity**: When a seller accepts a bid or gavel drops, `stream_items.status` transitions to `'SOLD'`, an escrow order is generated, and the live stream continues uninterrupted for subsequent lots.

3. **Google OAuth Login & Signup Configuration (Supabase + Google Cloud Console)**:
   - **Callback URL**: `https://<YOUR-PROJECT-ID>.supabase.co/auth/v1/callback`
   - **Client App Endpoint**: `/auth-callback.html` (transfers auth tokens via cross-window `postMessage` and closes popup cleanly)
   - **Automated Profile Sync**: The `handle_new_user()` trigger on `auth.users` automatically creates the user's `public.profiles` row upon Google OAuth sign-up (copying full name, Google avatar, verified badge, and email).
   - **Client Setup Steps in Google Cloud Console**:
     - Create an OAuth 2.0 Client ID (Web Application).
     - Set Authorized Redirect URI: `https://<YOUR-PROJECT-ID>.supabase.co/auth/v1/callback`
     - Copy the **Client ID** (`*.apps.googleusercontent.com`) and **Client Secret** (`GOCSPX-*`).
     - In Supabase Dashboard → *Authentication → Providers → Google*, enable the provider, paste both values, and save.

---

### Full Supabase Database Integration (12 Target Flows)

1. **SELLER: Schedule a Show**
   - **User Action**: Seller fills the "Schedule a Show" modal in Seller Studio (title, date/time, category, 9:16 thumbnail).
   - **Database Operation**: `INSERT INTO live_streams` with `is_live = FALSE`, `agora_channel_name`, `creator_handle`, `macro_category`, `category`, and `thumbnail_url`.
   - **Function**: `scheduleLiveStreamInSupabase(...)`.

2. **SELLER: Add Inventory Item**
   - **User Action**: Seller fills the "Add New Item" form in Seller Studio / SellerAddItem (title, description, price, category, subcategory, attributes for Motors/Tech).
   - **Database Operation**: `INSERT INTO inventory_items` with `seller_handle`, `title`, `description`, `macro_category`, `category`, `subcategory`, `price_zar`, `attributes (JSONB)`, `image_url`, `type`, `stock_type`, `condition_grade`, `listing_type`.
   - **Function**: `saveInventoryItemToSupabase(...)`.

3. **SELLER: Go Live (Start Stream)**
   - **User Action**: Seller clicks "Go Live Now" or "Test & Go Live".
   - **Database Operation**: `UPDATE live_streams SET is_live = TRUE WHERE agora_channel_name = [channel] OR id = [stream_id]`.
   - **Function**: `startLiveStreamInSupabase(...)` and `endLiveStreamInSupabase(...)`.

4. **SELLER: Feature Item (During Live Stream)**
   - **User Action**: Seller clicks "Feature Next Item" or selects an item from inventory catalog.
   - **Database Operation**: `UPDATE live_streams SET current_item = [JSONB object with title, startingBid, imageUrl, timerSeconds, condition]` where id = stream_id.
   - **Function**: `featureItemInSupabase(...)`.

5. **BUYER: Place a Bid (During Live Stream)**
   - **User Action**: Buyer clicks "+R20 / +R50 / +R100", custom bid, or swipes bid button.
   - **Database Operation**:
     - `INSERT INTO bids` with `stream_id`, `bidder_name`, `bidder_handle`, `amount_zar`, `is_winning = TRUE`.
     - `UPDATE live_streams SET current_item = [updated JSONB with new amount and leading bidder]`.
     - `INSERT INTO stream_chats` with `stream_id`, `is_bid = TRUE`, `bid_amount`, `text = "[User] bid R[amount]!"`.
   - **Function**: `placeLiveBidInSupabase(...)`.

6. **BUYER: Place a Pre-Bid (Before Live Show)**
   - **User Action**: Buyer clicks "Pre-Bid" on an upcoming show's inventory item.
   - **Database Operation**:
     - `INSERT INTO bids` with `item_id`, `bidder_name`, `bidder_handle`, `amount_zar`, `is_pre_bid = TRUE`.
     - `UPDATE inventory_items SET current_highest_bid_zar = [amount], highest_bidder = [handle]`.
     - Also updates `timed_auctions` if linked to a scheduled drop.
   - **Function**: `placePreBidInSupabase(...)`.

7. **SELLER: Mark as Sold (During Live Stream)**
   - **User Action**: Seller clicks "Mark as Sold" or gavel drops.
   - **Database Operation**:
     - `UPDATE live_streams SET current_item = [JSONB with isSold = TRUE]`.
     - `INSERT INTO orders` with buyer/seller info, `subtotal_zar`, `escrow_fee_zar` (5%), `total_zar`, `status = 'HELD_IN_ESCROW'`.
     - `INSERT INTO stream_chats` with `is_winner_notification = TRUE`, `is_system = TRUE`.
   - **Function**: `markItemAsSoldInSupabase(...)`.

8. **BUYER: Checkout (After Winning)**
   - **User Action**: Buyer clicks "Authorize & Pay" on the Escrow Checkout page.
   - **Database Operation**:
     - `UPDATE orders SET status = 'HELD_IN_ESCROW'` (upserts complete order details with tracking & locker address).
     - `UPDATE inventory_items SET is_sold = TRUE WHERE id = [item_id]`.
   - **Function**: `completeEscrowCheckoutInSupabase(...)`.

9. **BUYER: Confirm Delivery**
   - **User Action**: Buyer clicks "Confirm Delivery" on the My Purchases / Orders page.
   - **Database Operation**: `UPDATE orders SET status = 'DELIVERED_RELEASED'`. Releases escrow funds to seller.
   - **Function**: `confirmDeliveryInSupabase(...)`.

10. **ANY USER: Live Chat**
    - **User Action**: User types a message and hits enter in the live stream chat.
    - **Database Operation**: `INSERT INTO stream_chats` with `stream_id`, `username`, `user_handle`, `text`, `is_system = FALSE`.
    - **Function**: `sendStreamChatMessageInSupabase(...)` and `fetchStreamChatsFromSupabase(...)`.

11. **ADMIN: Resolve Dispute**
    - **User Action**: Admin resolves dispute in Admin Dashboard ("Refund Buyer" or "Release to Seller").
    - **Database Operation**:
      - `UPDATE escrow_disputes SET status = [resolution], admin_notes = [text], resolved_at = NOW()`.
      - `UPDATE orders SET status = [new status]` ('DELIVERED_RELEASED' or 'REFUNDED').
    - **Function**: `resolveEscrowDisputeInSupabase(...)` and `fetchEscrowDisputesFromSupabase(...)`.

12. **AI SCANNER: Save Appraisal**
    - **User Action**: Seller scans an item with Gemini AI scanner and clicks "List on Shop4X" / "Save to Inventory".
    - **Database Operation**: `INSERT INTO scraped_market_comps` with `query_or_url`, `exact_model`, `reference_number`, `average_comp_zar`, `low_zar`, `high_zar`, `comps` (JSONB).
    - **Function**: `saveScrapedCompsToSupabase(...)`.

---

### Supabase Realtime Subscriptions
- **Channel**: `stream_room_[streamId]` via `subscribeToStreamChanges(...)`.
- **`live_streams`**: When `current_item` or `is_live` changes, buyer and seller UIs update immediately without manual page refreshes.
- **`stream_chats`**: When any user posts a chat, bid, or win notification, new rows are appended dynamically.
- **`bids`**: When a new bid is inserted with `stream_id = [current_stream_id]`, current bid and leading bidder display update in real time.
- **Lifecycle Cleanliness**: Calls `supabase.removeChannel(channel)` on component unmount to prevent memory/connection leaks.
