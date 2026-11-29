import React, { useMemo, useState } from 'react';
import { LiveStream, TimedAuctionListing } from '../types';

interface CreativesExploreViewProps {
  onBack: () => void;
  onNavigate?: (view: any) => void;
  onSelectStream: (stream: LiveStream) => void;
  onRouteToCheckout: (item: {
    itemId?: string;
    title: string;
    price: number;
    sellerName: string;
    sellerHandle?: string;
    imageUrl: string;
    isDigital?: boolean;
  }) => void;
  showToast: (msg: string, icon?: string) => void;
  timedAuctions: TimedAuctionListing[];
  canParticipate?: boolean;
  onRequireVerificationOrAuth?: () => void;
}

interface CreativeArtCard {
  id: string;
  title: string;
  creatorName: string;
  creatorHandle: string;
  creatorAvatar: string;
  imageUrl: string;
  isLive: boolean;
  priceZAR: number;
  category: string;
  endsAt?: string;
  bidsCount: number;
}

export default function CreativesExploreView({
  onBack,
  onNavigate,
  onRouteToCheckout,
  showToast,
  timedAuctions,
  canParticipate = true,
  onRequireVerificationOrAuth,
}: CreativesExploreViewProps) {
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('All');
  const [activeDetailItem, setActiveDetailItem] = useState<CreativeArtCard | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [currentBidZAR, setCurrentBidZAR] = useState(0);
  const [bidsCounter, setBidsCounter] = useState(0);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('shop4x_creatives_bookmarks');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const creativeListings: CreativeArtCard[] = useMemo(() => {
    return (timedAuctions || [])
      .filter((t) => {
        const macro = String(t.macroCategory || '').toLowerCase();
        const cat = String(t.category || '').toLowerCase();
        return (
          macro === 'spark' ||
          macro === 'creatives' ||
          cat.includes('art') ||
          cat.includes('creative') ||
          cat.includes('spark') ||
          cat.includes('3d') ||
          cat.includes('sculpture') ||
          cat.includes('custom')
        );
      })
      .map((t) => ({
        id: t.id,
        title: t.title,
        creatorName: t.sellerName || 'Blaka Creator',
        creatorHandle: t.sellerHandle || '@blaka_creator',
        creatorAvatar: t.sellerAvatar || '',
        imageUrl: t.imageUrl || '',
        isLive: false,
        priceZAR: Number(t.currentBidZAR || t.startingBidZAR || 0),
        category: t.subcategory || t.category || 'Art',
        endsAt: t.endTime,
        bidsCount: Number(t.bidsCount || 0),
      }));
  }, [timedAuctions]);

  const categoriesList = ['All', 'Art', 'Vintage', 'NFTs & 3D', 'Treasures', 'Sculptures', 'Customs'];

  const filteredArts = useMemo(() => {
    if (selectedSubcategory === 'All') return creativeListings;
    const q = selectedSubcategory.toLowerCase();
    return creativeListings.filter((item) => item.category.toLowerCase().includes(q));
  }, [creativeListings, selectedSubcategory]);

  const toggleBookmark = (artId: string, title: string) => {
    setBookmarkedIds((prev) => {
      const exists = prev.includes(artId);
      const next = exists ? prev.filter((id) => id !== artId) : [...prev, artId];
      try {
        localStorage.setItem('shop4x_creatives_bookmarks', JSON.stringify(next));
      } catch {}
      showToast(
        exists ? `Removed "${title}" from saved drops` : `Saved "${title}" to drop alerts`,
        exists ? 'bookmark_remove' : 'bookmark'
      );
      return next;
    });
  };

  const handleOpenDetail = (art: CreativeArtCard) => {
    setActiveDetailItem(art);
    setCurrentBidZAR(art.priceZAR);
    setBidsCounter(art.bidsCount);
    setIsDetailModalOpen(true);
  };

  const handlePlaceBidOnDetail = () => {
    if (!activeDetailItem) return;
    if (!canParticipate) {
      if (onRequireVerificationOrAuth) {
        onRequireVerificationOrAuth();
      } else {
        showToast('Please verify your email or log in before placing a bid.', 'lock');
      }
      return;
    }
    const increment = Math.max(50, Math.round(currentBidZAR * 0.05));
    const newPrice = currentBidZAR + increment;
    setCurrentBidZAR(newPrice);
    setBidsCounter((prev) => prev + 1);
    showToast(`Bid placed! R ${newPrice.toLocaleString()} is now the highest bid.`, 'gavel');
  };

  const handleInstantBuy = () => {
    if (!activeDetailItem) return;
    onRouteToCheckout({
      itemId: activeDetailItem.id,
      title: activeDetailItem.title,
      price: currentBidZAR,
      sellerName: activeDetailItem.creatorHandle,
      sellerHandle: activeDetailItem.creatorHandle,
      imageUrl: activeDetailItem.imageUrl,
    });
  };

  return (
    <div className="min-h-full bg-white text-[#0D0F14] font-sans antialiased pb-28 selection:bg-black selection:text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-5 sm:py-7 space-y-6">
        {/* TOP BAR */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="w-10 h-10 rounded-full bg-white border border-neutral-200 hover:bg-neutral-100 flex items-center justify-center text-neutral-800 transition-colors cursor-pointer shadow-xs"
              title="Back"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            </button>

            <div className="w-10 h-10 rounded-full bg-white border border-neutral-200 flex items-center justify-center text-neutral-800 shadow-xs">
              <span className="material-symbols-outlined text-[20px]">widgets</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => {
                if (onNavigate) {
                  onNavigate('inbox');
                } else {
                  showToast('No new notifications', 'notifications');
                }
              }}
              className="relative w-10 h-10 rounded-full bg-white border border-neutral-200 hover:bg-neutral-100 flex items-center justify-center text-neutral-800 transition-colors cursor-pointer shadow-xs"
              title="Notifications"
            >
              <span className="material-symbols-outlined text-[20px]">notifications_none</span>
            </button>

            <button
              onClick={() => {
                if (onNavigate) {
                  onNavigate('browse');
                } else {
                  showToast('Search live art drops', 'search');
                }
              }}
              className="w-10 h-10 rounded-full bg-white border border-neutral-200 hover:bg-neutral-100 flex items-center justify-center text-neutral-800 transition-colors cursor-pointer shadow-xs"
              title="Search and Browse"
            >
              <span className="material-symbols-outlined text-[20px]">search</span>
            </button>
          </div>
        </div>

        {/* HEADLINE */}
        <div className="pt-2">
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#0D0F14]">
            Bid on Art. <span className="text-[#14532D]">Live.</span>
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-medium mt-1">
            Blaka Creatives: Original artworks, 3D prototypes, digital drops, and verified artist studio auctions.
          </p>
        </div>

        {/* CATEGORIES */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-[#111111] tracking-tight">Categories</h2>
            <button
              onClick={() => {
                if (onNavigate) {
                  onNavigate('browse');
                } else {
                  setSelectedSubcategory('All');
                }
              }}
              className="text-xs font-bold text-neutral-500 hover:text-black transition-colors cursor-pointer"
            >
              View all
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {categoriesList.map((cat) => {
              const isSelected = selectedSubcategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedSubcategory(cat)}
                  className={`px-5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shadow-2xs ${
                    isSelected
                      ? 'bg-[#0D0F14] text-white font-black'
                      : 'bg-[#F7F8FA] border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* REAL LISTINGS OR CLEAN EMPTY STATE */}
        {filteredArts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-neutral-200 bg-[#F8FAFC] p-12 text-center space-y-3">
            <span className="material-symbols-outlined text-[42px] text-neutral-300">palette</span>
            <h3 className="text-base font-black text-[#0D0F14]">No creative drops listed yet</h3>
            <p className="text-xs text-neutral-500 max-w-md mx-auto">
              Verified South African artists, sculptors, and 3D makers publishing on Blaka will appear here in real time.
            </p>
            {onNavigate && (
              <div className="pt-2 flex items-center justify-center gap-2">
                <button
                  onClick={() => onNavigate('apply-seller')}
                  className="px-5 py-2.5 rounded-full bg-[#0D0F14] hover:bg-neutral-800 text-white text-xs font-bold cursor-pointer"
                >
                  Apply as a Creator
                </button>
                <button
                  onClick={() => onNavigate('browse')}
                  className="px-5 py-2.5 rounded-full bg-white border border-neutral-200 hover:bg-neutral-100 text-neutral-800 text-xs font-bold cursor-pointer"
                >
                  Browse Marketplace
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pt-2">
            {filteredArts.map((art) => (
              <div
                key={art.id}
                onClick={() => handleOpenDetail(art)}
                className="relative rounded-3xl overflow-hidden bg-neutral-900 border border-neutral-200 shadow-md group cursor-pointer transition-all hover:shadow-xl aspect-[4/5] flex flex-col justify-between p-4"
              >
                {art.imageUrl ? (
                  <img
                    src={art.imageUrl}
                    alt={art.title}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-neutral-800 to-neutral-950" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/25 pointer-events-none" />

                <div className="relative z-10 flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-full bg-black/60 text-white text-[10px] font-bold uppercase tracking-wider">
                    {art.category}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleBookmark(art.id, art.title);
                    }}
                    className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
                      bookmarkedIds.includes(art.id)
                        ? 'bg-[#14532D] text-white'
                        : 'bg-black/50 text-white hover:bg-black/70'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {bookmarkedIds.includes(art.id) ? 'bookmark' : 'bookmark_border'}
                    </span>
                  </button>
                </div>

                <div className="relative z-10 text-white space-y-2">
                  <h4 className="text-sm font-black line-clamp-2">{art.title}</h4>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-neutral-300 truncate">{art.creatorHandle}</span>
                    <span className="text-xs font-black font-mono bg-white/20 backdrop-blur-md px-3 py-1 rounded-full">
                      R {art.priceZAR.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* DETAIL MODAL */}
      {isDetailModalOpen && activeDetailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 border border-neutral-200 shadow-2xl relative space-y-5 max-h-[95vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-1">
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="w-9 h-9 rounded-full bg-neutral-100 border border-neutral-200 hover:bg-neutral-200 flex items-center justify-center text-neutral-800 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              </button>

              <button
                onClick={() => toggleBookmark(activeDetailItem.id, activeDetailItem.title)}
                aria-label="Toggle drop alert bookmark"
                className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                  bookmarkedIds.includes(activeDetailItem.id)
                    ? 'bg-black border-black text-white'
                    : 'bg-neutral-100 border-neutral-200 hover:bg-neutral-200 text-neutral-800'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {bookmarkedIds.includes(activeDetailItem.id) ? 'notifications_active' : 'notifications_none'}
                </span>
              </button>
            </div>

            <div>
              <h2 className="text-2xl font-black text-[#0D0F14] tracking-tight">
                Curated <span className="text-[#14532D]">Drops</span>
              </h2>
            </div>

            <div className="relative rounded-3xl overflow-hidden aspect-[4/4.5] bg-neutral-900 border border-neutral-200 shadow-lg flex flex-col justify-end p-4">
              {activeDetailItem.imageUrl && (
                <img
                  src={activeDetailItem.imageUrl}
                  alt={activeDetailItem.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/20 pointer-events-none" />

              <div className="relative z-10 flex items-center gap-2.5 bg-black/60 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/20 text-white">
                <div className="min-w-0">
                  <h4 className="text-xs font-black truncate">{activeDetailItem.title}</h4>
                  <p className="text-[10px] text-neutral-300 truncate">{activeDetailItem.creatorHandle}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-4 border border-neutral-200 shadow-sm flex items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-neutral-400 block">
                  Current Price
                </span>
                <div className="text-base font-mono font-black text-neutral-900">
                  R {currentBidZAR.toLocaleString()}
                </div>
                <span className="text-[10px] text-emerald-600 font-bold block mt-0.5">
                  {bidsCounter} {bidsCounter === 1 ? 'bid' : 'bids'} placed
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handlePlaceBidOnDetail}
                  className="px-4 py-3 rounded-full bg-[#111111] hover:bg-neutral-800 text-white text-xs font-black cursor-pointer whitespace-nowrap"
                >
                  Place Bid
                </button>
                <button
                  onClick={handleInstantBuy}
                  className="px-4 py-3 rounded-full bg-[#FF3838] hover:bg-[#0A0A0A] text-white text-xs font-black cursor-pointer whitespace-nowrap"
                >
                  Buy Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
