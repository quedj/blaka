/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Blaka Neon PostgreSQL Schema Contract
 * Read-only application contract: do not create, rename, or alter tables/columns in SQL.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      macro_categories: {
        Row: {
          id: string;
          name: string;
          tagline: string | null;
          icon: string | null;
          display_order: number | null;
        };
        Insert: {
          id: string;
          name: string;
          tagline?: string | null;
          icon?: string | null;
          display_order?: number | null;
        };
        Update: {
          id?: string;
          name?: string;
          tagline?: string | null;
          icon?: string | null;
          display_order?: number | null;
        };
      };
      subcategories: {
        Row: {
          id: string;
          macro_id: string | null;
          name: string;
          slug: string;
          description: string | null;
        };
        Insert: {
          id?: string;
          macro_id?: string | null;
          name: string;
          slug: string;
          description?: string | null;
        };
        Update: {
          id?: string;
          macro_id?: string | null;
          name?: string;
          slug?: string;
          description?: string | null;
        };
      };
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          name: string | null;
          handle: string;
          avatar_url: string | null;
          role: 'buyer' | 'seller' | 'admin';
          is_seller: boolean;
          is_seller_verified: boolean;
          verification_badge: string;
          bio: string;
          banner_url: string | null;
          rating: number;
          reviews_count: number;
          sales_count: number;
          items_sold: number;
          followers_count: number;
          location: string | null;
          phone: string | null;
          phone_number: string | null;
          is_dragon_city_vendor: boolean;
          warning_strikes: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          full_name: string;
          name?: string | null;
          handle: string;
          avatar_url?: string | null;
          role?: 'buyer' | 'seller' | 'admin';
          is_seller?: boolean;
          is_seller_verified?: boolean;
          verification_badge?: string;
          bio?: string;
          banner_url?: string | null;
          rating?: number;
          reviews_count?: number;
          sales_count?: number;
          items_sold?: number;
          followers_count?: number;
          location?: string | null;
          phone?: string | null;
          phone_number?: string | null;
          is_dragon_city_vendor?: boolean;
          warning_strikes?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string;
          name?: string | null;
          handle?: string;
          avatar_url?: string | null;
          role?: 'buyer' | 'seller' | 'admin';
          is_seller?: boolean;
          is_seller_verified?: boolean;
          verification_badge?: string;
          bio?: string;
          banner_url?: string | null;
          rating?: number;
          reviews_count?: number;
          sales_count?: number;
          items_sold?: number;
          followers_count?: number;
          location?: string | null;
          phone?: string | null;
          phone_number?: string | null;
          is_dragon_city_vendor?: boolean;
          warning_strikes?: number;
          created_at?: string;
        };
      };
      profile_contacts: {
        Row: {
          user_id: string;
          email: string | null;
          phone: string | null;
          phone_number: string | null;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          email?: string | null;
          phone?: string | null;
          phone_number?: string | null;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          email?: string | null;
          phone?: string | null;
          phone_number?: string | null;
          updated_at?: string;
        };
      };
      profile_follows: {
        Row: {
          follower_id: string;
          followed_id: string;
          created_at: string;
        };
        Insert: {
          follower_id?: string;
          followed_id: string;
          created_at?: string;
        };
        Update: {
          follower_id?: string;
          followed_id?: string;
          created_at?: string;
        };
      };
      inventory_items: {
        Row: {
          id: string;
          seller_user_id: string | null;
          seller_handle: string | null;
          title: string;
          description: string | null;
          category: string;
          subcategory: string | null;
          macro_category: string;
          type: 'Physical' | 'Digital';
          stock_type: '1-of-1' | 'Bulk';
          stock_count: number;
          price_zar: number;
          starting_bid_zar: number | null;
          reserve_price_zar: number | null;
          current_highest_bid_zar: number | null;
          highest_bidder: string | null;
          is_timed_auction: boolean;
          is_pre_bid_allowed: boolean;
          is_sold: boolean;
          image_url: string;
          digital_download_url: string | null;
          condition_grade: string | null;
          attributes: Json | null;
          listing_type: string | null;
          scheduled_date: string | null;
          scheduled_time: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          seller_user_id?: string | null;
          seller_handle?: string | null;
          title: string;
          description?: string | null;
          category: string;
          subcategory?: string | null;
          macro_category: string;
          type?: 'Physical' | 'Digital';
          stock_type?: '1-of-1' | 'Bulk';
          stock_count?: number;
          price_zar: number;
          starting_bid_zar?: number | null;
          reserve_price_zar?: number | null;
          current_highest_bid_zar?: number | null;
          highest_bidder?: string | null;
          is_timed_auction?: boolean;
          is_pre_bid_allowed?: boolean;
          is_sold?: boolean;
          image_url: string;
          digital_download_url?: string | null;
          condition_grade?: string | null;
          attributes?: Json | null;
          listing_type?: string | null;
          scheduled_date?: string | null;
          scheduled_time?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          seller_user_id?: string | null;
          seller_handle?: string | null;
          title?: string;
          description?: string | null;
          category?: string;
          subcategory?: string | null;
          macro_category?: string;
          type?: 'Physical' | 'Digital';
          stock_type?: '1-of-1' | 'Bulk';
          stock_count?: number;
          price_zar?: number;
          starting_bid_zar?: number | null;
          reserve_price_zar?: number | null;
          current_highest_bid_zar?: number | null;
          highest_bidder?: string | null;
          is_timed_auction?: boolean;
          is_pre_bid_allowed?: boolean;
          is_sold?: boolean;
          image_url?: string;
          digital_download_url?: string | null;
          condition_grade?: string | null;
          attributes?: Json | null;
          listing_type?: string | null;
          scheduled_date?: string | null;
          scheduled_time?: string | null;
          created_at?: string;
        };
      };
      timed_auctions: {
        Row: {
          id: string;
          seller_user_id: string | null;
          title: string;
          description: string | null;
          starting_bid_zar: number;
          current_bid_zar: number;
          reserve_price_zar: number;
          highest_bidder: string | null;
          highest_bidder_avatar: string | null;
          bids_count: number;
          start_time: string | null;
          end_time: string;
          is_ended: boolean;
          is_sold: boolean;
          image_url: string;
          macro_category: string;
          category: string;
          subcategory: string | null;
          seller_id: string | null;
          seller_name: string;
          seller_handle: string;
          seller_avatar: string | null;
          seller_rating: number;
          condition: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          seller_user_id?: string | null;
          title: string;
          description?: string | null;
          starting_bid_zar: number;
          current_bid_zar: number;
          reserve_price_zar?: number;
          highest_bidder?: string | null;
          highest_bidder_avatar?: string | null;
          bids_count?: number;
          start_time?: string | null;
          end_time: string;
          is_ended?: boolean;
          is_sold?: boolean;
          image_url: string;
          macro_category: string;
          category: string;
          subcategory?: string | null;
          seller_id?: string | null;
          seller_name: string;
          seller_handle: string;
          seller_avatar?: string | null;
          seller_rating?: number;
          condition?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          seller_user_id?: string | null;
          title?: string;
          description?: string | null;
          starting_bid_zar?: number;
          current_bid_zar?: number;
          reserve_price_zar?: number;
          highest_bidder?: string | null;
          highest_bidder_avatar?: string | null;
          bids_count?: number;
          start_time?: string | null;
          end_time?: string;
          is_ended?: boolean;
          is_sold?: boolean;
          image_url?: string;
          macro_category?: string;
          category?: string;
          subcategory?: string | null;
          seller_id?: string | null;
          seller_name?: string;
          seller_handle?: string;
          seller_avatar?: string | null;
          seller_rating?: number;
          condition?: string | null;
          created_at?: string;
        };
      };
      live_streams: {
        Row: {
          id: string;
          creator_user_id: string | null;
          creator_name: string;
          creator_avatar: string | null;
          creator_handle: string | null;
          category: string;
          subcategory: string | null;
          macro_category: string;
          thumbnail_url: string;
          viewer_count: number;
          followers_count: number;
          is_live: boolean;
          hype_boosts: number;
          agora_channel_name: string | null;
          current_item: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          creator_user_id?: string | null;
          creator_name: string;
          creator_avatar?: string | null;
          creator_handle?: string | null;
          category: string;
          subcategory?: string | null;
          macro_category: string;
          thumbnail_url: string;
          viewer_count?: number;
          followers_count?: number;
          is_live?: boolean;
          hype_boosts?: number;
          agora_channel_name?: string | null;
          current_item?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          creator_user_id?: string | null;
          creator_name?: string;
          creator_avatar?: string | null;
          creator_handle?: string | null;
          category?: string;
          subcategory?: string | null;
          macro_category?: string;
          thumbnail_url?: string;
          viewer_count?: number;
          followers_count?: number;
          is_live?: boolean;
          hype_boosts?: number;
          agora_channel_name?: string | null;
          current_item?: Json | null;
          created_at?: string;
        };
      };
      bids: {
        Row: {
          id: string;
          bidder_id: string | null;
          auction_id: string | null;
          item_id: string | null;
          stream_id: string | null;
          bidder_name: string;
          bidder_handle: string;
          amount_zar: number;
          is_winning: boolean;
          is_pre_bid: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          bidder_id?: string | null;
          auction_id?: string | null;
          item_id?: string | null;
          stream_id?: string | null;
          bidder_name: string;
          bidder_handle: string;
          amount_zar: number;
          is_winning?: boolean;
          is_pre_bid?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          bidder_id?: string | null;
          auction_id?: string | null;
          item_id?: string | null;
          stream_id?: string | null;
          bidder_name?: string;
          bidder_handle?: string;
          amount_zar?: number;
          is_winning?: boolean;
          is_pre_bid?: boolean;
          created_at?: string;
        };
      };
      stream_chats: {
        Row: {
          id: string;
          user_id: string | null;
          stream_id: string;
          username: string;
          user_handle: string | null;
          user_avatar: string | null;
          text: string;
          is_system: boolean;
          is_bid: boolean;
          bid_amount: number | null;
          is_winner_notification: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          stream_id: string;
          username: string;
          user_handle?: string | null;
          user_avatar?: string | null;
          text: string;
          is_system?: boolean;
          is_bid?: boolean;
          bid_amount?: number | null;
          is_winner_notification?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          stream_id?: string;
          username?: string;
          user_handle?: string | null;
          user_avatar?: string | null;
          text?: string;
          is_system?: boolean;
          is_bid?: boolean;
          bid_amount?: number | null;
          is_winner_notification?: boolean;
          created_at?: string;
        };
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          buyer_id: string | null;
          seller_id: string | null;
          buyer_name: string;
          buyer_handle: string;
          seller_name: string;
          seller_handle: string;
          item_title: string;
          item_image_url: string | null;
          subtotal_zar: number;
          shipping_cost_zar: number;
          escrow_fee_zar: number;
          total_zar: number;
          carrier: string;
          shipping_address_or_locker: string;
          tracking_number: string | null;
          status:
            | 'HELD_IN_ESCROW'
            | 'SHIPPED'
            | 'DELIVERED_RELEASED'
            | 'DISPUTED';
          created_at: string;
        };
        Insert: {
          id?: string;
          order_number: string;
          buyer_id?: string | null;
          seller_id?: string | null;
          buyer_name: string;
          buyer_handle: string;
          seller_name: string;
          seller_handle: string;
          item_title: string;
          item_image_url?: string | null;
          subtotal_zar: number;
          shipping_cost_zar?: number;
          escrow_fee_zar: number;
          total_zar: number;
          carrier?: string;
          shipping_address_or_locker: string;
          tracking_number?: string | null;
          status?:
            | 'HELD_IN_ESCROW'
            | 'SHIPPED'
            | 'DELIVERED_RELEASED'
            | 'DISPUTED';
          created_at?: string;
        };
        Update: {
          id?: string;
          order_number?: string;
          buyer_id?: string | null;
          seller_id?: string | null;
          buyer_name?: string;
          buyer_handle?: string;
          seller_name?: string;
          seller_handle?: string;
          item_title?: string;
          item_image_url?: string | null;
          subtotal_zar?: number;
          shipping_cost_zar?: number;
          escrow_fee_zar?: number;
          total_zar?: number;
          carrier?: string;
          shipping_address_or_locker?: string;
          tracking_number?: string | null;
          status?:
            | 'HELD_IN_ESCROW'
            | 'SHIPPED'
            | 'DELIVERED_RELEASED'
            | 'DISPUTED';
          created_at?: string;
        };
      };
      escrow_transactions: {
        Row: {
          id: string;
          buyer_id: string | null;
          seller_id: string | null;
          item_title: string;
          amount_zar: number;
          escrow_fee_zar: number;
          status:
            | 'held_in_escrow'
            | 'shipped'
            | 'delivered'
            | 'released_to_seller'
            | 'disputed';
          tracking_code: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          buyer_id?: string | null;
          seller_id?: string | null;
          item_title: string;
          amount_zar: number;
          escrow_fee_zar: number;
          status?:
            | 'held_in_escrow'
            | 'shipped'
            | 'delivered'
            | 'released_to_seller'
            | 'disputed';
          tracking_code?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          buyer_id?: string | null;
          seller_id?: string | null;
          item_title?: string;
          amount_zar?: number;
          escrow_fee_zar?: number;
          status?:
            | 'held_in_escrow'
            | 'shipped'
            | 'delivered'
            | 'released_to_seller'
            | 'disputed';
          tracking_code?: string | null;
          created_at?: string;
        };
      };
      escrow_disputes: {
        Row: {
          id: string;
          opened_by_id: string | null;
          order_number: string;
          opened_by: string;
          issue_description: string;
          dispute_amount_zar: number;
          status: 'Under Mediation' | 'Refund Buyer' | 'Release to Seller';
          admin_notes: string | null;
          resolved_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          opened_by_id?: string | null;
          order_number: string;
          opened_by: string;
          issue_description: string;
          dispute_amount_zar: number;
          status?: 'Under Mediation' | 'Refund Buyer' | 'Release to Seller';
          admin_notes?: string | null;
          resolved_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          opened_by_id?: string | null;
          order_number?: string;
          opened_by?: string;
          issue_description?: string;
          dispute_amount_zar?: number;
          status?: 'Under Mediation' | 'Refund Buyer' | 'Release to Seller';
          admin_notes?: string | null;
          resolved_at?: string | null;
          created_at?: string;
        };
      };
      scraped_market_comps: {
        Row: {
          id: string;
          query_or_url: string;
          exact_model: string | null;
          reference_number: string | null;
          average_comp_zar: number | null;
          low_zar: number | null;
          high_zar: number | null;
          comps: Json | null;
          source_count: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          query_or_url: string;
          exact_model?: string | null;
          reference_number?: string | null;
          average_comp_zar?: number | null;
          low_zar?: number | null;
          high_zar?: number | null;
          comps?: Json | null;
          source_count?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          query_or_url?: string;
          exact_model?: string | null;
          reference_number?: string | null;
          average_comp_zar?: number | null;
          low_zar?: number | null;
          high_zar?: number | null;
          comps?: Json | null;
          source_count?: number;
          created_at?: string;
        };
      };
    };
    Views: {
      streams: {
        Row: {
          id: string;
          creator_name: string;
          creator_avatar: string | null;
          creator_handle: string | null;
          category: string;
          subcategory: string | null;
          macro_category: string;
          thumbnail_url: string;
          viewer_count: number;
          followers_count: number;
          is_live: boolean;
          hype_boosts: number;
          agora_channel_name: string | null;
          current_item: Json | null;
          created_at: string;
        };
      };
    };
  };
}
