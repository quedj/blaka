import React, { useMemo, useState } from 'react';
import {
  InventoryItem,
  ItemAnalyticsRecord,
  StorefrontCollectionTag,
} from '../types';
import {
  STOREFRONT_COLLECTION_OPTIONS,
  getItemCollections,
} from '../services/storefrontTemplates';
import { trackItemAnalyticsEvent } from '../services/apiClient';
import {
  ArrowLeft,
  Eye,
  Heart,
  Share2,
  TrendingUp,
  Banknote,
  MousePointerClick,
  Gavel,
  ShoppingBag,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';

interface ItemAnalyticsDetailProps {
  item: InventoryItem;
  analytics?: ItemAnalyticsRecord | null;
  sellerHandle: string;
  onBack: () => void;
  onUpdateItem?: (updated: InventoryItem) => void;
  onOpenStorefront?: () => void;
  showToast: (msg: string, icon?: string) => void;
}

type MetricSeriesKey = 'views' | 'engagement' | 'earnings' | 'shares';

export default function ItemAnalyticsDetail({
  item,
  analytics,
  sellerHandle,
  onBack,
  onUpdateItem,
  onOpenStorefront,
  showToast,
}: ItemAnalyticsDetailProps) {
  const [chartMetric, setChartMetric] = useState<MetricSeriesKey>('views');
  const [copiedLink, setCopiedLink] = useState(false);

  const views = analytics?.views || 0;
  const storefrontViews = analytics?.storefrontViews || 0;
  const liveViews = analytics?.liveViews || 0;
  const marketplaceViews = Math.max(0, views - storefrontViews - liveViews);
  const clicks = analytics?.clicks || 0;
  const saves = analytics?.saves || 0;
  const shares = analytics?.shares || 0;
  const bidsCount = analytics?.bidsCount || 0;
  const unitsSold = analytics?.unitsSold || (item.isSold ? 1 : 0);
  const earningsZAR = analytics?.earningsZAR || (item.isSold ? item.price : 0);
  const escrowPendingZAR = analytics?.escrowPendingZAR || 0;

  const totalEngagement = clicks + saves + shares + bidsCount;
  const engagementRate = views > 0 ? ((totalEngagement / views) * 100).toFixed(1) : '0.0';
  const shareRate = views > 0 ? ((shares / views) * 100).toFixed(1) : '0.0';
  const conversionRate = views > 0 ? ((unitsSold / views) * 100).toFixed(1) : '0.0';

  const currentCollections = getItemCollections(item);

  const dailyPoints = useMemo(() => {
    const existing = analytics?.dailySeries || [];
    const byDate = new Map(existing.map((d) => [d.date, d]));
    const out: Array<{
      date: string;
      shortLabel: string;
      views: number;
      engagement: number;
      earnings: number;
      shares: number;
    }> = [];
    for (let offset = 13; offset >= 0; offset -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const iso = d.toISOString().slice(0, 10);
      const bucket = byDate.get(iso);
      out.push({
        date: iso,
        shortLabel: d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' }),
        views: bucket?.views || 0,
        engagement: bucket?.engagement || 0,
        earnings: bucket?.earnings || 0,
        shares: bucket?.shares || 0,
      });
    }
    return out;
  }, [analytics?.dailySeries]);

  const maxSeriesValue = useMemo(() => {
    return dailyPoints.reduce((max, pt) => Math.max(max, pt[chartMetric]), 0);
  }, [dailyPoints, chartMetric]);

  const handleToggleCollection = (tag: StorefrontCollectionTag) => {
    if (!onUpdateItem) return;
    const exists = currentCollections.includes(tag);
    const nextCollections = exists
      ? currentCollections.filter((t) => t !== tag)
      : [...currentCollections, tag];
    onUpdateItem({
      ...item,
      collections: nextCollections,
      attributes: {
        ...(item.attributes || {}),
        collections: nextCollections,
      },
    });
    showToast(
      exists
        ? `Removed "${item.title}" from ${tag.replace('_', ' ')}`
        : `Added "${item.title}" to ${tag.replace('_', ' ')}`,
      'check_circle'
    );
  };

  const handleCopyItemShareLink = async () => {
    const cleanHandle = sellerHandle.replace(/^@+/, '');
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/?store=${encodeURIComponent(cleanHandle)}&item=${encodeURIComponent(item.id)}`
        : `https://blaka.co.za/?store=${cleanHandle}&item=${item.id}`;
    try {
      await navigator.clipboard?.writeText(shareUrl);
    } catch {
      // Clipboard may be blocked in iframe; still track share
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    await trackItemAnalyticsEvent({
      itemId: item.id,
      sellerHandle,
      eventType: 'share',
    });
    showToast('Storefront item link copied & share recorded!', 'share');
  };

  const funnelSteps = [
    { label: 'Total Views', count: views, pct: views > 0 ? 100 : 0 },
    {
      label: 'Item Clicks',
      count: clicks,
      pct: views > 0 ? Math.min(100, Math.round((clicks / views) * 100)) : 0,
    },
    {
      label: 'Saves, Shares & Bids',
      count: saves + shares + bidsCount,
      pct: views > 0 ? Math.min(100, Math.round(((saves + shares + bidsCount) / views) * 100)) : 0,
    },
    {
      label: 'Completed Sales',
      count: unitsSold,
      pct: views > 0 ? Math.min(100, Math.round((unitsSold / views) * 100)) : 0,
    },
  ];

  return (
    <div className="space-y-6 text-left">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-xl bg-white border border-neutral-200 hover:border-[#0A0A0A] flex items-center justify-center text-[#0A0A0A] cursor-pointer shrink-0 transition-colors"
            aria-label="Back to overview"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-neutral-500">
              <span>Seller Analytics</span>
              <span aria-hidden="true">/</span>
              <span>Item Performance</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-[#0A0A0A] truncate">
              {item.title}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyItemShareLink}
            className="px-3.5 py-2 rounded-xl bg-white border border-neutral-200 hover:border-[#0A0A0A] text-[#0A0A0A] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-[#8941FF]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Link Copied' : 'Share Item Link'}</span>
          </button>
          {onOpenStorefront && (
            <button
              type="button"
              onClick={onOpenStorefront}
              className="px-3.5 py-2 rounded-xl bg-[#8941FF] hover:bg-[#0A0A0A] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View on Storefront</span>
            </button>
          )}
        </div>
      </div>

      {/* Item Summary Banner */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-neutral-100 overflow-hidden border border-neutral-200 shrink-0">
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-neutral-400 font-black">
                {item.title.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
              <span>{item.category}</span>
              {item.subcategory && (
                <>
                  <span aria-hidden="true">Â·</span>
                  <span>{item.subcategory}</span>
                </>
              )}
              <span aria-hidden="true">Â·</span>
              <span>{item.listingType === 'auction' ? 'Live Auction Lot' : 'Fixed Price'}</span>
              <span aria-hidden="true">Â·</span>
              <span className={item.isSold ? 'text-[#8941FF] font-bold' : 'text-neutral-700 font-semibold'}>
                {item.isSold ? 'Sold' : `In Stock (${item.stockCount || 1})`}
              </span>
            </div>
            <p className="text-base font-black text-[#0A0A0A] font-mono tabular-nums">
              R {item.price.toLocaleString()}
            </p>
            {item.description && (
              <p className="text-xs text-neutral-500 line-clamp-1">{item.description}</p>
            )}
          </div>
        </div>

        {/* Quick Storefront Section Assignment Checkboxes */}
        {onUpdateItem && (
          <div className="space-y-1.5 shrink-0">
            <span className="text-[11px] font-bold text-neutral-500 block">
              Storefront Sections
            </span>
            <div className="flex flex-wrap gap-2">
              {STOREFRONT_COLLECTION_OPTIONS.map((opt) => {
                const active = currentCollections.includes(opt.tag);
                return (
                  <label
                    key={opt.tag}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      active
                        ? 'border-[#8941FF] bg-[#000000] text-[#8941FF]'
                        : 'border-neutral-200 bg-neutral-50 text-neutral-600 hover:border-neutral-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => handleToggleCollection(opt.tag)}
                      className="w-3.5 h-3.5 accent-[#8941FF] cursor-pointer"
                    />
                    <span>{opt.shortLabel}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 4 Primary KPI Cards: Views, Engagement, Earnings, Shares */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-2">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-semibold">Total Views</span>
            <Eye className="w-4 h-4 text-[#8941FF]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-[#0A0A0A]">
            {views.toLocaleString()}
          </p>
          <p className="text-xs text-neutral-500 tabular-nums">
            {storefrontViews} storefront Â· {liveViews} live
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-2">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-semibold">Engagement</span>
            <Heart className="w-4 h-4 text-[#8941FF]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-[#0A0A0A]">
            {totalEngagement.toLocaleString()}
          </p>
          <p className="text-xs text-neutral-500 tabular-nums">
            {engagementRate}% engagement rate Â· {saves} saves
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-2">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-semibold">Earnings (ZAR)</span>
            <Banknote className="w-4 h-4 text-[#8941FF]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-[#8941FF]">
            R {earningsZAR.toLocaleString()}
          </p>
          <p className="text-xs text-neutral-500 tabular-nums">
            {unitsSold} sold Â· {conversionRate}% conv.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-2">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-semibold">Shares</span>
            <Share2 className="w-4 h-4 text-[#8941FF]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-[#0A0A0A]">
            {shares.toLocaleString()}
          </p>
          <p className="text-xs text-neutral-500 tabular-nums">
            {shareRate}% share rate Â· {bidsCount} bids
          </p>
        </div>
      </div>

      {/* 14-Day Activity Chart + Conversion Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 14-Day Trend Bar Chart */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-[#0A0A0A]">14-Day Performance Trend</h3>
              <p className="text-xs text-neutral-500">
                Real tracked activity across your standalone storefront and Blaka live rooms.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg self-start">
              {(
                [
                  { id: 'views', label: 'Views' },
                  { id: 'engagement', label: 'Engagement' },
                  { id: 'earnings', label: 'Earnings' },
                  { id: 'shares', label: 'Shares' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setChartMetric(m.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    chartMetric === m.id
                      ? 'bg-white text-[#0A0A0A] shadow-2xs'
                      : 'text-neutral-600 hover:text-[#0A0A0A]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {maxSeriesValue === 0 ? (
            <div className="h-48 rounded-xl bg-neutral-50 border border-dashed border-neutral-200 flex flex-col items-center justify-center text-center px-6 space-y-2">
              <TrendingUp className="w-7 h-7 text-neutral-300" />
              <p className="text-xs font-bold text-neutral-700">
                No {chartMetric} recorded in the last 14 days yet
              </p>
              <p className="text-xs text-neutral-500 max-w-md">
                Share your storefront link or showcase this item in a live stream to start tracking real buyer views, clicks, saves, shares, and earnings here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-14 gap-1.5 items-end h-48 pt-4">
              {dailyPoints.map((pt) => {
                const val = pt[chartMetric];
                const pct = val > 0 ? Math.max(10, Math.round((val / maxSeriesValue) * 100)) : 4;
                return (
                  <div
                    key={pt.date}
                    className="flex flex-col items-center justify-end h-full gap-1.5 group"
                    title={`${pt.shortLabel}: ${chartMetric === 'earnings' ? `R ${val.toLocaleString()}` : val}`}
                  >
                    <span className="text-[10px] font-mono tabular-nums text-neutral-500 opacity-0 group-hover:opacity-100 transition-opacity">
                      {chartMetric === 'earnings' ? `R${val}` : val}
                    </span>
                    <div
                      className={`w-full rounded-t-md transition-all ${
                        val > 0 ? 'bg-[#8941FF] group-hover:bg-[#CCFF00]' : 'bg-neutral-200'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                    <span className="text-[9px] font-mono text-neutral-400 truncate max-w-full">
                      {pt.shortLabel.split(' ')[0]}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Conversion Funnel & Traffic Breakdown */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 space-y-5">
          <div>
            <h3 className="text-sm font-black text-[#0A0A0A]">Shopper Funnel</h3>
            <p className="text-xs text-neutral-500">How views convert into saves, bids, and sales.</p>
          </div>

          <div className="space-y-3.5">
            {funnelSteps.map((step) => (
              <div key={step.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-neutral-700">{step.label}</span>
                  <span className="font-mono tabular-nums font-bold text-[#0A0A0A]">
                    {step.count.toLocaleString()} ({step.pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-neutral-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#8941FF] transition-all duration-300"
                    style={{ width: `${step.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-neutral-100 space-y-2.5 text-xs">
            <span className="font-black text-[#0A0A0A] block">Interaction Breakdown</span>
            <div className="flex items-center justify-between text-neutral-600">
              <span className="inline-flex items-center gap-1.5">
                <MousePointerClick className="w-3.5 h-3.5" />
                Product Clicks
              </span>
              <span className="font-mono tabular-nums font-bold text-[#0A0A0A]">{clicks}</span>
            </div>
            <div className="flex items-center justify-between text-neutral-600">
              <span className="inline-flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5" />
                Wishlist Saves
              </span>
              <span className="font-mono tabular-nums font-bold text-[#0A0A0A]">{saves}</span>
            </div>
            <div className="flex items-center justify-between text-neutral-600">
              <span className="inline-flex items-center gap-1.5">
                <Gavel className="w-3.5 h-3.5" />
                Bids Placed
              </span>
              <span className="font-mono tabular-nums font-bold text-[#0A0A0A]">{bidsCount}</span>
            </div>
            <div className="flex items-center justify-between text-neutral-600">
              <span className="inline-flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5" />
                Escrow Pending
              </span>
              <span className="font-mono tabular-nums font-bold text-[#8941FF]">
                R {escrowPendingZAR.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between text-neutral-600">
              <span>Marketplace Discovery Views</span>
              <span className="font-mono tabular-nums font-bold text-[#0A0A0A]">
                {marketplaceViews}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
