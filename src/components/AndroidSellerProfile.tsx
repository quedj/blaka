import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Heart,
  MapPin,
  Radio,
  Share2,
  ShieldCheck,
  Star,
} from 'lucide-react';

export interface SellerProfileItem {
  id: string;
  title: string;
  image: string;
  priceZAR: number;
  categoryLabel: string;
  interestCount: number;
  isOnShow?: boolean;
  isFlashDrop?: boolean;
  remainingLabel?: string;
}

export interface SellerProfileData {
  name: string;
  handle: string;
  avatar: string;
  location: string;
  bio: string;
  followers: string;
  rating: number;
  soldTotal: number;
  isLive: boolean;
  liveChannelId?: string;
  liveTitle?: string;
  liveViewers?: number;
  items: SellerProfileItem[];
  reviews: Array<{ user: string; rating: number; comment: string }>;
}

interface AndroidSellerProfileProps {
  seller: SellerProfileData;
  isFollowing: boolean;
  likedItemIds: Set<string>;
  onBack: () => void;
  onToggleFollow: () => void;
  onToggleLikeItem: (itemId: string, title: string) => void;
  onOpenLiveRoom?: (channelId: string) => void;
  onSelectItem?: (itemId: string) => void;
  showToast: (msg: string, icon?: string) => void;
}

export default function AndroidSellerProfile({
  seller,
  isFollowing,
  likedItemIds,
  onBack,
  onToggleFollow,
  onToggleLikeItem,
  onOpenLiveRoom,
  onSelectItem,
  showToast,
}: AndroidSellerProfileProps) {
  const [activeTab, setActiveTab] = useState<'drops' | 'catalog' | 'reviews'>('drops');

  const flashDropItems = seller.items.filter((i) => i.isFlashDrop);
  const catalogItems = seller.items;

  return (
    <div className="fixed inset-0 z-[70] bg-white text-[#0A0A0A] flex flex-col overflow-hidden animate-fadeIn">
      {/* Top Header */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-neutral-100 px-4 pt-[max(env(safe-area-inset-top),12px)] pb-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 rounded-full bg-[#F4F5F6] flex items-center justify-center text-[#0A0A0A] cursor-pointer active:scale-90"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="min-w-0 text-center">
          <p className="text-xs font-black text-[#0A0A0A] truncate">{seller.handle}</p>
          <p className="text-[10px] font-semibold text-[#14532D] inline-flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" />
            Verified Blaka Seller
          </p>
        </div>

        <button
          type="button"
          onClick={() => showToast(`Shared ${seller.name}'s profile link`, 'share')}
          className="w-9 h-9 rounded-full bg-[#F4F5F6] flex items-center justify-center text-[#0A0A0A] cursor-pointer active:scale-90"
          aria-label="Share seller profile"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto pb-24 no-scrollbar">
        {/* Seller Identity Card */}
        <div className="px-5 pt-5 pb-4 space-y-4">
          <div className="flex items-center gap-4">
            <div
              className={`w-[76px] h-[76px] rounded-full p-[2.5px] shrink-0 ${
                seller.isLive
                  ? 'bg-gradient-to-tr from-[#14532D] via-[#7CE84E] to-[#7CE84E]'
                  : 'bg-neutral-200'
              }`}
            >
              <div className="w-full h-full rounded-full bg-white p-[2px] overflow-hidden">
                <img
                  src={seller.avatar}
                  alt={seller.name}
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
            </div>

            <div className="flex-1 min-w-0 space-y-1">
              <h1 className="text-[19px] font-black text-[#0A0A0A] leading-tight truncate">
                {seller.name}
              </h1>
              <p className="text-xs font-medium text-neutral-500 inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#14532D]" />
                {seller.location}
              </p>
              <div className="flex items-center gap-3 pt-1 text-xs">
                <span>
                  <strong className="font-black text-[#0A0A0A]">{seller.followers}</strong>{' '}
                  <span className="text-neutral-500">Followers</span>
                </span>
                <span>
                  <strong className="font-black text-[#0A0A0A]">{seller.soldTotal}</strong>{' '}
                  <span className="text-neutral-500">Sold</span>
                </span>
                <span className="inline-flex items-center gap-0.5 font-black text-[#0A0A0A]">
                  <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                  {seller.rating}
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-neutral-600">{seller.bio}</p>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleFollow}
              className={`flex-1 h-10 rounded-full text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                isFollowing
                  ? 'bg-[#E4FCD6] text-[#14532D] border border-[#14532D]/20'
                  : 'bg-[#0A0A0A] text-[#7CE84E]'
              }`}
            >
              {isFollowing ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Following</span>
                </>
              ) : (
                <span>+ Follow Seller</span>
              )}
            </button>

            {seller.isLive && seller.liveChannelId && onOpenLiveRoom && (
              <button
                type="button"
                onClick={() => onOpenLiveRoom(seller.liveChannelId!)}
                className="flex-1 h-10 rounded-full bg-[#7CE84E] text-[#0A0A0A] text-xs font-black inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
              >
                <Radio className="w-4 h-4" />
                <span>Watch Live ({seller.liveViewers || 0})</span>
              </button>
            )}
          </div>
        </div>

        {/* Clean Segmented Tabs */}
        <div className="px-5 border-b border-neutral-100 flex items-center gap-2">
          {[
            { id: 'drops', label: `Flash Drops (${flashDropItems.length})` },
            { id: 'catalog', label: `Show Items (${catalogItems.length})` },
            { id: 'reviews', label: `Reviews (${seller.reviews.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`pb-2.5 px-2 text-xs font-black border-b-2 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#14532D] text-[#0A0A0A]'
                  : 'border-transparent text-neutral-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="p-4">
          {(activeTab === 'drops' || activeTab === 'catalog') && (
            <div className="grid grid-cols-2 gap-3">
              {(activeTab === 'drops' ? flashDropItems : catalogItems).map((item) => {
                const isLiked = likedItemIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => onSelectItem?.(item.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && onSelectItem?.(item.id)}
                    className="flex flex-col text-left cursor-pointer active:scale-[0.98] transition-transform"
                  >
                    <div className="relative aspect-square rounded-[18px] bg-[#F5F6F7] overflow-hidden border border-neutral-100">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                      <span
                        className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-black ${
                          item.isOnShow
                            ? 'bg-[#7CE84E] text-[#0A0A0A]'
                            : item.isFlashDrop
                              ? 'bg-[#14532D] text-[#7CE84E]'
                              : 'bg-black/70 text-white'
                        }`}
                      >
                        {item.isOnShow
                          ? 'ON SHOW'
                          : item.isFlashDrop
                            ? item.remainingLabel || 'FLASH DROP'
                            : 'PREVIEW ONLY'}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleLikeItem(item.id, item.title);
                        }}
                        className="absolute top-2 right-2 px-2 h-7 rounded-full bg-white/95 shadow-xs inline-flex items-center gap-1 cursor-pointer active:scale-90"
                        aria-label="Show interest"
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            isLiked ? 'fill-[#14532D] text-[#14532D]' : 'text-neutral-600'
                          }`}
                        />
                        <span className="text-[10px] font-black text-[#0A0A0A]">
                          {item.interestCount}
                        </span>
                      </button>
                    </div>

                    <div className="pt-2 space-y-0.5">
                      <p className="text-[10px] font-bold text-[#14532D] truncate">
                        {item.categoryLabel}
                      </p>
                      <p className="text-xs font-bold text-[#0A0A0A] line-clamp-2 leading-snug">
                        {item.title}
                      </p>
                      <div className="flex items-center justify-between pt-0.5">
                        <span className="text-[13px] font-black text-[#0A0A0A]">
                          R {item.priceZAR.toLocaleString()}
                        </span>
                        {item.isFlashDrop && (
                          <span className="inline-flex items-center gap-0.5 text-[9.5px] font-bold text-neutral-500">
                            <Clock className="w-3 h-3" />
                            Timed
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-2.5">
              {seller.reviews.map((rev, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#F6F8F6] border border-neutral-100 p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-[#0A0A0A]">{rev.user}</span>
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#14532D]">
                      <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
