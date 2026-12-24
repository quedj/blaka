import React, { useState, useEffect } from 'react';
import { TimedAuctionListing, MacroCategory } from '../types';
import { MACRO_CATEGORIES } from '../services/mockBackend';

interface TimedAuctionsProps {
  timedAuctions: TimedAuctionListing[];
  currentUserHandle?: string;
  joinedAuctionIds?: string[];
  hasRegisteredCard?: boolean;
  onRequestJoinAuction?: (
    auction: { id: string; title: string; sellerHandle?: string; imageUrl?: string },
    onReady?: () => void
  ) => boolean;
  onPlaceBid: (auctionId: string, newBidAmount: number, bidderName: string) => Promise<boolean> | boolean | void;
  onWinAuction: (item: {
    auctionId?: string;
    title: string;
    price: number;
    sellerName: string;
    sellerHandle?: string;
    imageUrl: string;
    isDigital?: boolean;
  }) => void;
  onNavigateHome: () => void;
  onNavigateStorefront?: (sellerId: string) => void;
  showToast: (msg: string, icon?: string) => void;
  isSeller?: boolean;
  onOpenCreateTimedAuction?: () => void;
}

export default function TimedAuctions({
  timedAuctions,
  currentUserHandle = '@member',
  joinedAuctionIds = [],
  hasRegisteredCard = false,
  onRequestJoinAuction,
  onPlaceBid,
  onWinAuction,
  onNavigateHome,
  onNavigateStorefront,
  showToast,
  isSeller,
  onOpenCreateTimedAuction,
}: TimedAuctionsProps) {
  const [selectedMacro, setSelectedMacro] = useState<MacroCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [selectedAuction, setSelectedAuction] = useState<TimedAuctionListing | null>(null);
  const [customBidAmount, setCustomBidAmount] = useState<string>('');
  const [timeRemainingMap, setTimeRemainingMap] = useState<Record<string, number>>({});

  // Compute real remaining seconds from auction.endTime
  useEffect(() => {
    const computeRemaining = () => {
      const next: Record<string, number> = {};
      const now = Date.now();
      timedAuctions.forEach((auction) => {
        const endMs = auction.endTime ? new Date(auction.endTime).getTime() : 0;
        const secs = endMs > now ? Math.floor((endMs - now) / 1000) : 0;
        next[auction.id] = secs;
      });
      return next;
    };

    setTimeRemainingMap(computeRemaining());

    const interval = setInterval(() => {
      setTimeRemainingMap(computeRemaining());
    }, 1000);

    return () => clearInterval(interval);
  }, [timedAuctions]);

  const formatTimer = (seconds: number) => {
    if (seconds <= 0) return '00:00:00 â€¢ ENDED';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const filteredAuctions = timedAuctions.filter((auction) => {
    const matchesMacro = selectedMacro === 'all' || auction.macroCategory === selectedMacro;
    const matchesSearch =
      auction.title.toLowerCase().includes(search.toLowerCase()) ||
      auction.subcategory.toLowerCase().includes(search.toLowerCase()) ||
      auction.sellerName.toLowerCase().includes(search.toLowerCase());
    return matchesMacro && matchesSearch;
  });

  const cleanHandle = currentUserHandle.startsWith('@')
    ? currentUserHandle
    : `@${currentUserHandle}`;

  const checkEligibility = (auction: TimedAuctionListing, onReady?: () => void): boolean => {
    if (!onRequestJoinAuction) return true;
    return onRequestJoinAuction(
      {
        id: auction.id,
        title: auction.title,
        sellerHandle: auction.sellerHandle,
        imageUrl: auction.imageUrl,
      },
      onReady
    );
  };

  const handleQuickBid = async (auction: TimedAuctionListing, increment: number) => {
    if (!checkEligibility(auction, () => { void handleQuickBid(auction, increment); })) {
      return;
    }
    const nextBid = auction.currentBidZAR + increment;
    const ok = await onPlaceBid(auction.id, nextBid, cleanHandle);
    if (ok !== false) {
      showToast(`Placed bid of R ${nextBid.toLocaleString()} on ${auction.title}`, 'gavel');
    }
  };

  const handleCustomBidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAuction) return;
    if (!checkEligibility(selectedAuction)) return;
    const parsed = parseInt(customBidAmount, 10);
    if (isNaN(parsed) || parsed <= selectedAuction.currentBidZAR) {
      showToast(`Bid must be greater than current bid R ${selectedAuction.currentBidZAR.toLocaleString()}`, 'error');
      return;
    }
    const ok = await onPlaceBid(selectedAuction.id, parsed, cleanHandle);
    if (ok !== false) {
      showToast(`Bid of R ${parsed.toLocaleString()} confirmed as ${cleanHandle}!`, 'verified');
      setSelectedAuction(null);
      setCustomBidAmount('');
    }
  };

  return (
    <div className="min-h-full bg-white text-black p-4 sm:p-6 pb-24 antialiased selection:bg-black selection:text-white">
      <div className="max-w-7xl mx-auto w-full space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <button
                onClick={onNavigateHome}
                className="flex items-center gap-1 text-xs font-bold text-neutral-500 hover:text-black cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                <span>Home</span>
              </button>
              <span className="text-neutral-300">â€¢</span>
              <span className="px-2 py-0.5 rounded-full bg-black text-white text-[9px] font-black uppercase tracking-widest">
                TIMED AUCTIONS
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-950">
              Scheduled &amp; Timed Auctions
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
              No live stream required. Place bids 24/7 on rare historical grails, prototypes &amp; wholesale cartons.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isSeller && onOpenCreateTimedAuction && (
              <button
                onClick={onOpenCreateTimedAuction}
                className="px-4 py-2 bg-[#8941FF] hover:bg-[#e04e18] text-white rounded-full text-xs font-black transition-all cursor-pointer shadow-md flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">add_circle</span>
                <span>List Timed Auction</span>
              </button>
            )}

            <div className="px-3.5 py-1.5 rounded-full bg-neutral-100 border border-neutral-200 text-xs font-mono font-bold text-neutral-800 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{timedAuctions.length} Active Lots Ticking</span>
            </div>
          </div>
        </div>

        {/* Macro Category Filter Pills (The 4 Pillars) */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setSelectedMacro('all')}
              className={`px-4 py-2 text-xs font-black rounded-full transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                selectedMacro === 'all'
                  ? 'bg-black text-white shadow-xs'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              âœ¦ All Scheduled Lots ({timedAuctions.length})
            </button>

            {MACRO_CATEGORIES.map((macro) => {
              const count = timedAuctions.filter((a) => a.macroCategory === macro.id).length;
              const isSelected = selectedMacro === macro.id;
              return (
                <button
                  key={macro.id}
                  onClick={() => setSelectedMacro(macro.id)}
                  className={`px-4 py-2 text-xs font-black rounded-full transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2 ${
                    isSelected
                      ? 'bg-black text-white shadow-xs'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]">{macro.icon}</span>
                  <span>{macro.title}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'bg-neutral-200 text-neutral-800'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Macro Banner */}
          {selectedMacro !== 'all' && (
            <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-black text-white text-[9px] font-black uppercase">
                  {MACRO_CATEGORIES.find((m) => m.id === selectedMacro)?.badge}
                </span>
                <span className="font-bold text-neutral-900">
                  {MACRO_CATEGORIES.find((m) => m.id === selectedMacro)?.tagline}
                </span>
              </div>
              <span className="text-[11px] text-neutral-500 hidden sm:inline">
                Highest bidder automatically declared winner at zero
              </span>
            </div>
          )}
        </div>

        {/* Search Input Bar */}
        <div className="relative w-full">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
            <span className="material-symbols-outlined text-[18px]">search</span>
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search scheduled lots by grail name, category, or seller..."
            className="w-full pl-10 pr-4 py-2.5 bg-neutral-100 border border-neutral-200 rounded-full text-xs text-neutral-900 placeholder-neutral-500 focus:bg-white focus:ring-1 focus:ring-black focus:border-black transition-all outline-none font-medium"
          />
        </div>

        {/* Timed Auctions Grid or Clean Empty State */}
        {filteredAuctions.length === 0 ? (
          <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-white border border-neutral-200 flex items-center justify-center mx-auto text-neutral-600">
              <span className="material-symbols-outlined text-[24px]">gavel</span>
            </div>
            <h3 className="text-base font-black text-neutral-950">
              {timedAuctions.length === 0 ? 'No Timed Auctions Live Yet' : 'No Matching Timed Lots'}
            </h3>
            <p className="text-xs text-neutral-600 max-w-md mx-auto">
              {timedAuctions.length === 0
                ? 'Scheduled timed auction lots published to the database will appear here automatically.'
                : 'Try adjusting your category filter or search keywords.'}
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAuctions.map((auction) => {
            const secsLeft = timeRemainingMap[auction.id] ?? 0;
            const isEnded = secsLeft <= 0 || auction.isEnded;
            const isJoined = joinedAuctionIds.includes(auction.id);
            const isUserLeading = Boolean(
              auction.highestBidder &&
                auction.highestBidder.replace(/^@+/, '').toLowerCase() ===
                  cleanHandle.replace(/^@+/, '').toLowerCase()
            );
            const reserveMet = auction.reservePriceZAR ? auction.currentBidZAR >= auction.reservePriceZAR : true;

            return (
              <div
                key={auction.id}
                className="bg-white rounded-3xl border border-neutral-200 overflow-hidden shadow-xs hover:shadow-xl hover:border-black transition-all flex flex-col group relative"
              >
                {/* Image and Countdown Timer Overlay */}
                <div className="relative aspect-4/3 w-full bg-neutral-900 overflow-hidden">
                  <img
                    src={auction.imageUrl}
                    alt={auction.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  
                  {/* Category Pill */}
                  <span className="absolute top-3 left-3 bg-black/80 backdrop-blur-md text-white text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                    {auction.subcategory}
                  </span>

                  {/* Digital Badge */}
                  {auction.isDigital && (
                    <span className="absolute top-3 right-3 bg-[#8941FF] text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-sm">
                      <span className="material-symbols-outlined text-[12px]">cloud_download</span>
                      <span>Digital 3D STL</span>
                    </span>
                  )}

                  {/* Countdown Bar Overlay */}
                  <div className="absolute bottom-3 inset-x-3 bg-black/90 backdrop-blur-md rounded-2xl p-2.5 border border-white/10 text-white flex items-center justify-between shadow-lg">
                    <div className="flex items-center gap-1.5">
                      <span className={`material-symbols-outlined text-[16px] ${isEnded ? 'text-red-500' : 'text-[#8941FF] animate-pulse'}`}>
                        timer
                      </span>
                      <span className="text-xs font-mono font-black tracking-wider">
                        {formatTimer(secsLeft)}
                      </span>
                    </div>

                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                      reserveMet ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-300'
                    }`}>
                      {reserveMet ? 'Reserve Met' : 'Reserve In Progress'}
                    </span>
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                  {/* Seller Header */}
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-neutral-100">
                    <div
                      onClick={() => onNavigateStorefront && onNavigateStorefront(auction.sellerId)}
                      className="flex items-center gap-2 cursor-pointer hover:underline"
                    >
                      <img
                        src={auction.sellerAvatar}
                        alt={auction.sellerName}
                        className="w-5 h-5 rounded-full object-cover ring-1 ring-neutral-200"
                      />
                      <span className="font-extrabold text-neutral-900">
                        {auction.sellerHandle.startsWith('@') ? auction.sellerHandle : `@${auction.sellerHandle}`}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-neutral-500">â­ {auction.sellerRating}</span>
                  </div>

                  {/* Title & Condition */}
                  <div>
                    <h3 className="text-sm font-black text-neutral-950 leading-snug line-clamp-2">
                      {auction.title}
                    </h3>
                    <p className="text-[11px] text-neutral-500 mt-1 line-clamp-2">
                      {auction.description}
                    </p>
                    <span className="inline-block mt-2 text-[10px] font-bold text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded-md">
                      Condition: {auction.condition}
                    </span>
                  </div>

                  {/* Bid Information Box */}
                  <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-2">
                    <div className="flex items-end justify-between">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-neutral-400 block">
                          Current Highest Bid
                        </span>
                        <span className="text-xl font-black text-neutral-950 font-mono">
                          R {auction.currentBidZAR.toLocaleString()}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-neutral-500 block">
                          {auction.bidsCount} Bids Placed
                        </span>
                        {auction.highestBidder && (
                          <span className={`text-[10px] font-black ${isUserLeading ? 'text-emerald-600' : 'text-neutral-700'}`}>
                            Lead: {auction.highestBidder.startsWith('@') ? auction.highestBidder : `@${auction.highestBidder}`}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Escrow badge */}
                    <div className="flex items-center gap-1.5 text-[10px] text-neutral-500 pt-1 border-t border-neutral-200">
                      <span className="material-symbols-outlined text-[13px] text-emerald-600">verified_user</span>
                      <span>Funds held safely in Blaka Escrow</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-1">
                    {isEnded ? (
                      isUserLeading ? (
                        <button
                          onClick={() => {
                            const proceed = () =>
                              onWinAuction({
                                auctionId: auction.id,
                                title: auction.title,
                                price: auction.currentBidZAR,
                                sellerName: auction.sellerName,
                                sellerHandle: auction.sellerHandle,
                                imageUrl: auction.imageUrl,
                                isDigital: auction.isDigital,
                              });
                            if (!checkEligibility(auction, proceed)) return;
                            proceed();
                          }}
                          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
                        >
                          <span className="material-symbols-outlined text-[16px]">celebration</span>
                          <span>You Won! Proceed to Checkout (R {auction.currentBidZAR.toLocaleString()})</span>
                        </button>
                      ) : (
                        <div className="w-full py-2.5 bg-neutral-200 text-neutral-600 font-bold text-xs rounded-full text-center">
                          Auction Closed â€¢ Won by{' '}
                          {auction.highestBidder?.startsWith('@')
                            ? auction.highestBidder
                            : `@${auction.highestBidder || 'buyer'}`}
                        </div>
                      )
                    ) : !(isJoined && hasRegisteredCard) ? (
                      <button
                        type="button"
                        onClick={() => checkEligibility(auction)}
                        className="w-full py-2.5 px-4 bg-[#8941FF] hover:bg-[#0A0A0A] active:scale-95 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-xs transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        <span className="material-symbols-outlined text-[15px]">credit_card</span>
                        <span>{hasRegisteredCard ? 'Join Auction to Bid' : 'Join & Register Card'}</span>
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <div className="text-[11px] font-bold text-emerald-700">
                          âœ“ Auction Joined Â· Card Verified
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleQuickBid(auction, 50)}
                            className="flex-1 py-2.5 bg-black hover:bg-neutral-800 active:scale-95 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-xs transition-all cursor-pointer"
                          >
                            +R50 Quick Bid
                          </button>
                          <button
                            onClick={() => handleQuickBid(auction, 200)}
                            className="flex-1 py-2.5 bg-neutral-100 hover:bg-neutral-200 active:scale-95 text-neutral-900 font-black text-xs uppercase tracking-wider rounded-full transition-all cursor-pointer border border-neutral-300"
                          >
                            +R200 Bid
                          </button>
                          <button
                            onClick={() => setSelectedAuction(auction)}
                            className="p-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-900 rounded-full transition-colors cursor-pointer border border-neutral-300"
                            title="Custom Max Bid"
                          >
                            <span className="material-symbols-outlined text-[16px]">tune</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>

      {/* Custom Bid Modal */}
      {selectedAuction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 text-black shadow-2xl relative border border-neutral-200 space-y-4">
            <button
              onClick={() => setSelectedAuction(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center text-xs cursor-pointer"
            >
              âœ•
            </button>

            <span className="text-[10px] font-black uppercase text-[#8941FF] tracking-widest block">
              TIMED AUCTION BID
            </span>

            <div className="flex items-center gap-3">
              <img
                src={selectedAuction.imageUrl}
                alt={selectedAuction.title}
                className="w-16 h-16 rounded-2xl object-cover border border-neutral-200 shrink-0"
              />
              <div className="min-w-0">
                <h3 className="text-xs font-black text-neutral-950 truncate">{selectedAuction.title}</h3>
                <span className="text-xs font-bold text-neutral-500">
                  Seller: {selectedAuction.sellerHandle.startsWith('@') ? selectedAuction.sellerHandle : `@${selectedAuction.sellerHandle}`}
                </span>
                <span className="text-sm font-black text-neutral-950 block font-mono">
                  Leading: R {selectedAuction.currentBidZAR.toLocaleString()}
                </span>
              </div>
            </div>

            <form onSubmit={handleCustomBidSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  Your Maximum Bid (ZAR)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-2.5 font-mono font-bold text-neutral-400">R</span>
                  <input
                    type="number"
                    value={customBidAmount}
                    onChange={(e) => setCustomBidAmount(e.target.value)}
                    placeholder={(selectedAuction.currentBidZAR + 100).toString()}
                    className="w-full pl-8 pr-4 py-2.5 rounded-full border border-neutral-300 text-sm font-mono font-bold focus:ring-2 focus:ring-black outline-none"
                    min={selectedAuction.currentBidZAR + 1}
                    required
                  />
                </div>
                <p className="text-[10px] text-neutral-500 mt-1">
                  If another user bids, the system will automatically bid up to your maximum in R50 increments.
                </p>
              </div>

              <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-200 text-xs text-neutral-600 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-neutral-900">
                  <span className="material-symbols-outlined text-[15px] text-emerald-600">verified_user</span>
                  <span>Escrow Guarantee</span>
                </div>
                <p className="text-[11px]">
                  Funds are authorized now, but only charged if you win at auction end.
                </p>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-black hover:bg-neutral-900 active:scale-95 text-white font-black text-xs uppercase tracking-wider rounded-full shadow-lg transition-all cursor-pointer"
              >
                Confirm Max Bid
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
